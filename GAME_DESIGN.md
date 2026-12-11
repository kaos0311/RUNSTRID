# RÚNSTRÍÐ — War of the Nine Realms · Game Design

> Forge your warriors. Choose your gods. Earn your honor. Write your saga.
> The battle may end. Your saga continues.

This document records **all requirements** received for the project. Items marked *(M1)* are part of the
first milestone; everything else is a binding design requirement for later milestones. See
`IMPLEMENTATION_STATUS.md` for what is actually built and verified.

## 1. Governing requirements (permanent)
- All functional gameplay remains free. Monetization is exclusively cosmetic. No pay-to-win.
- No predetermined card rarity (no common/rare/legendary/mythic classes). Quantitative rarity emerges
  only from actual matching card configurations.
- Every individual card copy has persistent identity, development, accomplishments, specialization and
  cosmetic configuration. Duplicates are independently retainable and developable.
- Named characters begin unproven and earn recognizable saga titles / original alternative identities.
- Adaptive AI learns without cheating (no hidden-info access, no draw manipulation). Difficulty adjustable.
- Beginner, casual and advanced players remain supported.
- Card relationships: Individual, Duality, Trinity only. Three cards is the absolute maximum.
- Trinity abilities replace (never stack with) Duality abilities. No overlapping formations, no unlimited
  ability chains, no cooldown exploits.
- Advanced combination eligibility depends on individual development, earned abilities, specialization and
  compatible divine affiliations.
- Divine affiliation (GUÐBAND) is permanently selected once per developed card copy.
- Clan leadership advantages restricted to clan PvE; direct clan assistance only in eligible PvE modes.
- Earned competitive abilities are balanced tactical sidegrades, not unrestricted stat upgrades.
- Purchased and earned cosmetics support modular mix-and-match. Acquired cosmetics remain after
  subscription cancellation. No artificial energy limits, no mandatory dailies, no deliberate obsolescence.
- Combat statistics, development records and cosmetic configurations are stored separately.
- Provisional stats and ability costs live in editable data files, not hardcoded across the app.
- Only genuine LOCAL rarity statistics during the prototype, clearly labeled local.
- Never fabricate test results, populations or rarity statistics. Never present placeholders as operational.

## 2. Development systems (module boundaries)
| System | Purpose | M1 scope |
|---|---|---|
| MÍMIR | Fair adaptive opponent intelligence | 3 difficulties, fair view, public-behaviour adaptation |
| HUGINN | Simulation & balance testing | AI-vs-AI simulator (tests + Codex button) |
| MUNINN | Optional tutorials & guidance | Static first-steps guide in Codex |
| TÝR | Fair matchmaking & competency | Not started (no multiplayer) |
| HEIÐR | Achievements, titles, recognition | Per-copy accomplishments + saga titles |
| ÞING | Clan governance & cooperation | Not started |
| ARFR | Individual card development | XP, levels, specialization |
| GUÐBAND | Permanent divine affiliation | Implemented, enforced client + server |
| SAGA | Card history & quantitative rarity | Per-copy history, local rarity |
| ÆTT | Development-based relationships | Duality/Trinity eligibility + resolution |
| Infinite Forge | Modular cosmetics | Earned frames × backdrops (no store) |
| FUND | Card discovery, pack opening, reward acquisition (approved) | Not implemented, design only |
| HOF | Persistent homestead (proposed) | Record only, scope not approved |

## 3. First milestone (M1)
1. Main menu with original Nordic styling. 2. Modular turn-based combat engine. 3. Player vs computer.
4. Rune Power and Hearth health. 5. Persistent individual card identities. 6. Collection viewer.
7. Functional deck builder. 8. Basic development & accomplishment tracking. 9. Individual/Duality/Trinity
eligibility validation. 10. Automated combat and rules tests. Plus: save, reload, export, import,
backups/recovery, versioned save data, deterministic combat, local rarity.

Provisional settings: 25 starting Hearth, 30-card decks, 5-unit battlefield, max hand 8.

