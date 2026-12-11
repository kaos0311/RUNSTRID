# Balance Register

All values are **provisional** and live in `frontend/src/game/data/*.ts`.

## Principles
- Every specialization and god is a sidegrade: net stat change 0, or a keyword paid for with −1 stat.
  Enforced by an automated test ("all specializations and gods are sidegrades").
- Formation bonuses are derived (never mutated into the unit) and limited to one formation per unit.
- Activated abilities have a rune cost and a cooldown; max once per turn.
- Conceding grants no survival credit (prevents accomplishment farming).

## Open balance questions
| Topic | Note | Status |
|---|---|---|
| Hvítserkr 4/2 Swift for 3 | Strong tempo; Raider spec makes 5/1 Swift | watch |
| Runecaster Rune Bolt | Unblockable Hearth damage every other turn | watch |
| Jötunn Warrior 6/7 | Only top-end card; no removal exists to answer it | watch |
| First-player advantage | Second player gets +1 card; measure with HUGINN | measure |
| Novice MÍMIR aggression | Rushes the Hearth; may be hard for first-timers | watch |
| Trinity bonuses | +1 Atk & Guard / +2 Atk; requires L3 + spec + oath | provisional |

## How to measure
Codex → HUGINN → "Run 50 battles" executes real MÍMIR-vs-MÍMIR games in the browser and reports
first/second-player wins, draws, average turns and cards fielded by winners. No results are stored or
fabricated; record observed runs below with date and seed if they inform a change.

## Change log of balance decisions
- M1: initial provisional values (see CARD_CATALOGUE.md).
