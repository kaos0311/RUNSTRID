// Persistent card identities + starter save creation.
import { CARD_DEFS, STARTER_COLLECTION } from "./data/cards";
import { SAVE_VERSION } from "./data/config";
import type { CardCopy, GameSave } from "./types";

export function newId(): string {
  return crypto.randomUUID();
}

export function createCardCopy(baseId: string, serial: number, now: string): CardCopy {
  if (!CARD_DEFS[baseId]) throw new Error(`Unknown card ${baseId}`);
  return {
    id: newId(),
    base_id: baseId,
    serial,
    created_at: now,
    development: { xp: 0, level: 1, specialization: null, affiliation: null, saga_title: null },
    record: { battles: 0, wins: 0, played: 0, kills: 0, giant_kills: 0, hearth_damage: 0, damage_dealt: 0, survived: 0 },
    accomplishments: [],
    history: [{ at: now, kind: "created", text: "Joined the warband — unproven." }],
    cosmetic: { frame: "iron", backdrop: "none" },
  };
}

export function createStarterSave(now: string, name = "Wanderer"): GameSave {
  const cards: CardCopy[] = [];
  let serial = 1;
  for (const { baseId, copies } of STARTER_COLLECTION) {
    for (let i = 0; i < copies; i++) cards.push(createCardCopy(baseId, serial++, now));
  }
  return {
    save_version: SAVE_VERSION,
    revision: 0,
    profile: { name, created_at: now, battles: 0, wins: 0, losses: 0, draws: 0 },
    cards,
    // A ready-to-play 30-card deck so beginners can battle immediately (first 30 copies by serial).
    decks: [{ id: newId(), name: "Starter Warband", card_ids: cards.slice(0, 30).map((c) => c.id), updated_at: now }],
    mimir: { observed_battles: 0, player_hearth_attacks: 0, player_unit_attacks: 0 },
    updated_at: now,
  };
}

export function copyDisplayName(copy: CardCopy): string {
  return copy.development.saga_title ?? CARD_DEFS[copy.base_id].name;
}

export function copyTag(copy: CardCopy): string {
  return `#${String(copy.serial).padStart(3, "0")}`;
}
