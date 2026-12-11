# MILESTONE 1B — After-Action Review: HUGINN Combat Balance & Competitive Integrity

Date: 2026-12-11 (UTC). Scope: investigation only. **No balance change has been adopted.** Every card,
specialization, god, formation and rule value in `frontend/src/game/data/*` is unchanged from the
Milestone 1A baseline (git tag `milestone-1a-baseline`, created before any 1B work).
Raw data: `reports/huginn-1b/<experiment>/<variant>__<batch>.json`. Tables: `reports/huginn-1b/SUMMARY.md`.

## 1. Method
- **Controlled experiments**: each variant patches the editable data or rules *in-process only*, inside
  its own simulation process (`frontend/scripts/huginn-1b.ts`). Source files are never modified.
- **Mirrored seeds**: every seed is played twice with the first player swapped. Decks and AI levels are
  fixed per batch, and seeds are fixed per batch, so every figure is reproducible.
- **Confidence**: win rates are reported with 95 % confidence half-widths: ±1.3–1.5 pts at 4,000 games
  and ±2.2 at 2,000.
- **Engine additions**: three experiment levers in `RULES`, each **default OFF**:
  - `firstPlayerSkipsFirstDraw`
  - `secondPlayerFirstTurnRune`
  - `suddenDeathFromTurn` ("Fimbulwinter", escalating Hearth damage at turn start)
- **Baseline preservation evidence**:
  1. All 15 Milestone 1A verification batches re-run after the lever code was added are **bit-identical**
     to the stored 1A results (wins, draws, first-player wins, turn stats, per-card and per-formation counts).
  2. The K0 control batches in a later, separate run equal the P0/T0/G0/N0/S0 results exactly.
  3. A new test, `levers.test.ts`, asserts the levers are off by default and behave as specified when on.

## 2. Execution summary (actual)
| Item | Result |
|---|---|
| Battles planned / completed | **363,000 / 363,000** (128-job suite + 27-job package checks) |
| Invalid combat states | **0** |
| Unhandled exceptions | **0** |
| Action-cap (loop) hits | **0** |
| Turn-limit draws | 493 (all in Guard-heavy Vanguard/Týr batches without Fimbulwinter, or the zero-bonus control) |
| CPU time | 25,332 s across 15 parallel processes |
| Vitest | **64/64** (60 existing + 4 new lever tests) |
| Backend pytest | **8/8** |
| Typecheck / build / lint | clean / success / 0 errors (4 pre-existing warnings) |
| Browser (public URL) | new saga → battle → 6 turns; no errors except the designed 404 "no saga yet" on first load |

## 3. Findings and recommendations (for founder approval; none applied)

### BF1 — First-player advantage
| Variant | Mean first-player win (4 configurations) | Range |
|---|---|---|
| P0 baseline (+1 card for second player) | 75.3 % | 72.3–77.3 % |
| P1 +2 cards | 71.2 % | 66.5–74.5 % |
| P2 first player skips opening draw | 66.8 % | 60.5–73.3 % |
| **P3 second player +1 Rune Power on first turn** | **52.4 %** | **50.4–54.0 %** |
| P4 P2 + P3 | 43.8 % (overshoots) | 38.6–50.1 % |
| P5 +2 Rune Power | 40.9 % (overshoots) | 38.5–44.0 % |
| P6 P2 + 2 cards | 62.8 % | 55.2–72.5 % |
| P7 +1 Rune Power, no bonus card | 60.7 % | 55.6–65.5 % |

