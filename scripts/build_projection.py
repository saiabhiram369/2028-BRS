"""Delimitation projection (unofficial) from raw/delimitation_projection_model_2011.xlsx.

Recomputes every formula in the workbook (seat quotas by largest remainder, SC/ST/women totals,
old-district roll-ups, Lok Sabha segment totals) and writes three CSVs to data/.
Run: python3 -I scripts/build_projection.py
"""
import csv, json, math, os, re
import openpyxl

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
wb = openpyxl.load_workbook(os.path.join(ROOT, 'raw', 'delimitation_projection_model_2011.xlsx'))
OUT = os.path.join(ROOT, 'data')

d = wb['Districts']
T = int(d['B1'].value)
rows = []
for r in range(10, 42):
    rows.append(dict(district=d.cell(r, 1).value, projected_seats=int(d.cell(r, 2).value), likely_sc=int(d.cell(r, 3).value),
                     likely_st=int(d.cell(r, 4).value), old_district=d.cell(r, 5).value, population_2011=int(d.cell(r, 7).value),
                     sc_population=int(d.cell(r, 8).value), st_population=int(d.cell(r, 9).value), notes=d.cell(r, 12).value or ''))
P = sum(x['population_2011'] for x in rows)
SC = sum(x['sc_population'] for x in rows); ST = sum(x['st_population'] for x in rows)
quota = [x['population_2011'] / P * T for x in rows]
base = [math.floor(q) for q in quota]
order = sorted(range(len(rows)), key=lambda i: quota[i] - base[i], reverse=True)
lr = base[:]
for i in order[:T - sum(base)]:
    lr[i] += 1
for i, x in enumerate(rows):
    assert lr[i] == x['projected_seats'], (x['district'], lr[i], x['projected_seats'])  # largest-remainder check
    x['exact_quota'] = round(quota[i], 2)
    x['sc_pct'] = round(x['sc_population'] / x['population_2011'] * 100, 1)
    x['st_pct'] = round(x['st_population'] / x['population_2011'] * 100, 1)
assert sum(x['projected_seats'] for x in rows) == T
summary = dict(total_seats=T, sc_share=round(SC / P * 100, 2), st_share=round(ST / P * 100, 2),
               sc_seats=round(T * SC / P), st_seats=round(T * ST / P), women_seats=round(T / 3), population_2011=P)
assert summary['sc_seats'] == sum(x['likely_sc'] for x in rows) and summary['st_seats'] == sum(x['likely_st'] for x in rows)

o = wb['Old districts']
old = []
for r in range(2, 12):
    n = o.cell(r, 1).value
    sub = [x for x in rows if x['old_district'] == n]
    old.append(dict(old_district=n, seats_now=int(o.cell(r, 2).value), projected_seats=sum(x['projected_seats'] for x in sub),
                    sc_now=int(o.cell(r, 5).value), sc_projected=sum(x['likely_sc'] for x in sub),
                    st_now=int(o.cell(r, 7).value), st_projected=sum(x['likely_st'] for x in sub), notes=o.cell(r, 9).value or ''))
    old[-1]['gain'] = old[-1]['projected_seats'] - old[-1]['seats_now']
assert sum(x['seats_now'] for x in old) == 119

l = wb['Lok Sabha']
ls = []
for r in range(8, 34):
    ls.append(dict(no=int(l.cell(r, 1).value), seat=l.cell(r, 2).value, projected_status=l.cell(r, 3).value, confidence=l.cell(r, 4).value,
                   assembly_segments=int(l.cell(r, 5).value), composition=l.cell(r, 6).value.replace('Hanumakonda–Warangal', 'Hanumakonda + Warangal'),
                   population_2011_est=int(l.cell(r, 7).value), sc_pct=round(l.cell(r, 8).value * 100, 1), st_pct=round(l.cell(r, 9).value * 100, 1),
                   notes=l.cell(r, 10).value or ''))
assert sum(x['assembly_segments'] for x in ls) == T
used = {}
for x in ls:
    for part in x['composition'].split(','):
        m = re.match(r'\s*(.+?)\s+(\d+)$', part); used[m[1]] = used.get(m[1], 0) + int(m[2])
assert all(used.get(x['district'], 0) == x['projected_seats'] for x in rows), 'Lok Sabha segments must use every district seat once'
summary.update(ls_seats=len(ls), ls_sc=round(len(ls) * SC / P), ls_st=round(len(ls) * ST / P), ls_women=round(len(ls) / 3))

def write(name, data):
    with open(os.path.join(OUT, name), 'w', newline='') as f:
        w = csv.DictWriter(f, fieldnames=list(data[0])); w.writeheader(); w.writerows(data)

cols = ['district', 'old_district', 'population_2011', 'exact_quota', 'projected_seats', 'sc_population', 'sc_pct', 'likely_sc', 'st_population', 'st_pct', 'likely_st', 'notes']
write('delimitation_projection_districts.csv', [{k: x[k] for k in cols} for x in sorted(rows, key=lambda x: -x['population_2011'])])
write('delimitation_projection_old_districts.csv', [{k: x[k] for k in ['old_district', 'seats_now', 'projected_seats', 'gain', 'sc_now', 'sc_projected', 'st_now', 'st_projected', 'notes']} for x in sorted(old, key=lambda x: -x['gain'])])
write('delimitation_projection_lok_sabha.csv', ls)
json.dump(summary, open(os.path.join(OUT, 'delimitation_projection_summary.json'), 'w'), indent=1)
print(summary)
