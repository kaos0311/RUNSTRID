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

## How to reproduce
`cd frontend && npx vite-node scripts/huginn-suite.ts -- <scale> [batchIds…]` then
`npx vite-node scripts/huginn-report.ts`. Seeds are fixed per batch; results are deterministic.
In-app: Codex → HUGINN runs 50 live battles.
