# Roadmap (proposed; each step requires authorization)

## M1A — Verification & stabilization (done, see MILESTONE_1A_AAR.md)

## M2 — Depth of play (gated: founder decisions on BF1 first-player compensation and BF2 sidegrade re-pricing, then HUGINN re-run)
- Bespoke Trinity/Duality abilities (replacing, never stacking) with cooldowns.
- Interactive MUNINN tutorial battle; on-board hints for beginners (toggleable).
- MÍMIR: richer adaptation (deployment patterns), developed AI warbands for advanced difficulty.
- HUGINN: batch reports per card, saved balance snapshots in BALANCE_REGISTER.

## FUND — Discovery & rewards (approved requirement; slice and milestone need approval)
Design: `FUND_DESIGN.md`. Proposed order after review:
1. Founder review of reward pools, frequencies, Rune Magic costs and the first slice.
2. Server grant/generation/claim pipeline plus claim ledger (with idempotency and restoration tests).
3. Pack inventory and opening experience (seals, reveals, skip, quick, bulk, Norns' Choice, MUNINN hints).
4. New content classes (creatures, blessings, sacrifices, relics, structures), each after its own rules
   approval and HUGINN balance runs.

## HOF — Persistent homestead (proposed; record only, no scope approved)

## M3 — Ownership & recognition
- HEIÐR profile titles and achievement showcase.
- More Infinite Forge parts (identifiers, card-back, effects), still earned/free.
- Multiple local profiles (slots already supported by the API).

## M4 — Server authority & accounts (prerequisite for anything competitive)
- Accounts, PostgreSQL/Supabase migration (schema sketched in ARCHITECTURE.md).
- Server-side battle execution/replay from seed + action log.

## Later
- TÝR fair matchmaking, ÞING clans and clan PvE (leadership bonuses PvE-only), global rarity from
  verified data, cosmetic-only monetization honoring the Founding Charter.
