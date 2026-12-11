# Test Results — actual runs

Run on 2026-12-11 (UTC) in the development pod.

## Frontend engine — Vitest (`cd frontend && yarn test`)
**3 files, 44 tests, 44 passed, 0 failed.**

combat.test.ts (20): prototype settings (25 Hearth, hands, rune 1) · rejects non-30 decks ·
deterministic per seed · spends Rune Power without mutating input · rejects unaffordable cards ·
five-unit battlefield · out-of-turn rejection · summoning sickness / Swift · Guard targeting ·
damage exchange, death, kill credit · Ranged no retaliation · Hearth 0 ends battle · hand-limit burn
at 8 · escalating fatigue · Draugr revives once · turn-limit draw · ability cost, once-per-turn and
cooldown · Rally buffs others only · helper sanity · concede grants no survival credit.

rules.test.ts (18): 40 unique copies / 16 identities / exact counts · unproven start, no rarity field ·
JSON round-trip · XP→level · duplicate independence · specialization L2 + permanent · saga title at L4 ·
cosmetics earned & stat-neutral · all mods are sidegrades · GUÐBAND L3 + once only · undeveloped →
Individual · Duality L2 · Trinity L3 + spec + oath + shared pantheon · Trinity replaces Duality, no
overlap, ≤3 members · single formation bonus in combat · deck report reasons · deck validation ·
local rarity from real configurations.

mimir.test.ts (6): view excludes opponent hand/deck · decisions invariant to hidden info · novice
never uses abilities · adaptation from public attacks only · HUGINN AI-vs-AI (15 games × 3 difficulties)
always terminates within turn limit · full 30-card player battle playable to the end.

Two tests failed on first authoring; both were test-setup errors (a Shieldmaiden correctly died;
a test spent 11 rune with 10 available). The tests were corrected; the engine was not changed.

## Backend persistence — pytest (`cd backend && pytest`)
**5 passed, 0 failed.** affiliation change & card removal rejected · duplicate copies independent ·
integrity rejects bad deck refs / duplicate ids · API lifecycle (404 → create → 409 stale → develop →
422 on affiliation change) · import validation, backup, restore, 404 on unknown backup.

## Typecheck
`yarn typecheck` (tsc -b) — passed, 0 errors.

## Browser pass (public preview URL)
Begin saga → 40 copies shown → battle vs Novice for several turns → concede → result dialog with real
per-copy XP/accomplishments → collection card detail (history, LOCAL rarity) → deck builder 30/30 with
formation report. Only console error: expected 404 from `GET /api/save` before a saga exists.
