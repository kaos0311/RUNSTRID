# RÚNSTRÍÐ — Milestone 1A After-Action Report (HUGINN Verification & Stabilization)

Date: 2026-12-11 (UTC). Scope: verification and stabilization only. No Milestone 2 work, no deployment,
no card rebalancing. Baseline preserved as git tag `milestone-1-baseline` (commit a6a6d8c) and
`/app/baselines/milestone-1-baseline.tar.gz`.

## 1. Actual test results (final run)
| Check | Result | Evidence |
|---|---|---|
| Vitest engine suites | **60 / 60 passed** (original 44 + 14 integrity + 2 harness) | `cd frontend && yarn test` |
| pytest persistence | **8 / 8 passed** (original 5 + 3 new) | `cd backend && pytest` |
| TypeScript (`tsc -b`) | passed, 0 errors | `yarn typecheck` |
| Lint (oxlint) | 0 errors, 4 warnings (fast-refresh export hints; 2 in shadcn files) | `yarn lint` |
| Production build | passed; warning: JS chunk > 500 kB | `yarn build` |
| Mutation checks | 3 / 3 deliberate rule breaks caught (formation overlap, Guard bypass, concession reward) | §4 |
| Browser playthroughs | 3 runs, all passed, 0 unexpected HTTP ≥ 400 | §7 |

### The two tests that failed on first authoring (Milestone 1)
1. *"Guard units must be attacked before the Hearth or other units"* — original assertion read
   `board.find(shieldmaiden).damage === 3`. A Berserker (3 attack) hitting a Shieldmaiden (3 health)
   correctly kills it, so `find` returned `undefined` → TypeError. **Engine correct; test wrong.**
   Change: assert the Shieldmaiden is removed and the Seer remains. The two Guard-rule assertions
   (Hearth attack rejected, non-Guard target rejected) were never changed.
2. *"in combat a unit receives only one formation bonus"* — the setup deployed Ragnar (4) + Lagertha (3)
   + Björn (4) = 11 rune with 10 available, so the engine threw `Not enough Rune Power` before any
   assertion. Change: setup rune set to 20. Assertions unchanged (Ragnar attack = 3 −1 Vanguard −1 Týr
   +1 Trinity = 2; formation ids switch from United by Oath to The Iron Bloodline).
   **Evidence they still validate the rules:** mutating `aett.ts` to allow overlapping formations makes
   both ÆTT tests fail; mutating `combat.ts` to ignore Guard makes the Guard test fail (§4).

Concession exploit: dedicated regression tests exist — `combat.test.ts › concede › …grants no survival
credit`, `integrity.test.ts › conceded battles award no XP…`, `› deploy-and-concede loops earn nothing`.
All three fail when the protection is removed.

## 2. Actual simulation results (HUGINN)
**100,000 / 100,000 planned battles completed.** Reproducible seeds per batch (see
`frontend/scripts/huginn-suite.ts`); raw results `reports/huginn/<batch>.json`; tables
`reports/huginn/SUMMARY.md`. Verification batches (2,000 games at 2 % scale, `*-verify.json`) ran first.
Execution: 15 parallel processes, 7 min 44 s wall clock (14:38:17–14:46:01 UTC), 5,361 CPU-seconds.
The first full-suite launch was killed with its shell session before writing anything; it was re-run;
no numbers come from the lost attempt.

| Distribution | Planned | Completed | Batches |
|---|---|---|---|
| Baseline card & deck balance | 20,000 | 20,000 | B1, B2 |
| First/second player | 20,000 | 20,000 | P1, P2 (same seed, first player swapped) |
| Individual/Duality/Trinity | 20,000 | 20,000 | F1–F4 (formations ON vs OFF, identical decks) |
| AI difficulty | 15,000 | 15,000 | A1–A3 |
| Developed vs undeveloped | 15,000 | 15,000 | D1–D3 |
| Randomized stress & edge cases | 10,000 | 10,000 | S1 (incl. chaos agent) |

Integrity across all 100,000 battles: **0 invalid states** (checked after every action: board ≤ 5,
hand ≤ 8, rune bounds, Hearth bounds, no dead units on board, formation size ≤ 3 with exact members,
unique card uids), **0 unhandled exceptions**, **0 action-cap/loop hits**, **0 battles exceeding the
turn limit**, 111 turn-limit draws (all in F1), **77,799 deliberately illegal chaos actions all rejected**
by `RuleError` with state unchanged. Harness self-test proves the invariant checker detects corrupted states.

