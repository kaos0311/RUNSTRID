# FUND — Card Discovery, Pack Opening & Reward Acquisition (approved design requirement)

Status: **approved as a permanent design requirement; NOT implemented.** Specific reward quantities,
probabilities, resource costs and implementation milestones are **proposals awaiting founder review**.
Prerequisite satisfied: Milestone 1A verification complete (see MILESTONE_1A_AAR.md).
Combat mechanics are not modified by this document. No production monetization is introduced.

## 0. Founder review decisions (FUND review 1): these override the proposals below
**Approved architecture**
- Pack contents are decided and permanently recorded when the pack is earned.
- Opening animations cannot influence reward outcomes.
- Permanent pack acquisition and claim records; transactional claiming.
- No duplicate rewards through refreshing, interruption, repeated claiming, import or backup restoration.
- Persistent unopened pack inventory.
- Fixed Norns' Choice options that cannot be rerolled.
- Individual reveals, interactive rune seals, themed presentations, quick reveal and bulk opening.
- MUNINN guidance identifying potential development opportunities and compatible formations.
- Independent acquisition histories for every applicable item.

**Approved first implementation slice**: starts only after Milestone 1B is completed and accepted.
- The existing 16 base identities, as independently identifiable duplicate copies.
- Earned gameplay packs, free entry-level modular cosmetics and a generic persistent Rune Magic inventory.
- Interactive opening ceremonies, Norns' Choice, acquisition history, and reliable claim and persistence.
- No new functional card types until their gameplay rules are separately approved.

**Provisional acquisition examples** (experimental starting values, not final frequencies)
| Trigger | Pack |
|---|---|
| First tutorial completion | Starter Discovery Pack |
| Three meaningful completed battles (legitimate defeats count) | Warrior's Chest |
| Five meaningful tactical accomplishments | Runecaster's Satchel |
| Campaign chapter completion | Saga Chronicle |
| Exploration milestones | Wanderer's Satchel |
| Divine trials | Divine Offering |
| Exceptional accomplishments | Norns' Choice |

- Concessions, automated farming and invalid battles generate no progression rewards.
- No daily login requirements, energy limits, paid acceleration or compulsory play schedules.
- Targeted gameplay acquisition paths are provided alongside randomized earned packs.

**RÚN, the proposed Rune Magic development system** (not implemented)
- Three resources stay independent:
  - **Rune Power** is the temporary combat resource.
  - **Rune Magic** is the persistent development resource.
  - **Material resources** are for crafting and construction.
- Rune Magic will eventually *initiate* eligible development and ritual processes. Experience, verified
  accomplishments and player decisions remain necessary; Rune Magic never replaces accomplishment requirements.
- Proposed categories: Awakening, Mastery, Kinship, Unity, Wisdom, Valor, Renewal, Devotion, Destiny, Preservation.
- No Rune Magic requirement is added to the existing development process until the development economy
  is separately reviewed and approved. In the first FUND slice, Rune Magic is a generic inventory only.
- Rune Magic and all functional resources stay obtainable through free gameplay.

**Norns' Choice: three fixed options per offer**
| Norn | Offers |
|---|---|
| Urðr (what was) | familiar warriors, duplicates and existing legacy development opportunities |
| Verðandi (what is) | complementary cards and resources supporting existing decks or development plans |
| Skuld (what shall be) | new characters and unexplored development opportunities |

- When a category has no eligible discoveries left, it offers a meaningful fallback, for example
  Rune Magic or a complementary copy chosen by the Verðandi rule. It never shows an empty or duplicate option.
- Options are fixed when the offer is earned; no rerolling or manipulation.

**HOF**: architectural planning only (see §11). It is not implemented in the next milestone.

**Commercial**
- All functional rewards are free through play.
- Paid collections and optional subscriptions provide only explicitly disclosed cosmetics.
- Never sold: randomized loot boxes, Rune Magic, resources, functional cards, acquisition advantages
  or progression acceleration.
- All compatible purchased and earned cosmetics mix and match.

