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