Key metrics (full table in SUMMARY.md):
- First-player win rate in controlled mirrors: **72.9 % (B1 Jarl), 76.8 % (P1 Warrior), 73.8 % (P2 Novice)**.
- Battle length (avg / median / max total turns): 14.7–23.7 / 15–23 / ≤ 59 in normal batches; F1 39.7 / 38 / 60.
- Rune Power utilization: 70–78 % normal play; 43 % in F1 (Guard-heavy stalls).
- AI difficulty: Warrior beats Novice 62.6 %; Jarl beats Warrior 54.5 %; Jarl beats Novice 68.3 %.
- Formations (identical decks, ON vs OFF): Trinity-ready **71.3 % vs 26.4 %** (2.2 % draws);
  Duality-ready **55.3 % vs 44.7 %**. Activation counts and win-when-active per formation in SUMMARY.md.
- Development (formations off): All-Vanguard L3 + Freyja **0.1 %** vs undeveloped; All-Raider L3 + Thor
  **59.6 %**; random legal development **31.4 %**.
- Card win-when-deployed (correlational): highest Young Björn 54.3 %, Hvítserkr 53.8 %, Lagertha 53.6 %,
  Ragnar 53.3 %; lowest Norse Seer 44.0 %, Runecaster 44.3 %. Starter Warband (L1) beats base deck 66.3 %.

## 3. Identified defects and confirmed fixes
| ID | Severity | Defect | Fix | Evidence |
|---|---|---|---|---|
| D1 | High | All public-preview visitors shared ONE server profile (`slot=local`) and could overwrite each other | Per-browser profile key (localStorage) sent as `?slot=`; key shown in Chronicle with manual switch | Browser run 2: second context got a different key and a fresh saga; `test_profiles_are_isolated_by_slot` |
| D2 | Medium | Concede-farming: conceded battles still granted XP to deployed copies | Conceded battles award no XP, records or accomplishments (still a profile loss) | 3 regression tests + mutation; browser run 1 |
| D3 | High (integrity) | Import and backup-restore bypassed GUÐBAND permanence | Insert-only oath ledger (`oath_ledger`) checked on PUT, import and restore; survives reset | `test_oath_survives_import_restore_and_reset` |
| D4 | Medium | Server accepted impossible progression (level ≠ XP, oath below L3, unearned accomplishments, wins > battles, unknown ids) | `plausibility_errors()` in `lib/save_rules.py`; constants mirrored in `lib/game_constants.py` with a Vitest drift check | `test_plausibility_rejects_impossible_progress`, `constants stay in sync`; browser 422 on impossible import |
| D5 | Low | Rarity panel did not show local population | Shows matching / same-card / population counts and what the signature counts | Browser run 2 |
| D6 | Low | Documentation drift (see §8) | Docs updated | this report |
| D7 | Low | Mobile: header nav scrolls horizontally with no visual affordance | **Not fixed** (cosmetic) | mobile screenshot |
| D8 | Info | Lint warnings ×4, bundle > 500 kB | **Not fixed** | §1 |

A suspected defect ("invalid import shows success toast") was a test-selector artifact (stacked toast);
re-verified: HTTP 422 with reason shown, non-JSON rejected client-side, save unchanged.

## 4. ÆTT integrity (Phase 3) — all verified by tests
Max 3 members (unit + harness invariant) · no unit in two formations · each formation active at most
once per side (duplicate copies stay Individual) · Trinity replaces Duality (attack value proves no
stacking) · individual abilities still usable inside formations · removing a member dissolves the
formation and its bonus · re-forming does not reset cooldowns · eligibility is per copy · divine
prerequisites enforced · unrelated 4th/5th units cannot join or amplify a Trinity · chains bounded
(onDeath loop capped at 10 passes; effects never trigger effects except death; AI turn capped at 40
actions — 0 cap hits in 100k battles). Attack/Guard formation bonuses remain **provisional placeholders**
for the intended relationship abilities; no permanent stat upgrades were added.

## 5. ARFR / GUÐBAND (Phase 4)
Verified: duplicate independence; threshold-exact, single awards; conceding/low-effort loops earn
nothing; undeployed copies earn nothing; oath permanent in engine, PUT, import, restore and after reset;
save/reload round-trips; impossible records rejected.
**Local save security limits (honest):** combat runs in the browser and results are client-reported.
Anyone can send a *plausible* fabricated save (e.g. more battles with matching XP). The profile key is a
bearer identifier, not a password; anyone holding it can read or overwrite that profile. The ledger is
per profile — a new profile starts clean. This is tamper-*resistance* for honest local play, **not**
production anti-cheat. Rankings, official progression and global rarity require server-authoritative
battles (seed + action log replay), deferred.

