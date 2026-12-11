# MILESTONE 1C — After-Action Review: HUGINN Balance Implementation & Certification

Date: 2026-12-11 (UTC). Baseline preserved first: git tag **`milestone-1b-baseline`** (with `milestone-1a-baseline`
and `milestone-1-baseline`). Raw data: `reports/huginn-1c/**.json`. Tables: `reports/huginn-1c/SUMMARY.md`.
Compatibility table: `reports/m1c-compatibility.md`. Human playtest protocol: `PLAYTEST_PROTOCOL.md`.

**Bottom line: the authorized values are implemented as the provisional default, but they cannot be
certified as balanced.** First-player compensation works. Vanguard and Freyja at +3 HP overshoot because
of their interaction with the new attack floor. Several nonlinear combinations and matchups remain outside
the investigation band. Recommended corrections are listed in §8 for founder approval.

## 1. Implemented balance changes (provisional default, profile `m1c`)
| Change | Before (M1A/1B) | Now | Location |
|---|---|---|---|
| Second-player opening Rune Power | 0 | **+1 on their first turn only**, logged in the battle saga | `RULES.secondPlayerFirstTurnRune`, `combat.ts startTurn` |
| Vanguard | +1 HP / −1 Atk | **+3 HP / −1 Atk** | `data/development.ts` |
| Freyja | +1 HP / −1 Atk | **+3 HP / −1 Atk** | `data/development.ts` |
| Raider, Thor | +1 Atk / −1 HP | unchanged | — |
| Norse Seer | 1/2 | **1/3** | `data/cards.ts` |
| Norse Runecaster | 1/3 | **2/3** | `data/cards.ts` |
| Minimum development attack | none (0 allowed) | **≥ 1 for ordinary attacking warriors**; breaching options are *incompatible and disclosed*, never clamped, so no benefit is granted for free. Cards flagged `nonAttacking` (future supports/structures) are exempt. | `DEVELOPMENT_RULES.minDevelopedAttack`, `arfr.developedProfile` |
| Duplicate keywords | allowed (pure downgrade) | **blocked**: a specialization or god may not grant a keyword the card already has, from its base or from the other development; disclosed before selection, with no substitute benefit | `DEVELOPMENT_RULES.blockRedundantKeywords` |
| Development disclosure | name and text only | every option shows the **resulting attack, health and keywords** plus any incompatibility. The oath dialog shows now/after stats, benefit, tradeoff, unchanged abilities and the Trinity pantheon consequence. | `CardDetailSheet.tsx` |

**Rollback and comparison**: `data/balance.ts` holds profile `m1a`, with the exact previous values and
rules, plus the experimental profiles. `applyBalancePatch()` applies a profile in-process and returns an
undo function (test-covered). Git tag `milestone-1b-baseline` is the code-level rollback.

**Earned progression preserved**: card identities, save schema (`save_version` 1) and the backend rules
are unchanged. Copies developed under the old rules (e.g. Týr on Lagertha, Freyja on Shieldmaiden) still
load, validate, keep their affiliation permanently and fight with their computed stats. The UI notes
"Developed under earlier rules … kept unchanged". This is covered by frontend and backend tests.

## 2. Still experimental (not default)
| Lever | Exact values | Status |
|---|---|---|
| Fimbulwinter | Off by default (`suddenDeathFromTurn: 0`). The test profile `m1c-fw40` is described in §6. | continued testing |
| Warden re-price | Guard / **−1 HP** instead of −1 Atk (`m1c-warden`) | controlled testing; results in §5 |
| Vanguard/Freyja +2 HP | `m1c-hp2` | evidence for §8 |
| Formation variants | `m1c-duo0`, `m1c-tri0`, `m1c-duokw`, `m1c-tri1`, `m1c-duokw-tri1` (exact values in `balance.ts`) | evidence for §8 |
| First-player skip-draw | lever retained, off | not recommended |

## 3. HUGINN execution (actual)
- **497,600 / 497,600 battles**: 0 invalid states, 0 unhandled exceptions, 0 action-cap hits. 9,073
  draws, almost all from the scripted *defensive* policy's deliberate passivity.
