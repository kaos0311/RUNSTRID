// PROVISIONAL prototype settings. Edit here — nothing else hardcodes these values.
export const RULES = {
  startingHearth: 25,
  maxHearth: 25,
  deckSize: 30,
  battlefieldSize: 5,
  maxHandSize: 8,
  startingHand: 4,
  secondPlayerBonusCards: 1,
  runeCap: 10,
  /** Total turns (both sides) before the battle is declared a draw. */
  maxTurns: 60,
  maxCopiesPerBaseInDeck: 3,
  // ---- M1B EXPERIMENTAL levers. Defaults are OFF and reproduce the Milestone 1A baseline exactly.
  // HUGINN experiments switch them on in-process; none is adopted without founder approval.
  /** First player does not draw on the opening turn. */
  firstPlayerSkipsFirstDraw: false as boolean,
  /** M1C PROVISIONAL DEFAULT: one-time +1 Rune Power on the second player's first turn (M1A value: 0). */
  secondPlayerFirstTurnRune: 1 as number,
  /** EXPERIMENTAL Fimbulwinter (anti-stall, default OFF). From this total turn (each side's turn counts as one;
   *  a round is two turns), the active side's Hearth takes escalating damage at the start of its turn:
   *  1,1,2,2,3,3,… so both sides receive an identical sequence. */
  suddenDeathFromTurn: 0 as number,
  /** Fimbulwinter advance warning: logged this many turns before activation (provisional: 10 → turn 30). */
  suddenDeathWarningTurns: 10 as number,
} as const;

export const SAVE_VERSION = 1;

export const DEVELOPMENT_RULES = {
  /** XP needed to reach level index+1 (level 1 = 0 XP). */
  levelThresholds: [0, 25, 60, 110, 180],
  maxLevel: 5,
  xp: { played: 10, perKill: 5, survived: 5, win: 10 },
  specializationLevel: 2,
  affiliationLevel: 3,
  sagaTitleLevel: 4,
  /** M1C: minimum attack after development for ordinary attacking warriors (cards with base attack ≥ 1
   *  that are not flagged nonAttacking). An option that would breach it is incompatible, never clamped. */
  minDevelopedAttack: 1 as number,
  /** M1C: an option may not grant a keyword the card already has (no penalty without benefit). */
  blockRedundantKeywords: true as boolean,
} as const;

export const FORMATION_RULES = {
  duality: { minLevel: 2 },
  trinity: { minLevel: 3, requireSpecialization: true, requireAffiliation: true, requireSharedPantheon: true },
} as const;