## 6. SAGA rarity (Phase 5)
Signature = base card, level, specialization, oath, saga-title flag, accomplishment set. Excluded: copy
id, serial, cosmetics, custom names (none exist), XP within a level, raw counters (damage, kills
counts). Display: "N of M local <card> copies share this configuration · local population P · not a
global statistic". Updates on level, specialization, oath and accomplishments (tests + browser).
Note for founder: accomplishments are part of the signature; if that is judged "too fine", remove them.

## 7. MÍMIR assessment (Phase 6)
| Aspect | Current implementation |
|---|---|
| Fixed difficulty rules | Novice: first affordable card, attacks Hearth/first Guard, no abilities. Warrior: highest-cost card, lethal check, trades only when it survives. Jarl: value-scored trades, abilities, lethal check. |
| Tactical decision-making | Greedy one-step heuristics; no search or look-ahead. |
| Persistent adaptive learning | One persisted statistic: player Hearth-attacks vs unit-attacks across battles. Jarl only, after ≥ 2 battles and ≥ 5 attacks: if ratio > 0.6 it prefers Guard deployment and board clearing. Not machine learning. |
| Player behaviour recognition | That single public ratio only. |
| Opponent deck development | None — fixed undeveloped 30-card base deck; cannot form relationships. |
| Information boundary | Decisions use `observe()` only (own hand + public board/Hearth/hand count/deck count). Tests assert the view's shape and that decisions are invariant to hidden player info. No draw manipulation, no stat bonuses. |
Deferred: deeper adaptation, developed AI warbands, look-ahead.

## 8. Documentation review (Phase 1) — discrepancies found and corrected
"Single local profile" was in fact shared by all preview visitors (D1) · STATUS listed 19 combat tests
(20) · TEST_RESULTS called modifiers "sidegrades" based only on net-stat sums — simulation disproves value
neutrality (BF2) · GAME_DESIGN implied concession earned XP (D2) · ARCHITECTURE claimed affiliation
changes were refused, true only for PUT (D3) · no plausibility validation existed (D4) · lint/build not
previously reported · no versioned baseline existed despite the Charter.

## 9. Balance findings — RECOMMENDATIONS ONLY (nothing rebalanced)
- **BF1 First-player advantage ~73–77 %.** Recommend testing compensation for the second player
  (e.g. +1 Rune Power on their first turn, or first player skips the first draw) and re-running P1/P2.
- **BF2 Net-zero "sidegrades" are not value-neutral** — attack is worth far more than health
  (Vanguard+Freyja 0.1 %, Raider+Thor 59.6 %; random development makes decks weaker, 31.4 %). Recommend
  re-pricing (e.g. Vanguard/Freyja +2 health for −1 attack) and replacing the net-sum unit test with a
  simulation tolerance band (e.g. 45–55 % vs undeveloped).
- **BF3** Formations clearly matter (71.3 % Trinity ON vs OFF); keep bonuses provisional until bespoke abilities.
- **BF4** Guard stacking (Týr + Iron Bloodline) causes stalls: all 111 turn-limit draws, 43 % rune use.
- **BF5** Named cards outperform general cards (Warband 66.3 % vs base); Seer and Runecaster weakest.
- **BF6** Difficulty separation modest (Jarl vs Warrior 54.5 %).

## 10. Remaining limitations
Client-authoritative combat; profile key not secret; formation bonuses provisional; MÍMIR adaptation
minimal and opponent decks undeveloped; MUNINN text-only; no TÝR/ÞING/multiplayer/global rarity;
mobile nav affordance; bundle size.

## 11. Readiness assessment for Milestone 2
**Engine & persistence: READY** — 100,000 simulated battles with zero invalid states, exceptions or
loops; 60 + 8 automated tests green; integrity defects D1–D5 fixed and verified.
**Balance-dependent work: NOT READY** until founder decisions on BF1 (first-player compensation) and
BF2 (sidegrade re-pricing), because Trinity abilities built on today's values would inherit both skews.
**Overall: conditionally ready** — recommend Milestone 2 begin with the two balance decisions and a
HUGINN re-run, then relationship abilities.

Founder decisions requested: BF1, BF2; confirm "concede awards nothing"; confirm "one instance per
formation per side"; confirm specialization permanence; confirm whether accomplishments belong in
the rarity signature.
