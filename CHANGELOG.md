# Changelog

## 0.1.4 — Milestone 1C: balance implementation & certification (2026-12-11)
- Provisional default:
  - second player +1 first-turn Rune Power;
  - Vanguard and Freyja +3/−1;
  - Seer 1/3, Runecaster 2/3;
  - attack floor;
  - duplicate-keyword block;
  - full pre-commit disclosure.
- Rollback profile `m1a`; tag `milestone-1b-baseline`.
- Fimbulwinter fixed to round-based simultaneous frost with a warning; still off.
- 497,600-battle certification and PLAYTEST_PROTOCOL.md. 79 + 9 tests.
- Findings and recommendations R-A to R-H: MILESTONE_1C_AAR.md.

## 0.1.3 — Milestone 1B: HUGINN balance investigation (2026-12-11)
- Founder FUND review decisions recorded (FUND_DESIGN §0, GAME_DESIGN, FOUNDING_CHARTER 17–23, ROADMAP).
- Added default-off experiment levers (first-draw skip, second-player first-turn rune, Fimbulwinter),
  the 1B experiment runner and report generator, and 4 lever tests.
- 363,000 simulated battles; findings and R1–R9 in MILESTONE_1B_AAR.md. **No balance value changed.**
- Baseline tag `milestone-1a-baseline`.

## 0.1.2 — FUND design recorded (docs only)
- Approved FUND requirements recorded in GAME_DESIGN.md, FOUNDING_CHARTER.md and ROADMAP.md; proposals in FUND_DESIGN.md.
- HOF recorded as a proposal. No code, combat or monetization changes.

## 0.1.1 — Milestone 1A: verification & stabilization (2026-12-11)
Baseline preserved: git tag `milestone-1-baseline`, `baselines/milestone-1-baseline.tar.gz`.
- Fixed D1: per-browser profile keys — public preview visitors no longer share one profile.
- Fixed D2: conceded battles award no XP, records or accomplishments.
- Fixed D3: insert-only oath ledger enforces GUÐBAND/specialization permanence on import, restore and after reset.
- Fixed D4: server plausibility validation of progression (+ `backend/lib/game_constants.py` with drift test).
- Fixed D5: rarity panel shows matching / same-card / local population counts.
- Added HUGINN headless harness and 100,000-battle suite with reports in `reports/huginn/`.
- Engine: harness/test-only per-side formation toggle; `concededBy` in battle state. No card values changed.
- Tests: +14 integrity, +2 harness (Vitest 60), +3 pytest (8). Docs corrected; MILESTONE_1A_AAR.md added.

## 0.1.0 — Milestone 1 (2026-12-11)
- Pure TypeScript combat engine (seeded, immutable actions, rule validation).
- 16 base cards, 40-copy starter collection with persistent UUID identities and serials.
- MÍMIR AI (Novice / Warrior / Jarl), fair view, public-behaviour adaptation.
- HUGINN AI-vs-AI simulator; MUNINN first-steps guide.
- ARFR development, GUÐBAND permanent oaths, HEIÐR per-copy accomplishments & saga titles.
- ÆTT Duality/Trinity eligibility (deck builder) and resolution (battlefield), Trinity replaces Duality.
- SAGA per-copy history and LOCAL rarity.
- Infinite Forge earned frames × backdrops.
- Versioned server save with permanence validation, backups, export/import/restore/reset.
- Original AI-generated Nordic illustrations; dark iron / bronze UI.
- Fix during verification: conceding no longer grants Survivor credit.