- 35,625 CPU-s across 15–16 parallel processes; wall time about 75 minutes in four runs.
- **Seeds**: every batch has a fixed base seed (suite base 3000 + 100 × suite index + batch number). The
  **holdout** set uses base + 500000, independent of all M1A/M1B seeds. Per-game seed = base × 31 + pair × 7919.
  Mirrored pairs swap the first player. Exact base seeds per batch are in the appendix of `SUMMARY.md`.
- **Opponent policies**: MÍMIR Novice, Warrior and Jarl, plus new HUGINN-only scripted policies
  (aggressive, defensive, resource-efficient, random-legal). MÍMIR itself was not changed.
- **Confidence intervals**: ±2.2 at 2,000 games, ±2.5 at 1,500, ±3.1 at 1,000, ±3.5 at 800.
- **Baseline reproduction**: profile `m1a` in the 1C runner reproduces the 1B numbers (for example
  Vanguard 12.9 % vs 12.8 %, first player 74.8 % vs 72.3–77.3 %). Holdout and primary seeds agree within
  confidence on every batch below.

## 4. Results vs targets (rates over decided games; primary / holdout)
**First and second player** (target 48–52 %, investigate outside 45–55 %)
| Batch | M1A | **M1C** |
|---|---|---|
| Base mirror, Jarl | 74.8 / 72.2 | **51.5 / 52.0** |
| Base mirror, Warrior | 76.2 / 76.8 | 54.8 / 56.1 · |
| Base mirror, Novice | 75.1 / 73.3 | 53.6 / 53.1 |
| Starter Warband mirror, Jarl | 77.4 / 75.3 | 55.2 / 52.3 |
| Policies: aggressive / efficient / random-legal / defensive | 80.9 / 73.6 / 56.7 / 58.0 | **50.1 / 51.0 / 49.9** / 57.2 |

**The compensation is effective across policies.** Warrior mirrors (55–56 %) and the passive defensive
policy (57 %) sit slightly above the preferred band but inside the investigation band.

**Specializations and gods** (each option on every eligible base-deck card vs the undeveloped base; target 45–55 %)
| Option | M1A | **M1C (shipped)** | M1C + Vanguard/Freyja +2 HP |
|---|---|---|---|
| Vanguard | 12.9 / 13.5 | **69.7 / 70.8 ⚠** | 53.7 / 54.3 |
| Freyja | 9.9 / 9.9 | **63.7 / 63.9 ⚠** | 46.9 / 49.3 |
| Raider | 51.5 / 51.1 | 49.4 / 50.0 | = |
| Thor | 54.1 / 52.1 | 50.1 / 47.8 | = |
| Skirmisher | 49.7 / 50.0 | 50.3 / 51.7 | = |
| Marksman | 55.2 / 55.9 | 56.6 / 57.4 · | = |
| Njörðr | 43.9 / 45.9 | 42.5 / 44.4 · | = |
| Odin | 40.2 / 41.2 | 60.1 / 59.1 ⚠ (blocked on 1-attack cards and on Archer) | = |
| Warden | 38.5 / 39.3 | 39.1 / 40.0 ⚠ | (Guard/−1 HP: 45.7 / 45.9) |
| Týr | 0.3 / 0.9 | 6.1 / 6.8 ⚠ | = |
| Random legal development vs undeveloped | 32.9 / 34.5 | **64.8 / 65.4 ⚠** | 56.3 / 57.1 · |

Policy dependence is large. For Vanguard (shipped +3), the deck wins 42 % against the aggressive policy,
58 % against defensive, 69 % against efficient and 75 % against random-legal. With +2 HP: 35 / 59 / 55 / 53 %.
Aggressive play undervalues health in both versions.

**All 25 specialization + god pairs** (every card where both are reachable, 800 games each): 15 of 25 are
inside 40–60 % on both seed sets. Outliers:
- **Vanguard + Thor 97.3 / 97.4 % and Raider + Freyja 89.1 / 91.1 %** (see D-5).
- Vanguard + Njörðr 63–68 %, Marksman + Freyja 64–67 %, Warden + Freyja 62–65 %, Raider + Odin 66 %.
- Below the band: Raider + Thor 37 %, Marksman + Týr 30–33 %, Raider + Týr 39–41 %.

Reachable legal pairs: **91 of 160** (card × specialization × god).

