# RÚNSTRÍÐ — App Spec (living)

Norse strategic card game prototype (Milestone 1). Full docs at repo root: GAME_DESIGN.md,
ARCHITECTURE.md, IMPLEMENTATION_STATUS.md, CARD_CATALOGUE.md, TEST_RESULTS.md.

## Auth
None. One profile per browser: random key in localStorage `runstrid.profileKey`, sent as `?slot=` on all
/api/save calls (Chronicle shows/switches it). Fresh browser context = fresh saga. No credentials.

## Data model
`GameSave` (backend/models/save.py ↔ frontend/src/game/types.ts): save_version=1, revision, profile,
cards[CardCopy{id, base_id, serial, development, record, accomplishments, history, cosmetic}],
decks[{id, name, card_ids ≤30}], mimir memory. Backups in `save_backups` (latest 10).

## Seed facts
No DB seed. "Begin your saga" on `/` creates 40 copies (serials 1–40: Ragnar 1–3, Lagertha 4–6,
Björn 7–9, Ívarr 10–12, Ubba 13–15, Hvítserkr 16–18, Sigurðr 19–21, Shieldmaiden 22–24,
Berserker 25–26, Spearman 27–28, Archer 29–30, Runecaster 31–32, Seer 33–34, Hearthguard 35–36,
Jötunn 37–38, Draugr 39–40) and deck "Starter Warband" = serials 1–30. All copies start L1.

## Key flows
Hall → Begin saga → Battle (pick deck + difficulty) → play/attack/end turn → result dialog commits
XP via PUT /api/save → Collection detail (specialization L2, oath L3 with confirm, cosmetics) →
Deck Builder (30 cards, ÆTT report) → Chronicle (export/import/backups/reset) → Codex (HUGINN sim).

## API
GET/PUT/DELETE /api/save · POST /api/save/import · GET /api/save/backups ·
POST /api/save/backups/{id}/restore. All accept `?slot=` (default local). PUT: 409 stale revision,
422 permanence/integrity violations.

## Integrity rules (1A)
Conceded battles award no development. `oath_ledger` makes oaths/specializations permanent across PUT,
import, restore and reset. Server plausibility checks reject impossible progression (422).
Fixtures: tests/fixtures/m1a-developed-save.json (serials 1,4,7 at L3 Vanguard; 1 & 4 sworn Týr),
m1a-impossible-save.json (rejected), m1a-not-json.json.

## Tests
`cd frontend && yarn test` (Vitest, 64) · `cd backend && pytest` (8, isolated slots) · HUGINN: `npx vite-node scripts/huginn-suite.ts -- 1`; M1B experiments `scripts/huginn-1b.ts` (RULES levers default off).
