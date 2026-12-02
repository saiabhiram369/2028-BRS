# TELANGANA 2028 — Political & Electoral Intelligence Platform

Understanding electoral dynamics, governance outcomes and Telangana's evolving political landscape through evidence, technology and institutional research.

**Live site:** https://saiabhiram369.github.io/2028-BRS/

An independent, static research platform: no server, no API keys, no tracking. Every figure traces to a registered source and carries an evidence class.

## Modules
| Route | Module |
|---|---|
| `#/overview` | Executive Intelligence Overview: KPIs, seat history, vote share, turnout, interactive map, insights, governance, developments |
| `#/history/{2014,2018,2019,2023,2024,bye,local}` | Electoral History: party results, margins, regions, independents, alliances, transitions, Lok Sabha, by-elections, local bodies, turnout by sex |
| `#/delimitation` | Delimitation: status of the 2026 bills (passed Lok Sabha 1 Dec 2026), Lok Sabha 17 → 26 and Assembly 119 → 179 projection model by district (unofficial), current-law freeze and the 153-seat AP Reorganisation Act provision |
| `#/constituencies` | Interactive map (party, vote share, margin, turnout, change, women vs men turnout, NOTA vs margin; district and parliamentary outlines; zoom, search) and sortable table |
| `#/constituency/{1–119}` | Research dossier per seat: recorded MLA, results, candidates, 2023 polling profile, sources; CSV and PDF export |
| `#/landscape` | INC, BRS, BJP, AIMIM profiles on one evidence standard |
| `#/governance` | Commitments of both administrations with status, budget, beneficiaries, gaps, evidence and source |
| `#/socio` | Socio-economic indicators with explicit geographic resolution |
| `#/lab` | Statistical laboratory: uniform/proportional swing, turnout scenarios, Monte Carlo uncertainty, back-tests |
| `#/timeline` | Source-backed developments timeline |
| `#/assistant` | Grounded research assistant (answers computed from the database, with citations) |
| `#/reports`, `#/about` | Exports and methodology |
| `#/present/{1–10}` | Full-screen executive presentation (keys: ← → 1–9 0 N F Esc) |

Links to the earlier dashboard (`#results`, `#record`, `#polling`, …) redirect to the matching module.

## Repository layout
```
index.html               app shell
assets/css/app.css       design system (dark and light themes, print styles)
assets/js/               main.js (router, search) · core.js (data, helpers) · charts.js (d3 charts, map)
                         calc.js (pure calculations, unit-tested) · present.js · views/*.js
assets/vendor, fonts, img
data/                    version-controlled datasets — see data/SCHEMA.md
raw/                     original source files (ECI, TCPD, boundaries)
scripts/                 build_data.py · parse_form8.py · research_data.py
tests/                   calc.test.mjs (Node) · test_data.py (Python)
docs/                    METHODOLOGY.md · PRESENTATION_SCRIPT.md
```

## Run, rebuild, test
```bash
python3 -m http.server 8080            # then open http://localhost:8080
python3 -I scripts/build_data.py       # rebuild election datasets from raw/ (needs pandas, numbers-parser, openpyxl, pdftotext)
python3 -I scripts/research_data.py    # rebuild curated research datasets
python3 -I scripts/build_projection.py  # rebuild the delimitation projection from raw/delimitation_projection_model_2011.xlsx
python3 -I scripts/build_district_geo.py # rebuild the 33-district map (needs geo2topo/toposimplify)
python3 -I scripts/build_ac_district.py # place today's 119 constituencies in the 33 districts (needs shapely)
python3 -I scripts/build_reserved.py   # projected SC/ST reserved seats (Commission method)
node --test tests/*.test.mjs           # calculation tests
python3 -I tests/test_data.py          # dataset integrity tests
```
Opening `index.html` directly from disk will not load the datasets (browsers block local file requests); use a local server or the published site.

## Deployment
GitHub Pages serves the `main` branch root (Settings → Pages → Deploy from branch → `main` / root). `.nojekyll` is present. Push to `main` and the site updates within a minute or two.

## Data sources (summary)
ECI Statistical Report 2023 (Detailed Results; Constituency Data Summary) · TCPD Lok Dhaba 2014, 2018 · Hindustan Times Labs boundaries (2008 delimitation) · PRS Legislative Research · CAG via press · Lokniti-CSDS · State Election Commission (via compilation) · court rulings and independent journalism. The full register (63 sources) is in `data/sources.csv` and on the *About & Methodology* page.

## Known limitations
- Lok Sabha figures are from a secondary compilation; Assembly-segment Lok Sabha results are not yet included.
- Present-day (33) district boundaries are not drawn; seats map to the ten pre-2016 districts.
- No verified constituency-level infrastructure, economic, health, education or scheme-beneficiary data.
- Most outcome figures for both governments are self-reported.
- Gram panchayat "party-backed" counts are press tallies.

## Recommended future research
1. Replace the Lok Sabha compilation with ECI files and add Assembly-segment results for 2019 and 2024.
2. Digitise Form 20 booth results for 2018, 2023 and 2024 (≈35,600 polling stations).
3. Add the SIR 2026 final roll (due 30 Nov 2026) by constituency: additions, deletions, net change.
4. Add present-day district boundaries and official district tables (PLFS, health, education).
5. Commission or locate independent evaluations of flagship schemes of both administrations.
6. Re-map to new boundaries when delimitation is permitted after the post-2026 census.

See `THIRD_PARTY_NOTICES.md` for licences.
