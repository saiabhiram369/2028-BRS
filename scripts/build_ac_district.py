"""Assign each of today's 119 Assembly constituencies to one of the 33 present-day districts.

Method: area overlap between the HT Labs constituency boundaries (data/geo/telangana_ac.geojson) and the
unofficial ISB district map (raw/isb_telangana_districts_33.geojson); each constituency goes to the district
holding the largest share of its area. Warangal Urban/Rural are combined as "Hanumakonda + Warangal" to match
the projection model. Constituencies that cross a district line are flagged (overlap share < 90%). Fixes: the ISB file leaves Narayanpet
(carved out in 2019) inside Mahabubnagar, so it is subtracted; Bhadrachalam is set to Bhadradri Kothagudem, because most
of its 2008 area lies in mandals transferred to Andhra Pradesh in 2014 and its namesake town is in that district.
Output: data/ac_district_2016.csv (ac, name, reservation, district, overlap_pct, second_district, second_pct)
Requires: shapely (pip install shapely).
"""
import csv, json, os
from shapely.geometry import shape
from shapely.validation import make_valid

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RENAME = {'Jagitial': 'Jagtial', 'Jayashankar Bhupalapally': 'Jayashankar Bhupalpally', 'Komarambheem Asifabad': 'Kumram Bheem Asifabad',
          'Medchal Malkajgiri': 'Medchal-Malkajgiri', 'Warangal Rural': 'Hanumakonda + Warangal', 'Warangal Urban': 'Hanumakonda + Warangal'}

OVERRIDE = {119: 'Bhadradri Kothagudem'}
dist = {}
for f in json.load(open(os.path.join(ROOT, 'raw', 'isb_telangana_districts_33.geojson')))['features']:
    n = RENAME.get(f['properties']['D_NAME'], f['properties']['D_NAME'])
    g = make_valid(shape(f['geometry']))
    dist[n] = dist[n].union(g) if n in dist else g
dist['Mahabubnagar'] = dist['Mahabubnagar'].difference(dist['Narayanpet'])

acs = {int(r['ac']): r for r in csv.DictReader(open(os.path.join(ROOT, 'data', 'constituencies.csv')))}
rows = []
for f in json.load(open(os.path.join(ROOT, 'data', 'geo', 'telangana_ac.geojson')))['features']:
    ac = int(f['properties']['ac']); g = make_valid(shape(f['geometry']))
    ov = sorted(((g.intersection(d).area / g.area, n) for n, d in dist.items()), reverse=True)
    (p1, d1), (p2, d2) = ov[0], ov[1]
    if ac in OVERRIDE:
        p1, d1 = next(o for o in ov if o[1] == OVERRIDE[ac]); p2, d2 = next(o for o in ov if o[1] != d1)
    rows.append({'ac': ac, 'name': acs[ac]['name'], 'reservation': acs[ac]['reservation'], 'district_old': acs[ac]['district_old'],
                 'district': d1, 'overlap_pct': round(p1 * 100, 1), 'second_district': d2 if p2 >= 0.05 else '', 'second_pct': round(p2 * 100, 1) if p2 >= 0.05 else ''})
rows.sort(key=lambda r: r['ac'])
assert len(rows) == 119 and {r['ac'] for r in rows} == set(range(1, 120))
with open(os.path.join(ROOT, 'data', 'ac_district_2016.csv'), 'w', newline='') as fh:
    w = csv.DictWriter(fh, fieldnames=list(rows[0])); w.writeheader(); w.writerows(rows)
from collections import Counter
c = Counter(r['district'] for r in rows)
print(len(c), 'districts;', sum(c.values()), 'constituencies;', sum(r['overlap_pct'] < 90 for r in rows), 'cross a district line')
for k, v in sorted(c.items(), key=lambda x: -x[1]): print(f'  {k}: {v}')
