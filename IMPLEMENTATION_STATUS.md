# Implementation Status — Milestone 1

Legend: ✅ completed & automatically tested · 🟢 completed, verified manually in browser · ⏳ pending

| # | Item | Status | Verification |
|---|---|---|---|
| 1 | Main menu, original Nordic styling, AI-generated original art | 🟢 | Browser pass |
| 2 | Modular deterministic turn-based combat engine | ✅ | `combat.test.ts` (19) |
| 3 | Player vs computer (MÍMIR, 3 difficulties) | ✅ 🟢 | `mimir.test.ts` + browser battle |
| 4 | Rune Power (1→10) and Hearth (25) | ✅ | setup + rune tests |
| 5 | Persistent individual card identities (40 starter copies, UUID + serial) | ✅ | `rules.test.ts`, `test_save.py` |
| 6 | Collection viewer with per-copy detail, history, local rarity | 🟢 | Browser pass |
| 7 | Deck builder (30 cards, max 3 per base, autofill, save/delete) | ✅ 🟢 | deck validation test + browser |
| 8 | Card development (XP, levels, specialization, saga titles) & accomplishments | ✅ | `rules.test.ts` |
| 9 | Individual / Duality / Trinity eligibility validation (deck + battlefield) | ✅ | `rules.test.ts` (ÆTT) |
| 10 | Automated combat & rules tests | ✅ | 44 Vitest + 5 pytest |
| — | GUÐBAND permanent affiliation (engine + server enforced) | ✅ | rules + API tests |
| — | Trinity replaces Duality; no overlapping formations | ✅ | rules tests |
| — | Cooldowns, once-per-turn abilities | ✅ | combat test |
| — | Save / reload / export / import / backups / restore / reset | ✅ 🟢 | `test_save.py` + browser |
| — | Versioned saves with server validation | ✅ | `test_save.py` |
| — | LOCAL rarity statistics (labeled local) | ✅ | rules test |
| — | Infinite Forge: earned frames × backdrops (no store) | ✅ | rules test |
| — | HUGINN AI-vs-AI simulator (Codex button runs real battles) | ✅ | `mimir.test.ts` |
| — | MUNINN: static first-steps guide | 🟢 | — |

## Known limitations (honest)
- Formation bonuses are passive (attack / keyword); bespoke Trinity *abilities* not yet designed.
- MÍMIR adaptation is a single public metric (your Hearth-vs-unit attack ratio) used by Jarl only.
- The opponent deck is fixed undeveloped base cards; no AI formations.
- No interactive tutorial; MUNINN is a text guide.
- Purchased cosmetics, store and subscriptions do not exist (none implied in the UI).
- Client combat results are trusted for local PvE progression only.
- Card balance is provisional — see `BALANCE_REGISTER.md`.

## Pending (not started, intentionally)
TÝR matchmaking, ÞING clans & clan PvE, multiplayer (any kind), global rarity, server-authoritative
battle replay, card catalogue expansion, accounts.
