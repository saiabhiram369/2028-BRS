"""Dataset integrity tests. Run: python3 -I tests/test_data.py"""
import csv, json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = lambda n: list(csv.DictReader(open(os.path.join(ROOT, 'data', n))))
fails = []
def check(name, cond):
    print(('PASS ' if cond else 'FAIL ') + name)
    if not cond: fails.append(name)

c = D('constituencies.csv')
check('119 constituencies numbered 1..119', sorted(int(r['ac']) for r in c) == list(range(1, 120)))
check('17 parliamentary constituencies of 7 segments each', all(sum(1 for r in c if r['pc_no'] == str(p)) == 7 for p in range(1, 18)))
check('reservation: 88 GEN, 19 SC, 12 ST', [sum(r['reservation'] == k for r in c) for k in ('GEN', 'SC', 'ST')] == [88, 19, 12])
res = D('results_assembly.csv')
for y in ('2014', '2018', '2023'):
    rows = [r for r in res if r['year'] == y]
    check(f'{y}: one result per constituency', len(rows) == 119 and len({r['ac'] for r in rows}) == 119)
    check(f'{y}: margins non-negative', all(int(r['margin_votes']) >= 0 for r in rows))
    check(f'{y}: turnout between 30 and 100', all(30 < float(r['turnout']) < 100 for r in rows))
cand = D('candidates.csv')
for y in ('2014', '2018', '2023'):
    for ac in ('1', '96', '119'):
        tv = sum(int(r['votes']) for r in cand if r['year'] == y and r['ac'] == ac)
        rr = next(r for r in res if r['year'] == y and r['ac'] == ac)
        check(f'{y} AC {ac}: candidate votes sum to total', tv == int(rr['total_votes']))
p = D('polling_2023.csv')
check('Form 8: electors match results file for every seat', all(int(a['electors_total']) == int(b['electors']) for a, b in zip(sorted(p, key=lambda r: int(r['ac'])), sorted([r for r in res if r['year'] == '2023'], key=lambda r: int(r['ac'])))))
check('Form 8: margins match results file', all(int(a['margin']) == int(b['margin_votes']) for a, b in zip(sorted(p, key=lambda r: int(r['ac'])), sorted([r for r in res if r['year'] == '2023'], key=lambda r: int(r['ac'])))))
src = {r['id'] for r in D('sources.csv')}
for f in ('governance_commitments.csv', 'timeline.csv', 'socioeconomic_indicators.csv', 'by_elections.csv'):
    check(f'{f}: every row cites a registered source', all(r['source_id'] in src for r in D(f)))
STATUS = {'Implemented', 'Partially implemented', 'Announced', 'Not implemented', 'Insufficient evidence'}
check('governance: standard status labels only', all(r['status'] in STATUS for r in D('governance_commitments.csv')))
EV = {'Official record', 'Independently verified finding', 'Government-reported claim', 'Political-party claim', 'Survey estimate', 'Statistical simulation', 'Unverified information', 'Insufficient verified data'}
check('evidence classes are from the standard list', all(r['evidence_class'] in EV for f in ('governance_commitments.csv', 'timeline.csv', 'socioeconomic_indicators.csv') for r in D(f)))
comp = D('assembly_composition.csv')
check('recorded Assembly composition sums to 119', sum(int(r['recorded_now']) for r in comp) == 119)
pd_ = D('delimitation_projection_districts.csv'); pl = D('delimitation_projection_lok_sabha.csv'); po = D('delimitation_projection_old_districts.csv')
check('projection: 179 Assembly seats, 28 SC, 16 ST', [sum(int(r[k]) for r in pd_) for k in ('projected_seats', 'likely_sc', 'likely_st')] == [179, 28, 16])
check('projection: 26 Lok Sabha seats using all 179 segments', len(pl) == 26 and sum(int(r['assembly_segments']) for r in pl) == 179)
check('projection: old districts start from today\'s 119 seats', sum(int(r['seats_now']) for r in po) == 119)
ad = D('ac_district_2016.csv'); dn = {r['district'] for r in pd_}
rv = D('delimitation_reserved_projection.csv'); sq = D('delimitation_sc_district_quota.csv')
check('reserved projection: 28 SC and 16 ST proposed seats', sum(r['category'] == 'SC' and r['status'] != 'Model alternative' for r in rv) == 28 and sum(r['category'] == 'ST' for r in rv) == 16)
check('reserved projection: SC district quotas sum to 28 and match the list', sum(int(r['sc_seats_commission_method']) for r in sq) == 28 and all(sum(x['district'] == q['district'] and x['category'] == 'SC' and x['status'] != 'Model alternative' for x in rv) == int(q['sc_seats_commission_method']) for q in sq))
check('reserved projection: today\'s AC numbers valid', all(1 <= int(n) <= 119 for r in rv for n in r['today_ac'].split(';') if n))
check('today vs after: all 119 constituencies placed in a model district', len(ad) == 119 and {int(r['ac']) for r in ad} == set(range(1, 120)) and all(r['district'] in dn for r in ad))
check('today vs after: official district counts (Hyderabad 15, Khammam 5, Bhadradri Kothagudem 5, Medchal-Malkajgiri 5)', all(sum(r['district'] == d for r in ad) == n for d, n in [('Hyderabad', 15), ('Khammam', 5), ('Bhadradri Kothagudem', 5), ('Medchal-Malkajgiri', 5)]))
geo = json.load(open(os.path.join(ROOT, 'data', 'geo', 'telangana_ac.geojson')))
check('boundaries: 119 features keyed 1..119', sorted(f['properties']['ac'] for f in geo['features']) == list(range(1, 120)))
print(f"\n{len(fails)} failure(s)")
sys.exit(1 if fails else 0)
