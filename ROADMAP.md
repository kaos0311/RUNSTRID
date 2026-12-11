# Roadmap (proposed; each step requires authorization)

## M1A — Verification & stabilization (done, see MILESTONE_1A_AAR.md)

## M1B — HUGINN combat balance & competitive integrity (investigation done, see MILESTONE_1B_AAR.md; awaiting decisions R1–R9, then a confirmation run)
Investigate:
- first-player advantage;
- attack vs health valuation;
- specialization and divine affiliation imbalance;
- Trinity dominance;
- named heroes vs standard warriors;
- Guard stalemates.
Uses controlled, reproducible experiments with the baseline preserved (tag `milestone-1a-baseline`).
No experimental change is adopted without founder approval. Ends with MILESTONE_1B_AAR.md.

## M1C — Balance implementation & certification (done, see MILESTONE_1C_AAR.md)
Partially certified. Next: founder decisions R-A to R-F → confirmation run → first human playtest round.

## M2 — Depth of play (gated: founder decisions on BF1 first-player compensation and BF2 sidegrade re-pricing, then HUGINN re-run)
- Bespoke Trinity/Duality abilities (replacing, never stacking) with cooldowns.
- Interactive MUNINN tutorial battle; on-board hints for beginners (toggleable).
- MÍMIR: richer adaptation (deployment patterns), developed AI warbands for advanced difficulty.
- HUGINN: batch reports per card, saved balance snapshots in BALANCE_REGISTER.

## FUND — Discovery & rewards (architecture and first slice approved; starts only after M1B is accepted)
Design: `FUND_DESIGN.md` §0. Order:
1. Done: founder review 1 (architecture, first slice, provisional triggers, RÚN and Norns' Choice rules).
2. Server grant/generation/claim pipeline plus claim ledger (with idempotency and restoration tests).
3. Pack inventory and opening experience (seals, reveals, skip, quick, bulk, Norns' Choice, MUNINN hints).
4. New content classes (creatures, blessings, sacrifices, relics, structures), each after its own rules
   approval and HUGINN balance runs.

## RÚN — Rune Magic development system (proposed; economy review required before any development gating)

## HOF — Persistent homestead (architectural planning only; not in the next milestone)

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
