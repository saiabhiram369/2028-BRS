# Calculation methodology

## Electoral measures
- **Votes counted** = all votes for candidates plus NOTA (EVM and postal) in a constituency.
- **Vote share** = party votes ÷ votes counted × 100. Statewide shares sum votes across the 119 seats.
- **Winning margin** = winner's votes − runner-up's votes; `margin_pct` expresses it as points of votes counted.
- **Turnout (cross-year)** = votes counted ÷ electors. **ECI polling percentage** (2023 only) = voters incl. postal ÷ electors. The two differ by rejected and test votes (up to 1.6 pts, Balkonda 2023).
- **Turnout by sex** (2023) = booth voters of that sex ÷ electors of that sex. Postal ballots are not reported by sex.
- **Party harmonisation:** TRS = BRS ("BHRS" in the 2023 ECI file). An unrelated party abbreviated "BRS" in the 2023 file (one candidate, Karwan) is kept separate.
- **Regions:** pre-2016 districts — Hyderabad (15), Rangareddy (14), North = Adilabad, Karimnagar, Nizamabad, Medak, Warangal (54), South = Mahabubnagar, Nalgonda, Khammam (36).

## Governance classification
Implemented · Partially implemented · Announced · Not implemented · Insufficient evidence. An announcement never counts as implementation. The same rules apply to the BRS (2014–2023) and INC (Dec 2023–present) administrations. Government outcome figures carry the class "Government-reported claim".

## Statistical laboratory (`assets/js/calc.js`)
Party set: INC, BRS, BJP, AIMIM, TDP, OTH (the strongest single other candidate) and FRAG (all other votes, which cannot win).
- **Uniform swing:** share′ = share + Δ in every seat.
- **Proportional swing:** share′ = share × (S + Δ) / S, with S the party's statewide share.
- Net changes are taken first from FRAG, then OTH; shares are floored at zero and renormalised to 100.
- **Turnout scenario:** added voters = Δturnout/100 × electors per seat, divided according to the user's split; negative values remove voters by the same split.
- **Uncertainty:** 500 Monte Carlo draws (seed 2028). Each draw adds (a) a zero-sum statewide error among INC, BRS and BJP with the chosen SD and (b) a zero-sum seat-level error whose SD per party is the observed spread of constituency swings around the statewide swing in the previous pair of elections, excluding seats a party did not contest. Intervals are the 5th–95th percentiles.
- **Back-tests:** apply the actual statewide change between two elections to the earlier result and compare predicted with actual winners. Results: 2014→2018 uniform 73.9% of seats correct, proportional 71.4%; 2018→2023 uniform 56.3%, proportional 54.6%.
- **Not modelled:** alliances, candidates, new parties, delimitation, roll revision. Outputs are simulations, not predictions.