## 1. Approved requirements (recorded verbatim in intent)
- FUND is the permanent system for card discovery, pack opening and reward acquisition.
- Earned gameplay packs may contain: named heroes; standard warriors and hero-support units;
  mythological creatures; Rune Magic (required for development and upgrade initiation); blessings;
  sacrifices; resources; structures; historical and mythological homesteads; relics and equipment;
  saga fragments and exploration rewards; entry-level free modular customization items; other approved
  gameplay discoveries.
- Every acquired item keeps an independent identity, development record and acquisition history.
- Opening experience: distinct pack containers and environments; interactive rune seals; individual card
  and item reveals; themed audio and visual effects; new-character introduction sequences; potential
  Duality/Trinity discovery notifications; MUNINN development recommendations; the Norns' Choice targeted
  acquisition mechanic; quick reveal, animation skipping and bulk opening; persistent unopened pack
  inventory; reliable claiming without duplication exploits.
- Commercial: all functional rewards earnable through gameplay. Paid collections may contain only
  explicitly disclosed cosmetic items. No paid randomized loot boxes, no purchased gameplay resources, no
  paid progression advantages.
- No predetermined rarity. Opening effects reflect discovery type, personal accomplishments and
  development opportunities.
- Technical: reward generation, reward claiming, inventory persistence, acquisition history and visual
  presentation are separate. Animations never influence outcomes. Duplication via refresh, repeated
  claiming, interrupted openings or save restoration is prevented within prototype limits. Compatible
  with ARFR, GUÐBAND, SAGA, ÆTT, MUNINN and the Infinite Forge.

