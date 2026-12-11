# Test Results — actual runs

## Milestone 1C (2026-12-11 UTC): latest
- **Vitest 79/79** (7 files). New file `m1c.test.ts` (16 tests) covers:
  - authorized values and rollback exactness;
  - opening Rune Power;
  - attack floor, its no-free-benefit rule and the nonAttacking exemption;
  - Týr against every base card;
  - duplicate keywords across every combination;
  - all reachable specialization + god pairs;
  - earlier-rule copies;
  - Law of Three;
  - Fimbulwinter warning, simultaneity, draw and determinism;
  - action-log replay.

  `levers.test.ts` was updated for the M1C defaults and round-based frost. Two old tests changed
  wording or intent for approved rule changes (see AAR §9).
- **Backend pytest 9/9** (+ M1C save compatibility). Typecheck clean · build success · lint 0 errors / 4 warnings.
- HUGINN 1C: 497,600/497,600 battles, 0 invalid states, 0 exceptions, 0 loop hits, 35,625 CPU-s.
- Browser (public URL): saga, battle (second player 2/1 Rune Power), save import, development previews,
  disabled Týr with its reason, oath summary, earlier-rules notice. No errors.
- **Human playtests: not conducted** (protocol in PLAYTEST_PROTOCOL.md).

## Milestone 1B (2026-12-11 UTC)
- Vitest **64/64**: the 60 below plus `levers.test.ts` (4: experiment levers off by default; skip-draw,
  second-player rune and Fimbulwinter behave as specified).
- Backend pytest 8/8 · typecheck clean · build success · lint 0 errors / 4 warnings.
- Baseline preservation: the 15 Milestone 1A verification batches re-run after the lever code was added
  are bit-identical to the stored 1A results.
- HUGINN 1B: 363,000/363,000 battles, 0 invalid states, 0 exceptions, 0 loop hits, 493 turn-limit
  draws, 25,332 CPU-s (see MILESTONE_1B_AAR.md).
- Browser (public URL): new saga → battle → 6 turns, no errors besides the designed 404 "no saga yet".

Previous run: Milestone 1A, 2026-12-11 (UTC). Previous Milestone 1 results are preserved in git tag
`milestone-1-baseline`.

## Frontend engine — Vitest (`cd frontend && yarn test`)
**5 files, 60 tests, 60 passed, 0 failed.**
- combat.test.ts (20) — setup settings, deck size, determinism, rune, battlefield cap, turn order,
  Swift/summoning sickness, Guard, damage & kill credit, Ranged, Hearth victory, hand burn at 8,
  fatigue, Draugr, turn-limit draw, ability cost/once-per-turn/cooldown, Rally, concession regression.
- rules.test.ts (18) — starter identity, no rarity field, JSON round-trip, XP→level, duplicate
  independence, specialization/oath permanence, saga title, cosmetics stat-neutral, net-stat sidegrade
  check (**proxy only — simulation shows it does not guarantee value neutrality, see BALANCE_REGISTER**),
  Duality/Trinity eligibility, Trinity replacement, deck report, deck validation, local rarity.
- mimir.test.ts (6) — fair view, hidden-info invariance, novice abilities, adaptation, AI-vs-AI termination.
- integrity.test.ts (14, new in 1A) — formation removal, cooldown not reset by re-forming, 4th/5th units
  cannot amplify, abilities inside formations, per-copy eligibility, max two disjoint formations,
  one instance per formation, concession awards nothing, deploy-and-concede loops, undeployed copies,
  threshold-exact single awards, rarity signature exclusions, population counts, server constants sync.
- harness.test.ts (2, new) — invariant checker detects corruption; batches reproducible.

Original Milestone 1 failures (2, test-setup errors) — documented in MILESTONE_1A_AAR.md §1.

## Mutation checks (1A)
Overlapping formations → 2 ÆTT tests fail · Guard ignored → Guard test fails · concession rewarded →
3 concession tests fail. All restored; full suite 60/60 afterwards.

## Backend — pytest (`cd backend && pytest`)
**8 passed, 0 failed.** Rules (permanence, removal, duplicates, integrity) · API lifecycle · import /
backup / restore · **new:** plausibility rejections (8 cases + 1 valid) · oath survives import, restore
and reset · profile slot isolation.

## Static checks
`yarn typecheck` passed · `yarn lint` 0 errors / 4 warnings · `yarn build` passed (chunk > 500 kB warning).

## HUGINN
100,000 / 100,000 battles, 0 invalid states, 0 exceptions, 0 loops — `reports/huginn/SUMMARY.md`.

## Browser (public preview URL)
1. New saga → new 30-card deck built & saved → full battle **won** vs Novice (per-copy XP, level-ups,
   accomplishments) → reload: battles=1 wins=1, same profile key → conceded battle: no development awarded.
2. Natural **loss** vs Jarl → import crafted developed save → impossible import rejected (422, reason
   shown) → non-JSON rejected → Týr oath sworn via UI, options removed → Iron Bloodline "Eligible",
   United by Oath "replaced by The Iron Bloodline" → backup "before import" restored → mobile 390 px
   menu and battle (no page overflow) → second browser context gets a different key and a fresh saga.
3. Precise re-check of invalid-import messaging (HTTP 422 body + toasts).
No unexpected HTTP ≥ 400 or console errors in any run.
