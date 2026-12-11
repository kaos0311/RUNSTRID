// Shared engine types. Persistent shapes (snake_case) mirror backend/models/save.py exactly.

export type Keyword = "guard" | "swift" | "ranged";

export type TargetRule =
  | "self"
  | "otherAllies"
  | "allAllies"
  | "weakestEnemy"
  | "strongestEnemy"
  | "allEnemies"
  | "enemyHearth"
  | "ownHearth";

export interface Effect {
  kind: "damage" | "heal" | "buff" | "draw" | "revive";
  target?: TargetRule;
  amount?: number;
  attack?: number;
  health?: number;
}

export interface ActiveAbility {
  id: string;
  name: string;
  text: string;
  cost: number;
  /** Number of the owner's own turns that must pass before re-use. */
  cooldown: number;
  effects: Effect[];
}

export interface CardDef {
  id: string;
  name: string;
  group: "named" | "general";
  role: string;
  cost: number;
  attack: number;
  health: number;
  keywords: Keyword[];
  text: string;
  onPlay?: Effect[];
  onDeath?: Effect[];
  turnStart?: Effect[];
  active?: ActiveAbility;
  specializations: string[];
  /** Intentionally non-attacking support/structure (future). Exempt from the minimum development attack. */
  nonAttacking?: boolean;
  sagaTitle: string;
  art: string;
  flavor: string;
}

export interface StatModifier {
  id: string;
  name: string;
  text: string;
  attack: number;
  health: number;
  keyword?: Keyword;
}

export interface GodDef extends StatModifier {
  pantheon: "aesir" | "vanir";
  domain: string;
}

export type FormationTier = "duality" | "trinity";

export interface FormationDef {
  id: string;
  name: string;
  tier: FormationTier;
  members: string[];
  bonus: { attack: number; keywords?: Keyword[] };
  text: string;
}

export interface AccomplishmentDef {
  id: string;
  name: string;
  text: string;
  stat: keyof CardRecord;
  threshold: number;
}

// ---------- Persistent save (mirrors Pydantic) ----------

export interface CardDevelopment {
  xp: number;
  level: number;
  specialization: string | null;
  affiliation: string | null;
  saga_title: string | null;
}

export interface CardRecord {
  battles: number;
  wins: number;
  played: number;
  kills: number;
  giant_kills: number;
  hearth_damage: number;
  damage_dealt: number;
  survived: number;
}

export interface AccomplishmentRecord {
  id: string;
  earned_at: string;
}

export interface HistoryEvent {
  at: string;
  kind: string;
  text: string;
}

export interface Cosmetic {
  frame: string;
  backdrop: string;
}

export interface CardCopy {
  id: string;
  base_id: string;
  serial: number;
  created_at: string;
  development: CardDevelopment;
  record: CardRecord;
  accomplishments: AccomplishmentRecord[];
  history: HistoryEvent[];
  cosmetic: Cosmetic;
}

export interface Deck {
  id: string;
  name: string;
  card_ids: string[];
  updated_at: string;
}

export interface ProfileInfo {
  name: string;
  created_at: string;
  battles: number;
  wins: number;
  losses: number;
  draws: number;
}

export interface MimirMemory {
  observed_battles: number;
  player_hearth_attacks: number;
  player_unit_attacks: number;
}

export interface GameSave {
  save_version: number;
  revision: number;
  profile: ProfileInfo;
  cards: CardCopy[];
  decks: Deck[];
  mimir: MimirMemory;
  updated_at: string;
}

export interface BackupInfo {
  id: string;
  revision: number;
  created_at: string;
  card_count: number;
  reason: string;
}
