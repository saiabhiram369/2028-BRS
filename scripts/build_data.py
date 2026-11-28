"""Build the platform's version-controlled datasets from the raw source files.

Inputs (raw/):
  tcpd_2014.numbers, tcpd_2018.numbers   TCPD Lok Dhaba candidate-level Assembly results
  eci_2023.xlsx                          ECI Statistical Report 2023, "10 - Detailed Results"
  eci_2023_constituency_summary.pdf      ECI "8 - Constituency Data Summary" (parsed by parse_form8.py)
  ht_telangana_AC.geojson                Hindustan Times Labs AC boundaries (MIT licence)
  legacy_dashboard_data.json             Datasets carried forward from the earlier dashboard

Outputs (data/): see data/SCHEMA.md
Run:  python3 -I scripts/build_data.py
"""
import csv, json, os, re, subprocess, sys
import pandas as pd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW, OUT = os.path.join(ROOT, 'raw'), os.path.join(ROOT, 'data')
os.makedirs(OUT, exist_ok=True)

PARTY_MAP = {'TRS': 'BRS', 'BHRS': 'BRS', 'BRS': 'BRS', 'INC': 'INC', 'BJP': 'BJP', 'AIMIM': 'AIMIM',
             'TDP': 'TDP', 'BSP': 'BSP', 'CPI': 'CPI', 'CPM': 'CPI(M)', 'CPI(M)': 'CPI(M)', 'IND': 'IND',
             'NOTA': 'NOTA', 'YSRCP': 'YSRCP', 'AIFB': 'AIFB'}


def norm_party(p, year, ac):
    p = str(p).strip()
    # 2023: one candidate in Karwan (AC 64) is listed under an unrelated party abbreviated "BRS";
    # Bharat Rashtra Samithi is "BHRS" in the 2023 ECI file.
    if year == 2023 and p == 'BRS':
        return 'Other (BRS abbrev.)'
    return PARTY_MAP.get(p, p)


def tcpd(year):
    from numbers_parser import Document
    rows = Document(os.path.join(RAW, f'tcpd_{year}.numbers')).sheets[0].tables[0].rows(values_only=True)
    df = pd.DataFrame(rows[1:], columns=rows[0])
    df = df[df['Poll_No'] == 0]
    out = pd.DataFrame({
        'year': year, 'ac': df['Constituency_No'].astype(int),
        'candidate': df['Candidate'].str.title().str.strip(),
        'sex': df['Sex'].map({'M': 'M', 'F': 'F', 'O': 'TG'}).fillna(''),
        'party_raw': df['Party'], 'votes': df['Votes'].astype(int),
        'electors': df['Electors'].astype(int),
    })
    out.loc[out.candidate.str.upper() == 'NOTA', 'party_raw'] = 'NOTA'
    return out


def eci2023():
    x = pd.read_excel(os.path.join(RAW, 'eci_2023.xlsx'), header=None, skiprows=4)
    x.columns = ['state', 'ac', 'ac_name', 'cand', 'sex', 'age', 'cat', 'party', 'symbol', 'general', 'postal',
                 'total', 'pct', 'electors']
    x = x[pd.to_numeric(x.ac, errors='coerce').notna()]
    return pd.DataFrame({
        'year': 2023, 'ac': x.ac.astype(int),
        'candidate': x.cand.str.replace(r'^\d+\s+', '', regex=True).str.strip().str.title(),
        'sex': x.sex.map({'MALE': 'M', 'FEMALE': 'F', 'THIRD': 'TG'}).fillna(''),
        'party_raw': x.party, 'votes': x.total.astype(int), 'electors': x.electors.astype(int),
    })


