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
  /** One-time extra Rune Power on the second player's first turn (0 = off). */
  secondPlayerFirstTurnRune: 0 as number,
  /** Anti-stall: from this total turn, the active side's Hearth takes escalating damage at turn start (0 = off). */
  suddenDeathFromTurn: 0 as number,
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
} as const;

export const FORMATION_RULES = {
  duality: { minLevel: 2 },
  trinity: { minLevel: 3, requireSpecialization: true, requireAffiliation: true, requireSharedPantheon: true },
} as const;