## 4. Starter collection (40 copies, 16 identities)
Named (3 each): Young Ragnar (leadership), Young Lagertha (defense), Young Björn (endurance),
Young Ívarr (strategy/disruption), Young Ubba (reinforcement), Young Hvítserkr (offensive pressure),
Young Sigurðr (opportunism). General (2 each): Norse Shieldmaiden (+1 extra = 3), Norse Berserker,
Norse Spearman, Norse Archer, Norse Runecaster, Norse Seer, Norse Hearthguard, Jötunn Warrior, Draugr.

## 5. Initial relationships
Dualities: Ragnar + Lagertha *United by Oath*; Björn + Ívarr *Strength and Cunning*;
Ubba + Hvítserkr *Brothers in Arms*. Trinities: Ragnar + Lagertha + Björn *The Iron Bloodline*;
Ragnar + Ívarr + Sigurðr *The Raven's Gambit*; Björn + Ubba + Hvítserkr *Brotherhood of Steel*.

## 6. Core combat rules (M1, provisional)
- Each turn: max Rune Power +1 (cap 10), refill, draw 1. Units refresh; cooldowns tick down by 1.
- Deploy a card by paying its rune cost into a free battlefield slot (max 5).
- Units cannot attack on the turn they are deployed unless **Swift**. One attack per unit per turn.
- **Guard**: enemies must attack Guard units first (units and Hearth). **Ranged**: no retaliation when
  attacking a unit. Combat damage is simultaneous.
- Drawing into a full hand (8) loses the card. Empty deck → escalating fatigue damage to the Hearth.
- Hearth at 0 loses; both at 0 draws; 60 total turns → draw. Conceding is a loss and awards no development (1A).
- Activated abilities: rune cost + cooldown (own turns), max once per turn per unit.
- All automatic effect targeting is deterministic (weakest / strongest enemy etc.); the RNG is seeded.

## 7. Development (ARFR / GUÐBAND / HEIÐR / SAGA)
- XP per non-conceded battle for copies that were deployed: 10 + 5/kill + 5 if standing at the end + 10 on victory.
- Levels at 0/25/60/110/180 XP (L1–L5). L2: choose one of two specializations (permanent sidegrade).
  L3: swear one permanent divine oath. L4: earn the copy's saga name.
- Accomplishments are lifetime thresholds per copy (First Blood, Giant-Slayer, Hearth-Breaker, Survivor,
  Victor, Veteran). Every change appends to the copy's permanent history.
- Local rarity = number of local copies of the same base card sharing the exact configuration
  (level, specialization, affiliation, title, accomplishments).

## 8. Formation eligibility (ÆTT)
- Duality: both member copies level ≥ 2. Trinity: each member level ≥ 3, specialization chosen,
  divine affiliation sworn, and all affiliations from one pantheon (Æsir or Vanir).
- On the battlefield, Trinities resolve first; each unit belongs to at most one formation; a formed
  Trinity therefore replaces its constituent Duality. Each formation is active at most once per side;
  surplus duplicate copies fight as Individuals (1A, pending founder confirmation). Bonuses are derived values, recomputed on every
  change, so they never stack or chain.

## 9. FUND — discovery & reward acquisition (approved requirement, not implemented)
Full specification and proposals: `FUND_DESIGN.md`.
- Permanent system for card discovery, pack opening and reward acquisition.
- Earned packs may contain: named heroes; standard warriors and hero-support units; mythological
  creatures; Rune Magic (required for development and upgrade initiation); blessings; sacrifices;
  resources; structures; historical and mythological homesteads; relics and equipment; saga fragments
  and exploration rewards; entry-level free customization items; other approved discoveries.
- Every acquired item has its own identity, development record and acquisition history.
- Opening: distinct containers and environments, interactive rune seals, individual reveals, themed
  audio and visual effects, new-character introductions, Duality/Trinity discovery notifications, MUNINN
  recommendations, Norns' Choice targeted acquisition, quick reveal, skip, bulk opening, persistent
  unopened inventory, reliable claiming with no duplication.