## 2. Proposed architecture (separation of concerns)
| Layer | Responsibility | Proposed location |
|---|---|---|
| Grant | Decides that a pack is earned from a validated gameplay event; creates a sealed pack instance with a server-generated seed | backend `fund/grants` |
| Generation | Pure, seeded function: (pack definition, seed, collection snapshot) → reward manifest. Runs at grant time, so the manifest is fixed before any opening | shared rules data + backend |
| Inventory | Persistent pack instances: `sealed → revealed → claimed` | backend collection `pack_instances` |
| Claiming | Idempotent claim by `pack_instance_id` (+ Norns' Choice index); writes new copies/items into the save in one validated write | backend `POST /api/fund/packs/{id}/claim` |
| Acquisition history | Each item records `{source: "fund", pack_instance_id, pack_type, claimed_at}` and a SAGA history entry ("Discovered in …") | inside `CardCopy` / item record |
| Presentation | Containers, seals, reveals, audio, skip/quick/bulk | frontend only; reads the manifest, never writes outcomes |

**Animation independence:** the manifest exists before the seal is touched; the UI only reveals it.
Skipping, refreshing or closing the tab cannot change contents.

## 3. Proposed duplication safeguards (prototype limits)
- Manifest generated and stored at grant time → refresh/reopen cannot reroll.
- Claim is idempotent: a second claim of the same instance returns the stored result, creates nothing.
- Insert-only `claim_ledger {slot, pack_instance_id, granted_item_ids}` (same pattern as `oath_ledger`):
  restoring a backup or importing an older save cannot make a claimed pack claimable again. On restore,
  ledger-granted items missing from the save are re-attached, so restoration neither duplicates nor loses rewards.
- Interrupted opening: state stays `revealed`; claiming later yields the same manifest.
- Grants are created only by server-side event handlers, never by a client "give me a pack" call.
- **Limit (honest):** battles are still client-reported, so pack *earning* inherits the local-security
  limits documented in ARCHITECTURE.md. Server-authoritative battles are required before FUND rewards
  can matter competitively.

## 4. Discovery presentation without rarity
Reveal intensity is chosen by discovery type, never by a rarity tier:
- First copy of an identity in *your* collection → new-character introduction sequence.
- A copy that completes a potential Duality/Trinity member set → ÆTT discovery notification
  ("Potential Duality: United by Oath — requires both copies at level 2").
- Item that unlocks a development opportunity (e.g. Rune Magic enabling an upgrade) → MUNINN recommendation.
- Additional copies → quick reveal with their unique serial and empty saga ("unproven").
Local rarity (SAGA) is unaffected: new copies start undeveloped.

## 5. Norns' Choice (original proposal, superseded by the Urðr/Verðandi/Skuld rule in §0)
The final slot of a pack shows three options generated with the pack seed (stored in the manifest);
the player chooses one at claim time. The choice is recorded in the acquisition history. Options cannot
be rerolled. Optional extension for review: spend saga fragments to set one option to a chosen identity
(targeted acquisition that reduces reliance on chance).

## 6. Proposed reward pools (for review — no quantities approved)
| Pool | Content classes | Prototype availability |
|---|---|---|
| Warband | named heroes, standard warriors, hero-support units | existing 16 identities can be used immediately |
| Rune | Rune Magic, resources | requires an approved ARFR change (Rune Magic gating) |
| Myth | mythological creatures, blessings, sacrifices | new card types → combat-engine design approval required |
| Hall | structures, homesteads, relics, equipment | depends on HOF scope and equipment rules |
| Saga | saga fragments, exploration rewards | needs exploration/saga design |
| Forge | entry-level free customization items | fits the existing Infinite Forge model |

Proposed first implementable slice (when authorized): packs containing only Warband copies of existing
identities, Forge items and a Rune Magic counter that has no effect until ARFR gating is approved.

## 7. Proposed acquisition frequencies (placeholders for review)
- Earn by meaningful play, not attendance: e.g. one pack per 3 completed non-conceded battles that reach
  a minimum turn count; one pack for the first victory against each MÍMIR difficulty; packs for selected
  per-copy accomplishments and saga milestones.
- No daily login rewards, timers or energy (Charter: no mandatory daily participation, no energy limits).
- Proposed pack shape: 5 slots: 3 Warband, 1 Rune/Forge, 1 Norns' Choice (Warband).
- Collection-aware weighting (proposal): identities you own fewer of are slightly more likely. This is
  a personal-collection rule, not a rarity tier.
- Published odds: proposed to show the exact generation rules in-game once approved.

## 8. Resource requirements (proposal)
- Rune Magic is required to begin a development step (e.g. level-up or specialization). Amounts are
  undecided. Every amount must be earnable at a reasonable pace; HUGINN-style economy simulations are
  needed before approval.
- Resources and structures feed HOF only if HOF is approved.

## 9. Balance risks
1. Power creep from new classes (creatures, blessings, relics) on an engine already skewed (BF1, BF2).
2. Rune Magic gating could add grind and slow beginners.
3. Client-reported battles allow pack farming (see §3).
4. Sacrifice mechanics could enable degenerate loops; they need the ÆTT/ability chain safeguards.
5. Equipment and relics could act as permanent stat upgrades, conflicting with the sidegrade principle.
6. Duplicate inflation: the 3-per-deck limit makes surplus copies only useful for other builds.
7. Discovery effects must not imply value hierarchies (rarity by presentation).

## 10. Testing requirements (before FUND ships)
- Determinism: same seed and definition → identical manifest.
- Distribution: large-scale manifest generation (≥ 1,000,000) verifying approved frequencies and weighting.
- Idempotency: double claim, concurrent claim, refresh during reveal, claim after interruption.
- Restoration: backup restore and older-save import after a claim → no duplicates, no losses.
- Animation independence: skip, quick and bulk paths produce identical saves.
- Identity: every granted copy has a unique id and serial, an acquisition record and a SAGA entry.
- Commercial: no endpoint or code path grants functional items except gameplay-event grants; paid
  (future) collections are validated as cosmetic-only.
- Compatibility: new copies flow through ARFR, GUÐBAND ledger, SAGA rarity, ÆTT reports and the Forge.
- UX: desktop and mobile reveal flows; reduced-motion and audio-off options.

## 11. HOF — persistent homestead (architectural planning approved; NOT to be implemented next milestone)
Intended scope: a persistent, customizable player homestead supporting warrior management, crafting,
exploration, resources, divine rituals and personal saga history. Fixed constraints: no paid functional
advantages, no artificial waiting gates, and no mandatory homestead participation for competitive viability.
A persistent player homestead (e.g. a longhouse and settlement) built from FUND structures, resources and
historical/mythological homesteads. It would display relics and the player's saga and could later
connect to ÞING clans. Constraints carried forward: no competitive combat advantage; anything functional
is earnable; cosmetics are mix-and-match. Scope, data model and milestone require separate approval.
