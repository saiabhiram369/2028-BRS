"""Projected SC/ST reserved Assembly seats after delimitation (179 seats, 2011 census).

1. District SC quotas follow the Election Commission's delimitation procedure: SC seats are shared among districts
   in proportion to district SC population (largest-remainder rounding here), then reserved in the constituencies
   with the highest SC share inside each district. ST seats go to the constituencies with the highest ST share
   statewide (no district quota), so their district counts follow the projection model's concentration estimate.
2. Inside each district, seats are named after their likely core area: today's reserved seat where it exists,
   otherwise an area reserved before 2008 or a known SC/ST belt. Confidence says how firm each name is.
Outputs: data/delimitation_reserved_projection.csv, data/delimitation_sc_district_quota.csv
Input:   data/delimitation_projection_districts.csv
"""
import csv, math, os
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = list(csv.DictReader(open(os.path.join(ROOT, 'data', 'delimitation_projection_districts.csv'))))

# ---- Commission method: district SC quotas by SC population, largest remainder ----
SC_TOTAL, ST_TOTAL = 28, 16
scpop = {p['district']: int(p['sc_population']) for p in P}
tot = sum(scpop.values())
quota = {d: v / tot * SC_TOTAL for d, v in scpop.items()}
alloc = {d: math.floor(q) for d, q in quota.items()}
for d in sorted(quota, key=lambda d: -(quota[d] - alloc[d]))[:SC_TOTAL - sum(alloc.values())]:
    alloc[d] += 1
cut = min(quota[d] - math.floor(quota[d]) for d in quota if alloc[d] > math.floor(quota[d]))

# ---- curated list: (category, proposed seat, district, status, confidence, today's AC numbers, basis) ----
S = [
    ('SC', 'Secunderabad Cantonment', 'Hyderabad', 'Stays reserved', 'High', '71', 'Reserved today; highest SC share in the district'),
    ('SC', 'Chevella', 'Rangareddy', 'Stays reserved', 'High', '53', 'Reserved today'),
    ('SC', 'Vikarabad', 'Vikarabad', 'Stays reserved', 'High', '55', 'Reserved today'),
    ('SC', 'Wardhannapet', 'Hanumakonda + Warangal', 'Stays reserved', 'High', '107', 'Reserved today'),
    ('SC', 'Nakrekal', 'Nalgonda', 'Stays reserved', 'High', '95', 'Reserved today'),
    ('SC', 'Thungathurthi', 'Suryapet', 'Stays reserved', 'High', '96', 'Reserved today'),
    ('SC', 'Achampet', 'Nagarkurnool', 'Stays reserved', 'High', '82', 'Reserved today'),
    ('SC', 'Dharmapuri', 'Jagtial', 'Stays reserved', 'High', '22', 'Reserved today'),
    ('SC', 'Jukkal', 'Kamareddy', 'Stays reserved', 'High', '13', 'Reserved today'),
    ('SC', 'Alampur', 'Jogulamba Gadwal', 'Stays reserved', 'High', '80', 'Reserved today'),
    ('SC', 'Station Ghanpur', 'Jangaon', 'Stays reserved', 'High', '99', 'Reserved today'),
    ('SC', 'Madhira', 'Khammam', 'One of two stays', 'Medium', '114', 'District quota falls to 1; Sathupalli (116) would become general'),
    ('SC', 'Andole', 'Sangareddy', 'One of two stays', 'Medium', '36', 'District quota falls to 1; Zaheerabad (38) would become general'),
    ('SC', 'Bellampalli or Chennur', 'Mancherial', 'One of two stays', 'Toss-up', '3;2', 'District quota falls to 1; the other becomes general'),
    ('SC', 'Choppadandi or Manakondur', 'Karimnagar', 'One of two stays', 'Toss-up', '27;30', 'District quota falls to 1; the other becomes general'),
    ('SC', 'Gajwel', 'Siddipet', 'New', 'Medium', '42', 'District gets its first SC seat; Gajwel was SC-reserved until 2008'),
    ('SC', 'Alair', 'Yadadri Bhuvanagiri', 'New', 'Medium', '97', 'District gets its first SC seat; Alair was SC-reserved until 2008'),
    ('SC', 'Sircilla rural', 'Rajanna Sircilla', 'New', 'Medium', '29;28', 'District gets its first SC seat; old Nerella SC seat area (abolished 2008)'),
    ('SC', 'Dharmaram–Sultanabad', 'Peddapalli', 'New', 'Medium', '25', 'District gets its first SC seat; old Medaram SC seat area (abolished 2008)'),
    ('SC', 'Ibrahimpatnam', 'Rangareddy', 'New', 'Medium', '48', 'Second SC seat for the district; older SC belt'),
    ('SC', 'Parkal–Atmakur belt', 'Hanumakonda + Warangal', 'New', 'Low', '104', 'Second SC seat for the district; exact area needs mandal data'),
    ('SC', 'Ramayampet–Chegunta belt', 'Medak', 'New', 'Low', '34', 'District gets its first SC seat; exact area needs mandal data'),
    ('SC', 'Kothagudem', 'Bhadradri Kothagudem', 'New', 'Low', '117', 'Only non-ST seat in the district; Commission method gives the district 1 SC seat'),
    ('SC', 'Malkajgiri–Alwal', 'Medchal-Malkajgiri', 'New', 'Low', '44', "District's first SC seat (Commission method only)"),
    ('SC', 'Armur–Balkonda belt', 'Nizamabad', 'New', 'Low', '11;19', 'Commission method only; exact area needs mandal data'),
    ('SC', 'Devarkadra–Jadcherla rural', 'Mahabubnagar', 'New', 'Low', '76;75', 'Commission method only; exact area needs mandal data'),
    ('SC', 'Mudhole–Bhainsa rural', 'Nirmal', 'New', 'Low', '10', 'Commission method only; exact area needs mandal data'),
    ('SC', 'Thorrur–Kuravi belt', 'Mahabubabad', 'New', 'Low', '100', 'Commission method only; exact area needs mandal data'),
    ('ST', 'Mulugu', 'Mulugu', 'Stays reserved', 'High', '109', 'Reserved today; agency area'),
    ('ST', 'Bhadrachalam', 'Bhadradri Kothagudem', 'Stays reserved', 'High', '119', 'Reserved today; agency area'),
    ('ST', 'Pinapaka', 'Bhadradri Kothagudem', 'Stays reserved', 'High', '110', 'Reserved today; agency area'),
    ('ST', 'Aswaraopeta', 'Bhadradri Kothagudem', 'Stays reserved', 'High', '118', 'Reserved today; agency area'),
    ('ST', 'Yellandu', 'Bhadradri Kothagudem', 'Stays reserved', 'High', '111', 'Reserved today; agency area'),
    ('ST', 'Mahabubabad', 'Mahabubabad', 'Stays reserved', 'High', '102', 'Reserved today'),
    ('ST', 'Dornakal', 'Mahabubabad', 'Stays reserved', 'High', '101', 'Reserved today'),
    ('ST', 'Asifabad', 'Kumram Bheem Asifabad', 'Stays reserved', 'High', '5', 'Reserved today; agency area'),
    ('ST', 'Boath', 'Adilabad', 'Stays reserved', 'High', '8', 'Reserved today'),
    ('ST', 'Devarakonda', 'Nalgonda', 'Stays reserved', 'High', '86', 'Reserved today; Lambada belt'),
    ('ST', 'Khanapur', 'Nirmal', 'Stays reserved', 'Medium', '6', 'Reserved today; part of its tribal area (Utnoor) lies in Adilabad district'),
    ('ST', 'Wyra', 'Khammam', 'Stays reserved', 'Medium', '115', 'Reserved today'),
    ('ST', 'Utnoor–Indravelli', 'Adilabad', 'New', 'Medium', '6', 'Gond agency belt (ITDA Utnoor); today inside Khanapur'),
    ('ST', 'Jainoor–Kerameri', 'Kumram Bheem Asifabad', 'New', 'Medium', '5', 'Agency belt; today inside Asifabad'),
    ('ST', 'Gudur–Kothaguda', 'Mahabubabad', 'New', 'Medium', '', 'Koya/Lambada belt'),
    ('ST', 'Nagarjuna Sagar tandas', 'Nalgonda', 'New', 'Low', '87', 'Lambada tanda belt; could instead go to Suryapet or Nagarkurnool'),
]
ALT = [  # projection model picks that the Commission method does not
    ('SC', 'Bhupalpally', 'Jayashankar Bhupalpally', 'Model alternative', 'Low', '108', 'Projection model gives this district an SC seat; Commission method gives 0'),
    ('SC', 'Wanaparthy rural', 'Wanaparthy', 'Model alternative', 'Low', '78', 'Projection model gives this district an SC seat; Commission method gives 0'),
]

