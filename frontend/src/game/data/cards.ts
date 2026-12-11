import type { CardDef } from "../types";

// PROVISIONAL combat statistics and ability costs. Editable data — the engine reads only from here.
// No rarity field exists by design: rarity emerges from developed configurations (SAGA).
const defs: CardDef[] = [
  {
    id: "young_ragnar", name: "Young Ragnar", group: "named", role: "Leadership & tactical coordination",
    cost: 4, attack: 3, health: 4, keywords: [],
    text: "Rally: when played, other allies gain +1 attack.",
    onPlay: [{ kind: "buff", target: "otherAllies", attack: 1 }],
    specializations: ["vanguard", "raider"], sagaTitle: "Ragnar the Oathbearer", art: "/art/young_ragnar.webp",
    flavor: "A farmer's son who looks west across the sea and sees a path.",
  },
  {
    id: "young_lagertha", name: "Young Lagertha", group: "named", role: "Defense & protection",
    cost: 3, attack: 2, health: 4, keywords: ["guard"],
    text: "Guard. When played, restore 2 Hearth health.",
    onPlay: [{ kind: "heal", target: "ownHearth", amount: 2 }],
    specializations: ["vanguard", "skirmisher"], sagaTitle: "Lagertha Shieldsworn", art: "/art/young_lagertha.webp",
    flavor: "Her shield has never been lowered for anyone.",
  },
  {
    id: "young_bjorn", name: "Young Björn", group: "named", role: "Endurance & frontline combat",
    cost: 4, attack: 3, health: 5, keywords: ["guard"],
    text: "Guard. At the start of your turn, heal 1 damage from this unit.",
    turnStart: [{ kind: "heal", target: "self", amount: 1 }],
    specializations: ["raider", "vanguard"], sagaTitle: "Björn Ironhide", art: "/art/young_bjorn.webp",
    flavor: "Blades find him. He keeps walking.",
  },
  {
    id: "young_ivarr", name: "Young Ívarr", group: "named", role: "Strategy & disruption",
    cost: 3, attack: 2, health: 3, keywords: [],
    text: "Active — Cunning Strike (2 rune, cooldown 2): deal 2 damage to the weakest enemy unit.",
    active: {
      id: "cunning_strike", name: "Cunning Strike", text: "Deal 2 damage to the weakest enemy unit.",
      cost: 2, cooldown: 2, effects: [{ kind: "damage", target: "weakestEnemy", amount: 2 }],
    },
    specializations: ["marksman", "vanguard"], sagaTitle: "Ívarr the Far-Seeing", art: "/art/young_ivarr.webp",
    flavor: "He wins the battle before the first shield is raised.",
  },
  {
    id: "young_ubba", name: "Young Ubba", group: "named", role: "Reinforcement & warband coordination",
    cost: 3, attack: 2, health: 3, keywords: [],
    text: "Reinforce: when played, other allies gain +1 health.",
    onPlay: [{ kind: "buff", target: "otherAllies", health: 1 }],
    specializations: ["vanguard", "raider"], sagaTitle: "Ubba Warbanner", art: "/art/young_ubba.webp",
    flavor: "Where his horn sounds, the line holds.",
  },
  {
    id: "young_hvitserkr", name: "Young Hvítserkr", group: "named", role: "Offensive pressure",
    cost: 3, attack: 4, health: 2, keywords: ["swift"],
    text: "Swift (can attack the turn it is played).",
    specializations: ["raider", "vanguard"], sagaTitle: "Hvítserkr Whitecloak", art: "/art/young_hvitserkr.webp",
    flavor: "The white wolf pelt is the last thing many see.",
  },
  {
    id: "young_sigurdr", name: "Young Sigurðr", group: "named", role: "Opportunistic combat",
    cost: 2, attack: 2, health: 2, keywords: [],
    text: "When played, deal 1 damage to the weakest enemy unit.",
    onPlay: [{ kind: "damage", target: "weakestEnemy", amount: 1 }],
    specializations: ["skirmisher", "marksman"], sagaTitle: "Sigurðr Serpent-Eye", art: "/art/young_sigurdr.webp",
    flavor: "He waits for the moment others miss.",
  },
  {
    id: "norse_shieldmaiden", name: "Norse Shieldmaiden", group: "general", role: "Defensive combat",
    cost: 2, attack: 1, health: 3, keywords: ["guard"], text: "Guard.",
    specializations: ["vanguard", "raider"], sagaTitle: "Shieldmaiden of the Long Watch", art: "/art/norse_shieldmaiden.webp",
    flavor: "Lock shields. Hold.",
  },
  {
    id: "norse_berserker", name: "Norse Berserker", group: "general", role: "Offensive combat",
    cost: 2, attack: 3, health: 1, keywords: ["swift"], text: "Swift.",
    specializations: ["vanguard", "warden"], sagaTitle: "Berserker of the Red Mist", art: "/art/norse_berserker.webp",
    flavor: "No shield. No fear. No retreat.",
  },
  {
    id: "norse_spearman", name: "Norse Spearman", group: "general", role: "Battlefield control",
    cost: 2, attack: 2, health: 3, keywords: [],
    text: "When played, the strongest enemy unit loses 1 attack.",
    onPlay: [{ kind: "buff", target: "strongestEnemy", attack: -1 }],
    specializations: ["warden", "raider"], sagaTitle: "Spearwall Veteran", art: "/art/norse_spearman.webp",
    flavor: "Reach decides the fight.",
  },
  {
    id: "norse_archer", name: "Norse Archer", group: "general", role: "Ranged combat",
    cost: 2, attack: 2, health: 1, keywords: ["ranged"], text: "Ranged (takes no damage when attacking units).",
    specializations: ["vanguard", "warden"], sagaTitle: "Raven-Feather Archer", art: "/art/norse_archer.webp",
    flavor: "The fog hides her. Nothing hides from her.",
  },
  {
    id: "norse_runecaster", name: "Norse Runecaster", group: "general", role: "Rune magic",
    cost: 3, attack: 2, health: 3, keywords: [], // M1C (M1A: 1/3)
    text: "Active — Rune Bolt (2 rune, cooldown 2): deal 2 damage to the enemy Hearth.",
    active: {
      id: "rune_bolt", name: "Rune Bolt", text: "Deal 2 damage to the enemy Hearth.",
      cost: 2, cooldown: 2, effects: [{ kind: "damage", target: "enemyHearth", amount: 2 }],
    },
    specializations: ["vanguard", "marksman"], sagaTitle: "Runecaster of the Standing Stones", art: "/art/norse_runecaster.webp",
    flavor: "Every carved line is a promise to the gods.",
  },
  {
    id: "norse_seer", name: "Norse Seer", group: "general", role: "Tactical foresight",
    cost: 2, attack: 1, health: 3, keywords: [], text: "When played, draw 1 card.", // M1C (M1A: 1/2)
    onPlay: [{ kind: "draw", amount: 1 }],
    specializations: ["vanguard", "warden"], sagaTitle: "Seer of the Nine Paths", art: "/art/norse_seer.webp",
    flavor: "The bones fall. The path opens.",
  },
  {
    id: "norse_hearthguard", name: "Norse Hearthguard", group: "general", role: "Allied protection",
    cost: 3, attack: 1, health: 5, keywords: ["guard"], text: "Guard.",
    specializations: ["raider", "vanguard"], sagaTitle: "Hearthguard of the Old Hall", art: "/art/norse_hearthguard.webp",
    flavor: "The fire behind him will not go out.",
  },
  {
    id: "jotunn_warrior", name: "Jötunn Warrior", group: "general", role: "Heavy combat",
    cost: 6, attack: 6, health: 7, keywords: [], text: "A towering frost-born brute.",
    specializations: ["raider", "warden"], sagaTitle: "Jötunn of the Frost Pass", art: "/art/jotunn_warrior.webp",
    flavor: "Mountains walk when the jötnar march.",
  },
  {
    id: "draugr", name: "Draugr", group: "general", role: "Attrition & resilience",
    cost: 3, attack: 2, health: 2, keywords: [],
    text: "Undying: the first time it dies, it returns with 1 health.",
    onDeath: [{ kind: "revive" }],
    specializations: ["raider", "vanguard"], sagaTitle: "Draugr of the Barrow", art: "/art/draugr.webp",
    flavor: "The barrow does not keep what it is given.",
  },
];

export const CARD_DEFS: Record<string, CardDef> = Object.fromEntries(defs.map((d) => [d.id, d]));
export const CARD_LIST: CardDef[] = defs;

/** Fixed starter collection: 7 named × 3 + 9 general × 2 + 1 extra Shieldmaiden = 40 copies. */
export const STARTER_COLLECTION: { baseId: string; copies: number }[] = [
  ...defs.filter((d) => d.group === "named").map((d) => ({ baseId: d.id, copies: 3 })),
  ...defs
    .filter((d) => d.group === "general")
    .map((d) => ({ baseId: d.id, copies: d.id === "norse_shieldmaiden" ? 3 : 2 })),
];
