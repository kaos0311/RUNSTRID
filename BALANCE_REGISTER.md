# Balance Register

All values are **provisional** and live in `frontend/src/game/data/*.ts`. Milestone 1A changed **no**
card values. Recommendations below await founder approval.

## Principles
- Specializations and gods are intended as sidegrades. The automated net-stat check (sum = 0, or −1 for
  a keyword) is only a proxy — HUGINN shows it does **not** guarantee value neutrality (BF2).
- Formation bonuses are derived values, one formation per unit, one instance per formation per side.
- Activated abilities have rune cost + cooldown, max once per turn; re-forming never resets cooldowns.
- Conceded battles award no development (anti-farming).

## HUGINN evidence (Milestone 1A, 100,000 battles — `reports/huginn/SUMMARY.md`)
| ID | Finding | Data | Recommendation (not applied) | Status |
|---|---|---|---|---|
| BF1 | First-player advantage | 72.9 % (B1), 76.8 % (P1), 73.8 % (P2) first-player wins in seed-mirrored pairs; +1 card for second player is insufficient | Trial: second player +1 Rune Power on first turn, or first player skips first draw; re-run P1/P2 | **founder decision** |
| BF2 | Attack outweighs health | All-Vanguard L3 + Freyja 0.1 % vs undeveloped; All-Raider + Thor 59.6 %; random legal development 31.4 % | Re-price health-for-attack trades (e.g. +2 HP for −1 Atk); add a simulation tolerance band (45–55 %) as the sidegrade acceptance test | **founder decision** |
| BF3 | Formations are impactful | Identical decks, ON vs OFF: Trinity-ready 71.3 % vs 26.4 %; Duality-ready 55.3 % vs 44.7 % | Keep bonuses provisional; size Trinity abilities against these numbers | watch |
| BF4 | Guard stacking stalls | All 111 turn-limit draws in F1 (Týr + Iron Bloodline); avg 39.7 turns; 43 % rune use | Consider limiting Guard from formations or a late-game anti-stall rule | watch |
| BF5 | Named > general cards | Starter Warband 66.3 % vs base deck; win-when-deployed Björn 54.3 %, Hvítserkr 53.8 % … Seer 44.0 %, Runecaster 44.3 % | Buff Seer/Runecaster slightly or accept as intended | founder decision |
| BF6 | Difficulty separation modest | Warrior > Novice 62.6 %; Jarl > Warrior 54.5 %; Jarl > Novice 68.3 % | Improve Jarl tactics (look-ahead), not stats | M2 candidate |
| BF7 | Rune utilization | 70–78 % normal games | none | info |

## Milestone 1C: provisional default `m1c` (MILESTONE_1C_AAR.md, `reports/huginn-1c/SUMMARY.md`)
**Implemented** (rollback profile `m1a` in `data/balance.ts`; tag `milestone-1b-baseline`):
- second player +1 Rune Power on their first turn;
- Vanguard and Freyja +3 HP / −1 Atk;
- Seer 1/3, Runecaster 2/3;
- attack floor ≥ 1 for attacking warriors (incompatible, never clamped);
- duplicate keywords blocked.

**Certification (497,600 battles, primary + holdout seeds, MÍMIR and 4 scripted policies)**
| Area | Result | Status |
|---|---|---|
| First / second player | 51.5–56.1 % (MÍMIR), 49.9–51.0 % (3 of 4 scripted policies) | certified |
| Raider, Thor, Skirmisher | 47.8–51.7 % | certified |
| Vanguard / Freyja (+3) | 69.7–70.8 % / 63.7–63.9 % | **not certified**: R-A (+2 HP gives 53.7–54.3 / 46.9–49.3) |
| Random development vs undeveloped | 64.8–65.4 % | not certified (56–57 % with R-A) |
| Opposed spec+god pairs | Vanguard+Thor 97 %, Raider+Freyja 89–91 % | defect D-5, recommendation R-B |
| Odin / Warden / Týr / Njörðr | 59–60 / 39–40 / 6–7 / 42–44 % | Warden R-D (45.7–45.9 %); Týr D-9 |
| Formations (defensive deck) | ON vs OFF 69–71 %, vs comparable deck 62–64 % | Duality-driven; R-C role keywords gives 48.7–53.5 % comparable |
| Heroes | named mean 52.4 % vs general 46.1 % (substitution, Jarl); Björn and Ragnar 59–61 %; Runecaster 36–42 % | targeted review R-E |
| Archetypes | defensive beats offensive 68–70 % (MÍMIR) | R-H |
| Fimbulwinter (experimental) | fixed seat asymmetry; no effect on MÍMIR games | keep experimental (R-G) |

## Milestone 1B experiments (363,000 battles; `MILESTONE_1B_AAR.md`, `reports/huginn-1b/SUMMARY.md`)
No value changed. Recommendations awaiting founder approval (recommended candidate = package **K2**):
| Rec | Change | Evidence |
|---|---|---|
| R1 | Second player +1 Rune Power on their first turn (keep +1 card) | first-player win 75.3 % → 52.4 % mean |
| R2 | Vanguard and Freyja +3 HP / −1 Atk | 12.8 / 9.4 % → 51.8 / 46.0 % (package) |
| R3 | Warden Guard / −1 HP | 39.4 % → 50.5 % |
| R4 | Rules: block redundant keyword grants (D-1); attack ≥ 1 after development (D-2) | Týr 0.3 % (saturation and redundancy) |
| R5 | Keep Raider, Thor, Marksman, Skirmisher; Odin, Njörðr, Týr need per-card study | 46.7–55.7 % in band; −1 HP / −1 Atk swaps over- or undershoot |
| R6 | Replace the net-stat proxy test with the HUGINN 45–55 % band | proxy contradicted by data |
| R7 | With R2: Raven/Brotherhood +1 Atk, Iron Bloodline Guard only | formation ON vs OFF 80.7 % → 70.8 % |
| R8 | Seer 1/3, Runecaster 2/3 | warband vs base 67.0 % → 61.0 % |
| R9 | Fimbulwinter anti-stall from turn 40 | 42–51 → 0 draws; win rates unchanged |
Corrections to 1A: BF3 is driven mainly by Duality +1 Atk in attack-scarce decks, not by Trinity.
BF4 stalls come from Týr Guard plus health stacking, not Iron Bloodline's Guard.

## How to reproduce
`cd frontend && npx vite-node scripts/huginn-suite.ts -- <scale> [batchIds…]` then
`npx vite-node scripts/huginn-report.ts`. Seeds are fixed per batch; results are deterministic.
In-app: Codex → HUGINN runs 50 live battles.
M1B: `npx vite-node scripts/huginn-1b.ts -- --list | xargs -P 15 -L 1 sh -c 'npx vite-node scripts/huginn-1b.ts -- $0 $1 $2 1'`
then `npx vite-node scripts/huginn-1b-report.ts`.
M1C: `npx vite-node scripts/huginn-1c.ts -- --list | xargs -P 15 -L 1 sh -c 'npx vite-node scripts/huginn-1c.ts -- $0 $1 $2 $3 1'`
then `npx vite-node scripts/huginn-1c-report.ts`. To compare any profile, run a job with that profile name.
