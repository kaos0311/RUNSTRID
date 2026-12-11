import type { AccomplishmentDef, GodDef, StatModifier } from "../types";

// ARFR specializations — tactical sidegrades: every option trades something away.
export const SPECIALIZATIONS: Record<string, StatModifier> = {
  vanguard: { id: "vanguard", name: "Vanguard", text: "+3 health, −1 attack.", attack: -1, health: 3 }, // M1C (M1A: +1/−1)
  raider: { id: "raider", name: "Raider", text: "+1 attack, −1 health.", attack: 1, health: -1 },
  warden: { id: "warden", name: "Warden", text: "Gains Guard, −1 attack.", attack: -1, health: 0, keyword: "guard" },
  skirmisher: { id: "skirmisher", name: "Skirmisher", text: "Gains Swift, −1 health.", attack: 0, health: -1, keyword: "swift" },
  marksman: { id: "marksman", name: "Marksman", text: "Gains Ranged, −1 health.", attack: 0, health: -1, keyword: "ranged" },
};

// GUÐBAND — one permanent divine affiliation per developed card copy. Also sidegrades.
export const GODS: Record<string, GodDef> = {
  odin: { id: "odin", name: "Odin", pantheon: "aesir", domain: "Wisdom", text: "Gains Ranged, −1 attack.", attack: -1, health: 0, keyword: "ranged" },
  thor: { id: "thor", name: "Thor", pantheon: "aesir", domain: "Thunder", text: "+1 attack, −1 health.", attack: 1, health: -1 },
  tyr: { id: "tyr", name: "Týr", pantheon: "aesir", domain: "Law & sacrifice", text: "Gains Guard, −1 attack.", attack: -1, health: 0, keyword: "guard" },
  freyja: { id: "freyja", name: "Freyja", pantheon: "vanir", domain: "Love & war", text: "+3 health, −1 attack.", attack: -1, health: 3 }, // M1C (M1A: +1/−1)
  njordr: { id: "njordr", name: "Njörðr", pantheon: "vanir", domain: "Sea & wind", text: "Gains Swift, −1 health.", attack: 0, health: -1, keyword: "swift" },
};

// Per-copy accomplishments (lifetime record thresholds).
export const ACCOMPLISHMENTS: AccomplishmentDef[] = [
  { id: "first_blood", name: "First Blood", text: "Defeat an enemy unit.", stat: "kills", threshold: 1 },
  { id: "giant_slayer", name: "Giant-Slayer", text: "Defeat an enemy unit with a higher rune cost.", stat: "giant_kills", threshold: 1 },
  { id: "hearth_breaker", name: "Hearth-Breaker", text: "Deal 10 total damage to enemy Hearths.", stat: "hearth_damage", threshold: 10 },
  { id: "survivor", name: "Survivor", text: "Stand on the battlefield when a battle ends.", stat: "survived", threshold: 1 },
  { id: "victor", name: "Victor", text: "Take the field in 5 victories.", stat: "wins", threshold: 5 },
  { id: "veteran", name: "Veteran", text: "Take the field in 10 battles.", stat: "battles", threshold: 10 },
];

// Infinite Forge — earned cosmetic parts (all free). Frames and backdrops mix and match freely.
export const COSMETIC_FRAMES: { id: string; name: string; unlockLevel: number }[] = [
  { id: "iron", name: "Dark Iron", unlockLevel: 1 },
  { id: "bronze", name: "Aged Bronze", unlockLevel: 2 },
  { id: "silver", name: "Moon Silver", unlockLevel: 3 },
  { id: "gilded", name: "Gilded Knotwork", unlockLevel: 5 },
];
export const COSMETIC_BACKDROPS: { id: string; name: string; unlockLevel: number }[] = [
  { id: "none", name: "Plain", unlockLevel: 1 },
  { id: "ember", name: "Hearth Ember", unlockLevel: 1 },
  { id: "frost", name: "Frost Mist", unlockLevel: 2 },
  { id: "aurora", name: "Aurora", unlockLevel: 4 },
];
