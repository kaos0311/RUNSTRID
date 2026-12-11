# RÚNSTRÍÐ — Architecture

```
frontend/src/
  game/                     ← pure TypeScript engine. No React, no I/O, no DOM.
    data/config.ts          RULES, DEVELOPMENT_RULES, FORMATION_RULES, SAVE_VERSION (provisional)
    data/cards.ts           16 card definitions + STARTER_COLLECTION (editable)
    data/development.ts     specializations, gods, accomplishments, cosmetic parts (editable)
    data/formations.ts      Duality/Trinity definitions (editable)
    types.ts                engine types + persistent save shapes (mirror backend/models/save.py)
    rng.ts                  seeded mulberry32 PRNG (state lives in battle state)
    combat.ts               battle state machine: createBattle / applyAction (immutable)
    mimir.ts                MÍMIR AI — consumes observe() view only
    huginn.ts               HUGINN quick AI-vs-AI simulator (Codex button)
    harness.ts              HUGINN headless batch harness: invariants, chaos agent, metrics
  scripts/huginn-suite.ts   100k-battle suite → reports/huginn/*.json; huginn-report.ts → SUMMARY.md
    aett.ts                 ÆTT eligibility + formation resolution + deck report
    arfr.ts                 ARFR development, GUÐBAND oath, cosmetics, battle outcome → save
    saga.ts                 SAGA configuration signatures + LOCAL rarity
    collection.ts           card copy identity + starter save
    deck.ts                 deck validation, copy → battle card, opponent deck
    __tests__/              Vitest suites (combat, rules, mimir/huginn)
  components/game/          rendering only (GameCard, CardDetailSheet, AppShell)
  pages/                    MainMenu, Battle, Collection, DeckBuilder, Chronicle, Codex
  lib/save.ts               TanStack Query hooks over /api/save
backend/
  models/save.py            Pydantic GameSave (versioned)
  lib/save_rules.py         integrity + permanence (transition) validation
  routers/save.py           /api/save, /api/save/import, /api/save/backups[/id/restore]
  tests/test_save.py        pytest persistence tests (isolated slots)
```

**Balance profiles (M1C)**: `frontend/src/game/data/balance.ts` holds the `m1c` default, the `m1a`
rollback and experimental patches, applied in-process via `applyBalancePatch` (with undo). HUGINN 1C
(`scripts/huginn-1c.ts`) runs suites × profiles × primary/holdout seed sets.

**HUGINN experiments (M1B)**: `frontend/scripts/huginn-1b.ts` patches data and `RULES` in-process,
one process per experiment variant and batch, so source data stays untouched. The `RULES`
experiment levers default to off.

## Separation of concerns
- **Combat statistics** (per-copy `record`), **development** (`development`) and **cosmetics**
  (`cosmetic`) are separate sub-objects of each `CardCopy`. Combat stats derive from base data +
  specialization + affiliation only; cosmetics never enter `developedProfile()`.
- The engine is deterministic: same seed + same actions → identical state (tested). `applyAction`
  validates every action and throws `RuleError` on illegal moves; the UI simply surfaces the message.
- MÍMIR receives a `BattleView` from `observe()` containing its own hand and only public information
  about the opponent (board, Hearth, hand **count**, deck **count**).

## Persistence
- One profile per browser (no login): the frontend generates a random profile key in localStorage
  (`runstrid.profileKey`) and sends it as `?slot=` on every save call, so public-preview visitors never
  share progress. Stored server-side in MongoDB as one versioned document (`saves`, keyed by `slot`). Every write increments `revision`
  (optimistic concurrency → 409 on stale writes) and snapshots the previous save into `save_backups`
  (latest 10 kept). Import/restore/reset also back up first.
- `oath_ledger` (insert-only, never cleared — not even by reset) records each copy's sworn affiliation and
  specialization; PUT, import and restore are all rejected if they would change them.
- `plausibility_errors()` rejects impossible progression (level ≠ XP, oath < L3, unearned accomplishments,
  wins > battles, unknown ids). Constants live in `backend/lib/game_constants.py`, drift-checked by Vitest.
- **Security limit:** this is tamper-resistance for honest local play, not anti-cheat. Combat is
  client-reported; plausible fabricated saves are accepted; the profile key is a bearer identifier.
- The server refuses saves that delete a copy, change a copy's identity, change a sworn affiliation or
  specialization, remove a title/accomplishment, truncate history, or decrease XP/records.

## Future PostgreSQL / Supabase compatibility
- All ids are string UUIDs; documents are flat and map 1:1 onto tables:
  `profiles(slot, name, …)`, `card_copies(id, profile, base_id, serial, created_at)`,
  `card_development(copy_id, xp, level, specialization, affiliation, saga_title)`,
  `card_records(copy_id, …counters)`, `card_accomplishments(copy_id, id, earned_at)`,
  `card_history(copy_id, at, kind, text)`, `card_cosmetics(copy_id, frame, backdrop)`,
  `decks(id, profile, name)`, `deck_cards(deck_id, copy_id)`.
- The HTTP contract (`GameSave` JSON) is storage-agnostic; swapping Mongo for Postgres affects only
  `routers/save.py` and `lib/db.py`.

## Server-authoritative future
For competitive play, rankings, official progression or **global** rarity, battles must be replayed or
executed on the server (the engine is pure and deterministic for that reason: seed + action log is
sufficient). Client-reported results are accepted today ONLY for local PvE progression.