- No rarity tiers: reveal effects reflect discovery type, personal accomplishments and development opportunities.
- Generation, claiming, inventory, history and presentation stay separate. Animations never affect
  outcomes. Duplication via refresh, repeat claims, interrupted openings or save restoration is prevented
  within prototype limits.
- Commercial: all functional rewards are earnable through play. Paid collections may contain only
  disclosed cosmetics. No paid randomized loot boxes, purchased gameplay resources or paid progression.
- Quantities, probabilities, resource costs and milestones still need review. Mythological creatures,
  blessings, sacrifices, structures and relics need their own rules design before implementation; no
  combat mechanics change now.
- HOF (persistent homestead) is recorded for future planning only.

**Founder review 1 decisions** (details in `FUND_DESIGN.md` §0)
- The approved architecture covers:
  - contents fixed and recorded when the pack is earned;
  - transactional claiming with permanent claim records;
  - no duplication through refresh, interruption, repeated claims, import or restore;
  - persistent unopened inventory and fixed, non-rerollable Norns' Choice;
  - MUNINN guidance;
  - per-item acquisition histories.
- First slice, after Milestone 1B is accepted: the existing 16 identities, earned packs, free cosmetics,
  a generic Rune Magic inventory, opening ceremonies, Norns' Choice and reliable claiming. No new
  functional card types.
- Provisional triggers: tutorial → Starter Discovery Pack; 3 meaningful battles (defeats count) →
  Warrior's Chest; 5 tactical accomplishments → Runecaster's Satchel; campaign chapter → Saga Chronicle;
  exploration → Wanderer's Satchel; divine trials → Divine Offering; exceptional accomplishments →
  Norns' Choice. Concessions, farming and invalid battles earn nothing.
- **RÚN (proposed)** keeps three resources apart:
  - Rune Power: combat resource.
  - Rune Magic: persistent development resource.
  - Materials: crafting and construction.
- Rune Magic initiates development and never replaces XP or accomplishments. It is not added to
  current development until its economy is approved. Future categories: Awakening, Mastery, Kinship,
  Unity, Wisdom, Valor, Renewal, Devotion, Destiny, Preservation.
- **Norns' Choice**: Urðr offers the familiar and legacy; Verðandi offers what supports current
  decks and plans; Skuld offers the new and unexplored. Each has a meaningful fallback when exhausted.
- Divine affiliation stays permanent. Specialization data must stay compatible with a future *earned*
  retraining option (not designed yet).

## 10. Design assumptions & unresolved decisions
- Formation bonuses are passive (attack / keyword) in M1; unique Trinity *abilities* are a later step.
- The MÍMIR opponent uses undeveloped base cards (no formations) — fairness first; scaling TBD.
- First player is chosen by the seeded RNG. The second player receives +1 opening card and, from
  M1C (provisional), +1 Rune Power on their first turn only.
- M1C development safeguards:
  - Ordinary attacking warriors keep at least 1 attack after development; a breaching option is
    incompatible and disclosed, never clamped.
  - No option may grant a keyword the card already has.
  - Copies developed earlier keep their records and computed stats.
  - Full compatibility table: `reports/m1c-compatibility.md`.
- Specialization is not intended to be permanently irreversible. Earned retraining (RÚN, accomplishments,
  resources) is a future design. Today a chosen specialization is locked by the client and the server
  oath ledger. A future retraining action would be a new, server-validated ledger transition that appends
  history, so SAGA keeps every accomplishment and the old specialization. No schema change is needed.
- Divine mechanics should later express distinct tactical identities rather than only stat modifiers
  (not in M1C). GUÐBAND stays permanent per copy, and the full outcome is shown before the oath.
- Specialization is permanent once chosen (assumption; respec rules undecided).
- Client-side combat results are trusted ONLY for local PvE progression.