Card compensation barely matters; tempo (Rune Power) is what decides the opening.
**Recommendation R1: adopt P3** (keep the +1 card, add +1 Rune Power on the second player's first turn only).

### BF2 / BF2b — Attack vs health, and specialization/god imbalance
Measured by giving every eligible card in the base deck one option at level 3, against the undeveloped
base deck, with formations off. The sidegrade target band is 45–55 %.

| Option | Baseline | Best tested variant |
|---|---|---|
| Vanguard (+1 HP/−1 Atk) | 12.8 % | +3 HP/−1 Atk: 44.3 % alone, **51.8 %** in package K1 |
| Freyja (+1 HP/−1 Atk) | 9.4 % | +3 HP/−1 Atk: 39.4 % alone, **46.0 %** in package K1 |
| Raider (+1 Atk/−1 HP) | 49.5 % ✓ | keep (−2 HP drops it to 25.1 %) |
| Thor (+1 Atk/−1 HP) | 51.5 % ✓ | keep (−2 HP drops it to 19.2 %) |
| Marksman (Ranged/−1 HP) | 55.7 % | keep (edge of band) |
| Skirmisher (Swift/−1 HP) | 46.7 % ✓ | keep |
| Warden (Guard/−1 Atk) | 39.4 % | Guard/−1 HP: **50.5 %** ✓ |
| Odin (Ranged/−1 Atk) | 40.6 % | Ranged/−1 HP overshoots: 67.5 % |
| Njörðr (Swift/−1 HP) | 42.9 % | Swift/−1 Atk collapses: 8.8 % |
| Týr (Guard/−1 Atk) | **0.3 %** | Guard/−1 HP: 18.8 % (still failing) |
| Random legal development | 34.5 % | S5: 53.8 %; package K1: **51.1 %** |

Under MÍMIR's play, **+1 attack is worth about +3 health**. Two structural defects also make some
choices pure downgrades, independent of the numbers:
- **D-1 Redundant keyword grants**: a god can grant a keyword the card already has. Examples are Týr
  on Lagertha, Björn, Shieldmaiden or Hearthguard; Odin on Archer; Njörðr on Hvítserkr or Berserker.
  The player pays the penalty and gains nothing. This is currently selectable in the UI.
- **D-2 Zero-attack units**: −1 Atk options are legal on 1-attack cards (Shieldmaiden, Runecaster,
  Seer, Hearthguard), which then cannot attack.
- **Guard saturation**: Guard on every unit cancels its own effect, because all units must then be
  attacked anyway. The deck-wide test therefore understates Týr's per-card value. Per-card swap
  experiments are needed for keyword options (proposed for the next balance pass).

**Recommendations**
- **R2**: Vanguard and Freyja become +3 HP / −1 Atk.
- **R3**: Warden becomes Guard / −1 HP.
- **R4** (rules decisions): block redundant keyword grants (D-1) and require attack ≥ 1 after
  development (D-2).
- **R5**: keep Raider, Thor, Marksman and Skirmisher; Odin, Njörðr and Týr wait for the per-card study.
- **R6**: replace the current "net stats sum to zero" sidegrade test with the HUGINN tolerance band
  (45–55 %) as the acceptance criterion. R2 makes the old proxy fail by design.

### BF3 — "Trinity dominance"
The 1A result (71.3 % ON vs OFF) is real, but it is **not mainly Trinity**:
- **Control** (all bonuses zero): 49.1 % of decided games. The method is sound.
- **Raider/Thor Trinity deck**: ON vs OFF is 50.4 %. Its Trinities form almost only in games already
  won (96–99 % win rate when active), and changing Trinity bonuses changed no outcome.
- **Vanguard/Týr deck**: ON vs OFF is 70.0 %, driven mostly by **Duality +1 Atk in a deck where
  attack is scarce**. Halving Trinity bonuses moved it only to 69.0 % (T1) or 65.8 % (T2).
- **Duality-only warband (L2)**: 58.0 %.
- **Interaction**: R2 (more health) raises the Vanguard/Týr formation effect to 80.7 %. Pairing it
  with T2 formation values (Raven/Brotherhood +1 Atk; Iron Bloodline Guard only) restores 70.8 % (K2).

**Recommendation R7**: if R2 is adopted, adopt the T2 values provisionally. In Milestone 2, replace
stat bonuses with the intended tactical relationship abilities, with a proposed acceptance target of
≤ 65 % for formations ON vs OFF in identical decks.

### BF4 — Named heroes vs standard warriors
- The Starter Warband (L1, no formations) beats the base deck **67.0 %** of the time.
- Win rate when deployed (mirror; correlational) spans 9.4 points: Jötunn 54.3 %, then the named heroes
  Björn, Hvítserkr, Ragnar and Lagertha at 52.5–53.1 %. The weakest are Archer, Berserker, Seer and
  Runecaster at 46.5–46.8 %, and Shieldmaiden at 44.9 %.
- Stat budget (Atk+HP per Rune): most named heroes sit at 2.0 *plus* an ability. Seer and Archer are
  at 1.5, and Runecaster and Draugr at 1.33.
- N1 (Seer 1/3, Runecaster 2/3) brings the warband result to 61.0 %. N2 (also nerfing Björn and
  Hvítserkr) gives 59.7 %, a small extra gain.

**Recommendation R8: adopt N1.** The founder sets the intended hero premium (proposed: warband vs base ≤ 60–63 %).

### BF5 — Guard stalemates
- Draws occur only in Guard-heavy Vanguard/Týr decks: 42 of 2,000 games (GD-trinity). The Guard-wall
  mirror has no draws but lasts 41.8 turns on average.
- **Correction to 1A**: the stalls are not caused by Iron Bloodline's Guard. Removing it (G1) changed
  nothing, because Týr already gives those members Guard. The cause is Týr Guard plus health stacking.
- Fimbulwinter from turn 40 (G2): **0 draws**, win rates unchanged within confidence (72.3 vs 71.9 %;
  51.9 vs 52.8 %), maximum length 52 turns. From turn 30 (G3) it ends games much earlier (average 35 turns).

**Recommendation R9: adopt Fimbulwinter from turn 40** as the anti-stall rule.

### Package check (interactions)
K1 = R1 + R2 + R8 + R9. K2 = K1 + R7.

| Batch | Baseline | K1 | K2 |
|---|---|---|---|
| First player (Jarl / Warrior) | 72.3 / 77.3 % | 53.1 / 53.7 % | 53.1 / 53.7 % |
| Vanguard / Freyja / random development vs base | 12.8 / 9.4 / 34.5 % | 51.8 / 46.0 / 51.1 % | same as K1 |
| Formations ON vs OFF (Vanguard/Týr) | 70.0 % | 80.7 % | **70.8 %** |
| Duality ON vs OFF | 58.0 % | 57.0 % | 57.0 % |
| Warband vs base | 67.0 % | 63.0 % | 63.0 % |
| Turn-limit draws (stall batches) | 42 / 51 | 0 / 0 | 0 / 0 |

**K2 is the recommended candidate package** (R1, R2, R7, R8, R9). R3 and R4 can be added after approval.

## 4. Limitations (honest)
- Every valuation reflects **MÍMIR's policy**: greedy, one decision at a time, no look-ahead. Humans
  may value health and Guard differently. Re-measure after MÍMIR improves, and add human playtests.
- Deck-wide option tests show saturation effects for keywords, so per-card swap studies are pending.
- "Win rate when deployed or active" is correlational (strong positions deploy more), so it is used
  only for ranking, not causation.
- The data cover the 16 base identities, the base deck, the Starter Warband and fixed developed decks,
  not every possible deck.

## 5. Integrity requirements re-checked
- **Divine affiliation**: still permanent. GUÐBAND tests and the oath ledger are unchanged; all tests pass.
- **Specialization retraining**: stays compatible. Specialization is a single field with a history log,
  separate from the oath ledger. A future *earned* retraining action needs no schema change, and
  nothing in 1B blocks it.
- **Scope**: no combat mechanic changed for players (the levers are off), and no FUND, monetization,
  deployment or external service work was done.

## 6. Readiness assessment
Milestone 1B investigation is **complete**.
- Before Milestone 2 or FUND work, the founder needs to:
  1. Approve or reject R1–R9 (recommended: package K2, plus decisions on R3 and R4).
  2. Set target bands: sidegrades 45–55 %; first player 48–55 %; formation ON vs OFF ≤ 65 %; hero premium.
- On approval: apply the values in data files, convert the levers into permanent rules, replace the
  net-stat test with the tolerance-band test, and re-run the full 1A suite plus the 1B package as
  confirmation. That is about 30 minutes of compute.
- After that confirmation run, the combat baseline is fit for Milestone 2 relationship abilities and
  for the approved first FUND slice.
