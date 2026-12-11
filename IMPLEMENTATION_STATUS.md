# Implementation Status — Milestone 1 + 1A (verification & stabilization)

Legend: ✅ completed & automatically tested · 🟢 completed, verified in browser · ⏳ pending

| # | Item | Status | Verification |
|---|---|---|---|
| 1 | Main menu, original Nordic styling, original AI art | 🟢 | browser runs (desktop + 390 px mobile) |
| 2 | Modular deterministic combat engine | ✅ | combat.test.ts (20), 100k HUGINN battles, 0 invalid states |
| 3 | Player vs MÍMIR (3 difficulties) | ✅ 🟢 | mimir.test.ts, real win + real loss in browser |
| 4 | Rune Power (1→10) and Hearth (25) | ✅ | combat tests, harness invariants |
| 5 | Persistent individual card identities | ✅ | rules + pytest |
| 6 | Collection viewer, detail, history, LOCAL rarity with population | 🟢 | browser run 2 |
| 7 | Deck builder (30 cards, max 3 per base) | ✅ 🟢 | deck test, browser run 1 |
| 8 | Development, accomplishments, saga titles | ✅ | rules + integrity tests |
| 9 | Individual/Duality/Trinity validation | ✅ | rules + integrity tests, mutation-checked |
| 10 | Automated combat & rules tests | ✅ | 60 Vitest + 8 pytest |
| — | GUÐBAND permanence on PUT, import, restore, after reset (oath ledger) | ✅ | pytest |
| — | Server plausibility validation of progression | ✅ | pytest + constants-sync test |
| — | Concession awards no development | ✅ 🟢 | 3 tests + browser |
| — | Per-browser profiles (no shared preview progress) | ✅ 🟢 | pytest isolation + 2-context browser check |
| — | Save/reload/export/import/backups/restore/reset | ✅ 🟢 | pytest + browser |
| — | HUGINN headless harness (`src/game/harness.ts`, `scripts/huginn-suite.ts`) | ✅ | harness tests, 100k run |
| — | MUNINN text guide | 🟢 | — |

## Milestone 1B: balance investigation (complete; nothing adopted)
- `scripts/huginn-1b.ts` and `huginn-1b-report.ts`: controlled, reproducible experiments with in-process patches only.
- `RULES` levers `firstPlayerSkipsFirstDraw`, `secondPlayerFirstTurnRune` and `suddenDeathFromTurn`: **default OFF**,
  test-covered, used only by HUGINN. Players see the Milestone 1A rules unchanged.
- Recommendations R1–R9 await the founder (MILESTONE_1B_AAR.md).

## Milestone 1C: provisional balance default (implemented; certification partial)
- Defaults in data files. `data/balance.ts` provides profiles (`m1c` default, `m1a` rollback, experimental)
  and `applyBalancePatch` (undoable).
- Development safeguards (attack floor, duplicate keywords) with full disclosure in the card sheet and
  the oath dialog. Copies developed under earlier rules are preserved.
- Fimbulwinter remains experimental and off: round-based, simultaneous, warning at turn 30.
- HUGINN-only scripted policies (aggressive, defensive, efficient, random-legal). MÍMIR is unchanged.
- Not implemented (by scope): advanced MÍMIR, FUND, RÚN economy, retraining, HOF, multiplayer,
  monetization, deployment, divine ability system.

## Known limitations
Client-authoritative combat (local PvE only) · profile key is an identifier, not a password ·
formation bonuses are provisional placeholders for relationship abilities · MÍMIR: greedy heuristics,
one adaptive statistic, undeveloped opponent deck · mobile nav lacks scroll affordance · lint warnings ×4,
bundle > 500 kB · balance skews BF1/BF2 unresolved (founder decision).

## Pending (not started, intentionally)
FUND (approved design requirement, see FUND_DESIGN.md; implementation awaits review of quantities and milestone) · HOF (proposal only) ·
Milestone 2 features, TÝR, ÞING, multiplayer, global rarity, server-authoritative replay, accounts,
catalogue expansion, any monetization.