**Formations**: see §5. **Heroes**: see §5. **Archetypes** (Jarl, undeveloped): defensive beats offensive
69.6 / 68.3 %, defensive beats mixed 69.9 / 70.8 %, and offensive loses to mixed at 37.9 / 38.5 %.
Developed defensive (Vanguard/Freyja) beats developed offensive (Raider/Thor) 83.0 / 83.6 % with M1C
values; it was the reverse at 2.4 % under M1A.

## 5. Investigations
**Power valuation is nonlinear.** "1 attack ≈ 3 health" (1B) held only while weak copies were allowed to
reach 0 attack. With the attack floor, the cards that would have been crippled are excluded and +3 HP
overshoots. +2 HP is closer under every MÍMIR level. Observed interactions:
- attack breakpoints (1-attack cards cannot pay attack costs);
- health breakpoints (1-health cards cannot pay health costs: Berserker, Archer);
- keyword saturation (Týr Guard on every unit ≈ no Guard at all);
- cost (Jötunn's value differs between Jarl and efficient play);
- opposing deck composition (Vanguard and Freyja are strongest against undeveloped decks and random play);
- opposite tradeoffs cancelling (D-5).

The valuation is therefore an empirical, context-specific estimate, not a rule.

**Formation balance (Duality vs Trinity, tested independently)**: defensive Vanguard/Æsir warband, Jarl.
| Profile | ON vs OFF, identical decks | Formation deck vs equally developed base deck | Duality-only warband ON vs OFF |
|---|---|---|---|
| m1c (Duality +1 Atk; Trinities as M1A) | 69.3 / 70.8 ⚠ | 61.9 / 63.9 ⚠ | 56.3 / 57.6 |
| m1c-duo0 (no Duality bonus) | 56.9 | 46.5 | 47.9 |
| m1c-tri0 (no Trinity bonus) | 62.9 ⚠ | 52.5 | 56.3 |
| m1c-tri1 (Trinities reduced) | 65.6 ⚠ | 56.8 · | 56.3 |
| **m1c-duokw** (Duality role keyword instead of +1 Atk) | 57.9 / 61.1 | **48.7 / 53.5** | 54.4 / 55.6 |
| m1c-duokw-tri1 | 53.7 / 56.9 | 43.7 / 49.1 | 54.4 / 55.6 |

- Control: the same comparison with formations off on both sides gives 41.5 / 43.1 %, so the formation
  lift is the difference from that.
- **Confirmed: the Duality +1 attack bonus contributes about twice as much as the Trinity bonus**
  (−12.4 vs −6.4 pts ON vs OFF). Reducing only Trinities (tri1) leaves the formation deck at 56.8–65.6 %,
  which is not sufficient.
- Raider/Thor formation decks gain nothing from formations (47.9–49.8 %) because their Trinities form
  only in games already won.
- Law of Three is unchanged and re-tested: maximum three members, exclusive membership, Trinity replaces
  its Dualities, no stacking of identical formations, no recursion, no fourth or fifth card amplification.

**Heroes vs standard warriors** (substitution test: base deck vs the same deck with that card replaced by
the reference Norse Spearman; >50 % means the card adds value; primary / holdout):
- Mean per-card value, Jarl: named 52.4 %, general 46.1 %. Efficient policy: 50.1 % vs 45.5 %. The
  ranges overlap heavily: named 43–61 %, general 36–58 %.
- Above budget: **Young Björn 61.2 / 59.1 %** and **Young Ragnar 60.6 / 58.4 %** under Jarl (53–55 % under
  efficient play). Below budget: **Runecaster 38.9 / 41.6 % (36–40 % efficient)**, Shieldmaiden 41–44 %,
  Berserker 43–46 %, and also the named Ívarr (44–48 %) and Ubba (43–51 %).
- Starter Warband vs base: Jarl 57.4 / 56.0 %, Warrior 63.7 / 64.9 %, Novice 68.0 / 68.1 %, efficient
  63–65 %, aggressive 64–68 %, random-legal 52–59 %, defensive 45–46 %. **The advantage shrinks as decision
  quality rises.**
- The deficit is concentrated in specific cards (Björn and Ragnar high; Runecaster, Shieldmaiden,
  Berserker, Ívarr and Ubba low), not in names. No global hero or warrior change is justified.

**Warden at Guard / −1 HP (controlled test)**
- Interaction rules: applies only to cards offering Warden (Berserker, Spearman, Archer, Seer, Jötunn).
  It becomes illegal where health would drop below 1 (Berserker, Archer); duplicate Guard is blocked; the
  attack floor no longer bites.
- Results: Warden deck vs base 37.3 / 37.1 % → **45.7 / 45.9 %** (in band). Defensive-Warden deck vs
  offensive deck 77.9 / 77.1 % → 68.0 / 68.5 %.

## 6. FIMBULWINTER (continued testing; default off)
| Item | Specification as tested |
|---|---|
| Effect | At the start of every round from the first round starting on or after turn 40, **both** Hearths take the same frost damage at once: 1, then 2, then 3 … (+1 per round). If both fall, the battle is a draw. |
| Turn vs round | A *turn* is one side's turn (the battle counter rises by 1 per turn). A *round* is two turns: the first player's turn (odd) then the second player's (even). Turn 40 is the second player's, so frost first hits in round 21 (turn 41). |
| Symmetry | Identical damage to both sides at the same moment, so seat order never decides who falls first. |
| Advance warning | Battle-saga message at turn 30 and an on-screen banner from turn 30 (`suddenDeathWarningTurns` = 10). |
| Determinism | No randomness; tests prove replay equality and the exact damage sequence. |
| Paid or real-time escape | None; no waiting and no purchases. |

Results (fw40 vs off, primary / holdout):
- **Defect found and fixed during M1C**: the first implementation applied frost per turn, starting on the
  second player's turn. Fully passive defensive mirrors went to the **first player 100 %**. The corrected
  round-based version ends those mirrors in mutual-frost draws (average turn 52.9 instead of 60) with no
  seat advantage. The superseded results are kept as profile `m1c-fw40-v1`.
- **Jarl matchups are unaffected** within confidence: base mirror 52.0 vs 52.1 %; defensive vs base
  68.5 vs 68.7 %; defensive developed vs offensive developed 84.1 vs 84.1 %; Trinity-defensive ON vs OFF
  70.4 vs 70.4 %. These games rarely reach turn 40.
- **Legitimate defence is not penalized**: a defensive deck with the defensive policy against an
  aggressive deck wins 83.5 % with or without frost.
- **Interaction with Guard and high health**: frost bypasses Guard (it targets Hearths), and unit health
  is irrelevant to it. It only shortens battles that both sides refuse to resolve. **It does not resolve
  them**: a passive mirror still ends in a draw, just about 7 turns earlier.
- Under MÍMIR there were almost no stalemates to resolve after M1C. The 1B Týr Guard-wall stall source
  is now blocked by the duplicate-keyword rule.

## 7. Defects identified (M1C)
| ID | Defect | Status |
|---|---|---|
| D-3 | **Attack-floor dead ends**: Norse Seer has *no* legal specialization; Shieldmaiden and Hearthguard have only Raider; three gods are unavailable to 1-attack cards. This limits independent development of standard warriors. | Open: needs an approved alternative tradeoff (e.g. a cost or health variant); nothing was silently substituted |
| D-4 | **Value of +3 HP depends on the attack floor** (Vanguard 70 %, Freyja 64 %, random development 65 %). | Open: recommendation R-A |
| D-5 | **Opposite tradeoffs cancel into free stats**: Vanguard + Thor (−1+1 attack, +3−1 health) = +2 HP for nothing, 97 %; Raider + Freyja 91 %. | Open: recommendation R-B |
| D-6 | **Fimbulwinter v1 seat asymmetry** (second player always hit first). | **Fixed**: round-based simultaneous frost, tested |
| D-7 | **Harness invariant too strict** for the new opening bonus (an unspent bonus still shows on turn 3). | **Fixed** (unusable leftover permitted only on turn 3) |
| D-8 | **"2/1 Rune Power" was unexplained** on the second player's first turn. | **Fixed**: saga log line "Second-player compensation …" |
| D-9 | **Týr remains unplayable deck-wide** (6 %): Guard on every unit cancels Guard's purpose. | Open: per-card tactical redesign (divine identities, future) |

## 8. Recommendations for founder approval (nothing below is adopted)
- **R-A**: Vanguard and Freyja **+2 HP / −1 Atk** under the M1C safeguards. Evidence: 53.7–54.3 % and
  46.9–49.3 %; random development 56–57 %; policies mostly 47–60 %.
- **R-B**: forbid a specialization and god whose stat tradeoffs offset each other. For example, a
  development may not have a net-positive attack *and* net-positive health change relative to base.
  Alternatively, show the pair as incompatible. Fixes D-5.
- **R-C**: Duality bonus becomes a role keyword instead of +1 attack (`m1c-duokw`: United by Oath →
  Guard, Strength and Cunning → Ranged, Brothers in Arms → Swift). Trinities stay as they are for now;
  M2 tactical abilities will replace them.
- **R-D**: Warden Guard / −1 HP (45.7–45.9 %).
- **R-E**: targeted card review instead of a global hero change. Björn (61 %) and Ragnar (61 %) down
  slightly, or their abilities re-costed; Runecaster (36–42 %), Shieldmaiden and Berserker up. Per-card
  substitution tests are the acceptance check.
- **R-F**: design an approved alternative tradeoff for floor-blocked 1-attack cards (D-3), for example
  "+2 health, +1 Rune cost". This needs approval because it changes card economy.
- **R-G**: keep Fimbulwinter experimental. It is fair now, but it does not create stalemates' resolution
  and has no measurable effect on MÍMIR games. Decide whether it is needed at all once human playtests
  show stall frequency.
- **R-H**: investigate why offensive archetypes lose to defensive and mixed decks under MÍMIR (31–38 %),
  separating AI tactics from card values, before M2.

## 9. Regression testing (actual)
- **Vitest: 79/79** across 7 files (64 before M1C). New or updated coverage:
  - opening Rune Power (spendable once, no carry-over);
  - attack floor with no-free-benefit and nonAttacking exemption;
  - Týr against every base card;
  - duplicate keywords across all combinations;
  - all reachable specialization + god combinations;
  - Law of Three replacement, exclusivity and no stacking;
  - Fimbulwinter warning, simultaneity, draw on mutual kill, determinism;
  - earlier-rule copies loading with permanent affiliation;
  - rollback profile exactness;
  - **action-log replay equality**.
- Old tests updated for intentional rule changes: the net-stat proxy replaced by "every option trades
  something away" (balance is certified by HUGINN); "permanent" wording replaced by "already chosen,
  retraining planned".
- **Backend pytest 9/9** (8 + M1C save compatibility). Typecheck clean; production build succeeds; lint
  0 errors, 4 pre-existing warnings.
- Browser on the public URL, no errors:
  - new saga and battle; the second player gets 2/1 Rune Power;
  - developed-save import;
  - option previews and Týr disabled with its reason;
  - oath summary dialog;
  - earlier-rules notice.

## 10. Specialization retraining and divine identity (architecture only)
- Retraining is not implemented. The client blocks re-choosing, and the server oath ledger locks chosen
  specializations.
- A future earned retraining (RÚN, accomplishments, resources) would be a new server-validated ledger
  transition that appends a SAGA history entry and keeps every accomplishment.
- No schema change is needed. GUÐBAND stays permanent, and divine tactical identities are deferred.

## 11. Human playtesting
**Not conducted. No human results exist.** The protocol is ready in `PLAYTEST_PROTOCOL.md`. Everything
above is automated certification against MÍMIR and scripted policies only.

## 12. Certification recommendation and readiness
- **Certified**: first and second player compensation (48–56 % across all MÍMIR levels and three of four
  scripted policies), Raider, Thor, Skirmisher, determinism, save compatibility, and the Law of Three integrity.
- **Not certified**: Vanguard, Freyja, Odin, Warden, Týr, Njörðr (borderline); several specialization +
  god pairs; Duality-driven formation advantage in defensive decks (62–71 %); archetype matchups; hero
  card outliers.
- **Milestone 2 readiness: not yet.** Recommended path:
  1. Founder decisions on R-A to R-F.
  2. One confirmation run: about 30 minutes of compute on the same seeds plus a fresh holdout set.
  3. A first round of human playtests using the protocol.

  After that, M2's tactical relationship and divine abilities can be built on a certified base.
