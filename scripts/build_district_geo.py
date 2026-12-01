"""Present-day district boundaries (33) for the delimitation projection map.

Input: raw/isb_telangana_districts_33.geojson (unofficial ISB map, MIT licence, via github.com/gpavanb1/telangana-visualisation).
Renames districts to the projection model's names and keeps Warangal Urban + Warangal Rural as two features
that both carry the model's combined name "Hanumakonda + Warangal" (the 2021 reorganisation reshuffled mandals between them).
The ISB file leaves Narayanpet (carved out in 2019) inside the Mahabubnagar polygon, so it is subtracted (needs shapely).
Output: data/geo/telangana_districts.geojson (rounded coordinates); the topology is built with geo2topo + toposimplify.
"""
import json, os
from shapely.geometry import shape, mapping
from shapely.validation import make_valid
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
g = json.load(open(os.path.join(ROOT, 'raw', 'isb_telangana_districts_33.geojson')))
RENAME = {'Jagitial': 'Jagtial', 'Jayashankar Bhupalapally': 'Jayashankar Bhupalpally', 'Komarambheem Asifabad': 'Kumram Bheem Asifabad',
          'Medchal Malkajgiri': 'Medchal-Malkajgiri', 'Warangal Rural': 'Hanumakonda + Warangal', 'Warangal Urban': 'Hanumakonda + Warangal'}
model = {l.split(',')[0] for l in open(os.path.join(ROOT, 'data', 'delimitation_projection_districts.csv')).read().splitlines()[1:]}
def rnd(c): return [rnd(x) for x in c] if isinstance(c[0], list) else [round(c[0], 5), round(c[1], 5)]
nar = make_valid(shape(next(f for f in g['features'] if f['properties']['D_NAME'] == 'Narayanpet')['geometry']))
for f in g['features']:
    if f['properties']['D_NAME'] == 'Mahabubnagar':
        f['geometry'] = mapping(make_valid(shape(f['geometry'])).difference(nar.buffer(0.0005)))
feats = []
for f in g['features']:
    raw = f['properties']['D_NAME']; name = RENAME.get(raw, raw)
    assert name in model, name
    feats.append({'type': 'Feature', 'properties': {'district': name, 'map_name': raw}, 'geometry': {'type': f['geometry']['type'], 'coordinates': rnd(json.loads(json.dumps(f['geometry']['coordinates'])))}})
assert {f['properties']['district'] for f in feats} == model
json.dump({'type': 'FeatureCollection', 'features': feats}, open(os.path.join(ROOT, 'data', 'geo', 'telangana_districts.geojson'), 'w'), separators=(',', ':'))
print(len(feats), 'features for', len(model), 'model districts')
