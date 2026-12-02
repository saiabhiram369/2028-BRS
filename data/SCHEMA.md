# Data schemas

All files are UTF-8 CSV with a header row unless noted. Built by `scripts/build_data.py` (elections) and `scripts/research_data.py` (curated research). Research cutoff: 28 Nov 2026.

| File | Grain | Key fields |
|---|---|---|
| `constituencies.csv` | 1 row per Assembly constituency (119) | `ac`, `name`, `reservation` (GEN/SC/ST), `district_old` (pre-2016), `region` (Hyderabad/Rangareddy/North/South), `pc_no`, `pc_name` |
| `results_assembly.csv` | constituency × year (2014, 2018, 2023) | `winner`, `winner_party`, `runner`, `runner_party`, `margin_votes`, `margin_pct`, `{party}_share`, `{party}_votes` for BRS/INC/BJP/AIMIM/TDP/IND/NOTA, `oth_top_votes` (strongest other candidate), `n_candidates`, `total_votes` (all votes counted incl. NOTA), `electors`, `turnout` (= total_votes ÷ electors × 100) |
| `candidates.csv` | candidate × constituency × year | `candidate`, `sex`, `party`, `votes`, `share`, `rank` (0 = NOTA), `deposit_lost` (< 1/6 of votes counted) |
| `results_statewide.csv` | election × party | `kind` (Assembly/Lok Sabha), `contested`, `seats`, `votes`, `share`, `source` |
| `polling_2023.csv` | constituency (2023) | ECI Form 8: electors and voters by sex, `voters_postal`, `polling_pct` (ECI), `turnout_men`/`turnout_women` (booth votes ÷ electors), `nota`, `margin`, `polling_stations`, nominations, `contested`, `forfeited` |
| `lok_sabha_2024_pc.csv` | parliamentary constituency (17) | `winner_2019`, `winner_2024`, `mp_2024`, `runner_2024`, `margin_pts` |
| `by_elections.csv` | by-election | `ac`, `date`, `vacancy`, winner and runner-up votes, `brs_position`, `source_id` |
| `results_local_bodies.csv` | party (urban local bodies, Feb 2026) | `vote_share`, `wards_won` |
| `assembly_composition.csv` | party | `won_2023`, `change`, `recorded_now` (officially recorded), `note` |
| `representation_changes.csv` | constituency | `type` (By-election / Aligned with INC), `change` |
| `governance_commitments.csv` | commitment | `government`, `sector`, `commitment`, `announced`, `budget_allocation`, `actual_expenditure`, `status` (Implemented / Partially implemented / Announced / Not implemented / Insufficient evidence), `reported_beneficiaries`, `verified_outcome`, `implementation_gap`, `evidence_class`, `source_id`, `verified_on` |
| `timeline.csv` | event | `date` (ISO), `headline`, `detail`, `institution`, `evidence_class`, `source_id`, `category` |
| `socioeconomic_indicators.csv` | indicator × geography × period | `theme`, `value`, `unit`, `period`, `geography`, `resolution` (State / Present-day district / National), `evidence_class`, `source_id`, `note` |
| `sources.csv` | source | `id`, `title`, `publisher`, `url`, `source_type` |
| `parties.json` | party | profile facts, alliances, stated positions |
| `delimitation.json` | — | Assembly and Lok Sabha status, stated positions, limits |
| `geo/telangana_ac.geojson`, `geo/telangana_ac.topo.json` | constituency polygon | `ac`, `pc` (2008 delimitation; Hindustan Times Labs, MIT) |

**Evidence classes:** Official record · Independently verified finding · Government-reported claim · Political-party claim · Survey estimate · Statistical simulation · Unverified information · Insufficient verified data.

## ac_district_2016.csv
Today's 119 Assembly constituencies placed in present-day districts (Warangal Urban/Rural combined as "Hanumakonda + Warangal"), by largest area overlap of 2008 constituency boundaries with the unofficial ISB district map. Built by `scripts/build_ac_district.py`. Approximate: constituencies with `overlap_pct` < 90 straddle a district line.
`ac`, `name`, `reservation`, `district_old`, `district` (largest overlap), `overlap_pct`, `second_district` and `second_pct` (if ≥ 5%).

## delimitation_reserved_projection.csv
Projected SC/ST reserved Assembly seats after delimitation (179 seats, 2011 census). Built by `scripts/build_reserved.py`. SC district counts follow the Election Commission's procedure (district SC quotas by SC population, largest remainder; then the highest-SC-share areas inside each district). ST seats follow the highest ST share statewide (district counts from the projection model). Names are projected core areas, not official constituency names.
`category` (SC/ST), `no`, `proposed_seat`, `district`, `status` (Stays reserved / One of two stays / New / Model alternative), `confidence` (High / Medium / Low / Toss-up), `today_ac` (today's constituency numbers, `;`-separated), `basis`, `model_agrees`.

## delimitation_sc_district_quota.csv
`district`, `sc_population` (2011), `sc_quota_exact` (district SC population ÷ state SC population × 28), `sc_seats_commission_method`, `sc_seats_model`.