# ---- checks ----
sc = [r for r in S if r[0] == 'SC']; st = [r for r in S if r[0] == 'ST']
assert len(sc) == SC_TOTAL and len(st) == ST_TOTAL, (len(sc), len(st))
assert Counter(r[2] for r in sc) == Counter({d: n for d, n in alloc.items() if n}), 'SC list must match Commission district quotas'
model_st = {p['district']: int(p['likely_st']) for p in P if int(p['likely_st'])}
assert Counter(r[2] for r in st) == Counter(model_st), 'ST list must match model concentration'
known = {p['district'] for p in P}
assert all(r[2] in known for r in S + ALT)
model_sc = {p['district']: int(p['likely_sc']) for p in P}

with open(os.path.join(ROOT, 'data', 'delimitation_reserved_projection.csv'), 'w', newline='') as fh:
    w = csv.writer(fh); w.writerow(['category', 'no', 'proposed_seat', 'district', 'status', 'confidence', 'today_ac', 'basis', 'model_agrees'])
    for cat in ('SC', 'ST'):
        for i, r in enumerate([x for x in S if x[0] == cat], 1):
            agree = 'yes' if cat == 'ST' or (model_sc[r[2]] >= alloc[r[2]]) else 'no'
            w.writerow([cat, i, r[1], r[2], r[3], r[4], r[5], r[6], agree])
    for r in ALT:
        w.writerow([r[0], '', r[1], r[2], r[3], r[4], r[5], r[6], 'model only'])
with open(os.path.join(ROOT, 'data', 'delimitation_sc_district_quota.csv'), 'w', newline='') as fh:
    w = csv.writer(fh); w.writerow(['district', 'sc_population', 'sc_quota_exact', 'sc_seats_commission_method', 'sc_seats_model'])
    for d in sorted(quota, key=lambda d: -quota[d]):
        w.writerow([d, scpop[d], round(quota[d], 3), alloc[d], model_sc[d]])
print(f'SC {len(sc)}, ST {len(st)}; remainder cut-off {cut:.3f}; districts where model differs:',
      sorted(d for d in alloc if alloc[d] != model_sc[d]))
