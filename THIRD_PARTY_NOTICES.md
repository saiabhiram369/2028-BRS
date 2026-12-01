# Third-party components
- **d3** v7.9.0 — ISC licence, © Mike Bostock.
- **topojson-client** v3.1.0 — ISC licence, © Mike Bostock.
- **Lucide** icons — ISC licence, © Lucide Contributors.
- **Inter** — SIL Open Font License 1.1, © The Inter Project Authors.
- **Playfair Display** — SIL Open Font License 1.1, © The Playfair Display Project Authors.
- **Telangana Assembly constituency boundaries** — MIT licence, © 2017 Hindustan Times (github.com/HindustanTimesLabs/shapefiles).
- **Election data** — Election Commission of India statistical reports; TCPD Lok Dhaba (Ashoka University) for 2014 and 2018.
- Header and tile images are taken from the approved design reference and should be replaced with licensed high-resolution photography for production use.

## Telangana district boundaries (33 districts)

`data/geo/telangana_districts.topo.json` is derived from an unofficial 33-district map of Telangana (ISB), distributed under the MIT licence via github.com/gpavanb1/telangana-visualisation (`raw/isb_telangana_districts_33.geojson`). District names were normalised and Warangal Urban/Rural merged as "Hanumakonda + Warangal" to match the projection model (`scripts/build_district_geo.py`). Boundaries are approximate and not an official survey product.