def main():
    geo = json.load(open(os.path.join(RAW, 'ht_telangana_AC.geojson')))
    legacy = json.load(open(os.path.join(RAW, 'legacy_dashboard_data.json')))
    leg23 = {int(r['ac']): r for r in legacy['constituencies'] if r['year'] == '2023'}

    # ---------- constituency master ----------
    master = []
    for f in geo['features']:
        p = f['properties']; ac = int(p['AC_NO']); L = leg23[ac]
        master.append({
            'ac': ac, 'name': L['constituency'], 'reservation': L['reservation'],
            'district_old': p['DIST_NAME'].title().replace('Rangareddi', 'Rangareddy').replace('Mahbubnagar', 'Mahabubnagar'),
            'region': L['region'], 'pc_no': int(p['PC_NO']),
            'pc_name': re.sub(r'\s*\((SC|ST)\)', r' (\1)', p['PC_NAME']).title().replace('(Sc)', '(SC)').replace('(St)', '(ST)'),
        })
    master = pd.DataFrame(master).sort_values('ac')
    master.to_csv(os.path.join(OUT, 'constituencies.csv'), index=False)

    # ---------- candidates ----------
    cand = pd.concat([tcpd(2014), tcpd(2018), eci2023()], ignore_index=True)
    cand['party'] = [norm_party(p, y, a) for p, y, a in zip(cand.party_raw, cand.year, cand.ac)]
    tot = cand.groupby(['year', 'ac']).votes.sum().rename('total_votes')
    cand = cand.join(tot, on=['year', 'ac'])
    cand['share'] = (cand.votes / cand.total_votes * 100).round(2)
    cand['rank'] = cand[cand.party != 'NOTA'].groupby(['year', 'ac']).votes.rank(ascending=False, method='first')
    cand['deposit_lost'] = (cand.votes < cand.total_votes / 6) & (cand.party != 'NOTA')  # ECI rule: < 1/6 of valid votes
    cand = cand.merge(master[['ac', 'name']], on='ac')
    cand_out = cand[['year', 'ac', 'name', 'candidate', 'sex', 'party', 'votes', 'share', 'rank', 'deposit_lost']].copy()
    cand_out['rank'] = cand_out['rank'].fillna(0).astype(int)
    cand_out.sort_values(['year', 'ac', 'rank']).to_csv(os.path.join(OUT, 'candidates.csv'), index=False)

    # ---------- AC x year results ----------
    rows = []
    for (y, ac), g in cand.groupby(['year', 'ac']):
        g2 = g[g.party != 'NOTA'].sort_values('votes', ascending=False)
        w, r = g2.iloc[0], g2.iloc[1]
        tv = int(g.total_votes.iloc[0]); el = int(g.electors.iloc[0])
        share = lambda p: round(g[g.party == p].votes.sum() / tv * 100, 2)
        votes = lambda p: int(g[g.party == p].votes.sum())
        oth = g2[~g2.party.isin(['BRS', 'INC', 'BJP', 'AIMIM', 'TDP'])]
        oth_top = oth.iloc[0] if len(oth) else None
        rows.append({'year': y, 'ac': ac, 'winner': w.candidate, 'winner_party': w.party, 'winner_sex': w.sex,
                     'runner': r.candidate, 'runner_party': r.party,
                     'margin_votes': int(w.votes - r.votes), 'margin_pct': round((w.votes - r.votes) / tv * 100, 2),
                     'brs_share': share('BRS'), 'inc_share': share('INC'), 'bjp_share': share('BJP'),
                     'aimim_share': share('AIMIM'), 'tdp_share': share('TDP'), 'ind_share': share('IND'),
                     'nota_share': share('NOTA'),
                     'brs_votes': votes('BRS'), 'inc_votes': votes('INC'), 'bjp_votes': votes('BJP'),
                     'aimim_votes': votes('AIMIM'), 'tdp_votes': votes('TDP'), 'ind_votes': votes('IND'), 'nota_votes': votes('NOTA'),
                     'oth_top_votes': int(oth_top.votes) if oth_top is not None else 0,
                     'oth_top_party': oth_top.party if oth_top is not None else '',
                     'n_candidates': int((g.party != 'NOTA').sum()), 'total_votes': tv, 'electors': el,
                     'turnout': round(tv / el * 100, 2)})
    res = pd.DataFrame(rows).merge(master[['ac', 'name', 'reservation', 'district_old', 'region', 'pc_name']], on='ac')
    res.to_csv(os.path.join(OUT, 'results_assembly.csv'), index=False)

    # ---------- statewide Assembly summary (computed) + Lok Sabha (carried forward) ----------
    sw = []
    for y, g in cand.groupby('year'):
        tv = g.votes.sum(); wins = res[res.year == y].winner_party.value_counts()
        contested = g[g.party != 'NOTA'].groupby('party').ac.nunique()
        for p in ['INC', 'BRS', 'BJP', 'AIMIM', 'TDP', 'IND', 'NOTA']:
            sw.append({'election': f'{y} Assembly', 'year': y, 'kind': 'Assembly', 'party': p,
                       'contested': int(contested.get(p, 0)) if p != 'NOTA' else '', 'seats': int(wins.get(p, 0)),
                       'votes': int(g[g.party == p].votes.sum()), 'share': round(g[g.party == p].votes.sum() / tv * 100, 2),
                       'source': 'Computed from candidate-level results'})
        other = g[~g.party.isin(['INC', 'BRS', 'BJP', 'AIMIM', 'TDP', 'IND', 'NOTA'])]
        sw.append({'election': f'{y} Assembly', 'year': y, 'kind': 'Assembly', 'party': 'Others', 'contested': '',
                   'seats': int(sum(v for k, v in wins.items() if k not in ['INC', 'BRS', 'BJP', 'AIMIM', 'TDP', 'IND'])),
                   'votes': int(other.votes.sum()), 'share': round(other.votes.sum() / tv * 100, 2),
                   'source': 'Computed from candidate-level results'})
    for r in legacy['statewide']:
        if r['kind'] == 'Lok Sabha':
            sw.append({'election': r['election'], 'year': int(r['year']), 'kind': 'Lok Sabha', 'party': r['party'],
                       'contested': '', 'seats': int(r['seats']), 'votes': '', 'share': float(r['share']),
                       'source': 'ECI results as compiled by secondary sources'})
    pd.DataFrame(sw).to_csv(os.path.join(OUT, 'results_statewide.csv'), index=False)

    # ---------- 2023 Form 8 polling detail ----------
    subprocess.run([sys.executable, '-I', os.path.join(ROOT, 'scripts', 'parse_form8.py')], check=True)

    # ---------- representation changes / local polls carried forward ----------
    pd.DataFrame(legacy['changes']).to_csv(os.path.join(OUT, 'representation_changes.csv'), index=False)
    pd.DataFrame(legacy['local_polls']).to_csv(os.path.join(OUT, 'results_local_bodies.csv'), index=False)

    # ---------- geography: slim GeoJSON keyed by AC number ----------
    feats = []
    for f in geo['features']:
        p = f['properties']
        def rnd(c):
            return [rnd(x) for x in c] if isinstance(c[0], list) else [round(c[0], 4), round(c[1], 4)]
        feats.append({'type': 'Feature', 'properties': {'ac': int(p['AC_NO']), 'pc': int(p['PC_NO'])},
                      'geometry': {'type': f['geometry']['type'], 'coordinates': rnd(f['geometry']['coordinates'])}})
    os.makedirs(os.path.join(OUT, 'geo'), exist_ok=True)
    json.dump({'type': 'FeatureCollection', 'features': feats}, open(os.path.join(OUT, 'geo', 'telangana_ac.geojson'), 'w'),
              separators=(',', ':'))
    print('built', len(master), 'constituencies,', len(cand_out), 'candidate rows,', len(res), 'AC-year rows')


if __name__ == '__main__':
    main()
