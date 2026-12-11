// Balance profiles: reproducible comparison and rollback without editing the data files.
// The data files hold the ACTIVE default (M1C provisional). Other profiles are patches applied in-process,
// used by HUGINN, and as the documented rollback values. Applying a patch never touches saves or card identities.
import { CARD_DEFS } from "./cards";
import { DEVELOPMENT_RULES, RULES } from "./config";
import { GODS, SPECIALIZATIONS } from "./development";
import { FORMATION_BY_ID } from "./formations";
import type { Keyword } from "../types";

type Mod = { attack?: number; health?: number; cost?: number; text?: string; keyword?: Keyword };
export interface BalancePatch {
  rules?: Record<string, number | boolean>;
  development?: Record<string, number | boolean>;
  specs?: Record<string, Mod>;
  gods?: Record<string, Mod>;
  cards?: Record<string, Mod>;
  formations?: Record<string, { attack?: number; keywords?: Keyword[] }>;
}
export interface BalanceProfile { id: string; status: "default" | "rollback" | "experimental"; note: string; patch: BalancePatch }

export const ACTIVE_BALANCE_PROFILE = "m1c";

/** Exact Milestone 1A/1B values: rollback target and comparison baseline. */
const M1A: BalancePatch = {
  rules: { secondPlayerFirstTurnRune: 0 },
  development: { minDevelopedAttack: 0, blockRedundantKeywords: false },
  specs: { vanguard: { attack: -1, health: 1, text: "+1 health, −1 attack." } },
  gods: { freyja: { attack: -1, health: 1, text: "+1 health, −1 attack." } },
  cards: { norse_seer: { attack: 1, health: 2 }, norse_runecaster: { attack: 1, health: 3 } },
};

const DUALITIES = ["united_by_oath", "strength_and_cunning", "brothers_in_arms"];
const TRINITIES = ["iron_bloodline", "ravens_gambit", "brotherhood_of_steel"];
const all = (ids: string[], b: { attack?: number; keywords?: Keyword[] }) => Object.fromEntries(ids.map((id) => [id, b]));

export const BALANCE_PROFILES: Record<string, BalanceProfile> = {
  m1c: { id: "m1c", status: "default", note: "M1C provisional default (data files as shipped)", patch: {} },
  m1a: { id: "m1a", status: "rollback", note: "Milestone 1A/1B values (pre-M1C)", patch: M1A },
  // ---- experimental (HUGINN only; none adopted) ----
  "m1c-hp2": {
    id: "m1c-hp2", status: "experimental",
    note: "Vanguard and Freyja +2 health / −1 attack (with M1C attack floor and duplicate-keyword rules)",
    patch: { specs: { vanguard: { attack: -1, health: 2, text: "+2 health, −1 attack." } }, gods: { freyja: { attack: -1, health: 2, text: "+2 health, −1 attack." } } },
  },
  "m1c-warden": { id: "m1c-warden", status: "experimental", note: "Warden: Guard / −1 health instead of −1 attack", patch: { specs: { warden: { attack: 0, health: -1, text: "Gains Guard, −1 health." } } } },
  "m1c-fw40": { id: "m1c-fw40", status: "experimental", note: "Fimbulwinter from turn 40 (warning at 30)", patch: { rules: { suddenDeathFromTurn: 40 } } },
  "m1c-duo0": { id: "m1c-duo0", status: "experimental", note: "Dualities grant no bonus (Trinities unchanged): isolates the Duality contribution", patch: { formations: all(DUALITIES, { attack: 0, keywords: [] }) } },
  "m1c-tri0": { id: "m1c-tri0", status: "experimental", note: "Trinities grant no bonus (Dualities unchanged): isolates the Trinity contribution", patch: { formations: all(TRINITIES, { attack: 0, keywords: [] }) } },
  "m1c-duokw": {
    id: "m1c-duokw", status: "experimental",
    note: "Dualities grant a role keyword instead of +1 attack (Oath: Guard; Strength & Cunning: Ranged; Brothers: Swift)",
    patch: { formations: { united_by_oath: { attack: 0, keywords: ["guard"] }, strength_and_cunning: { attack: 0, keywords: ["ranged"] }, brothers_in_arms: { attack: 0, keywords: ["swift"] } } },
  },
  "m1c-tri1": {
    id: "m1c-tri1", status: "experimental", note: "Trinities reduced (Raven/Brotherhood +1 attack; Iron Bloodline Guard only)",
    patch: { formations: { iron_bloodline: { attack: 0, keywords: ["guard"] }, ravens_gambit: { attack: 1 }, brotherhood_of_steel: { attack: 1 } } },
  },
  "m1c-duokw-tri1": {
    id: "m1c-duokw-tri1", status: "experimental", note: "Both: Duality role keywords + reduced Trinities",
    patch: {
      formations: {
        united_by_oath: { attack: 0, keywords: ["guard"] }, strength_and_cunning: { attack: 0, keywords: ["ranged"] }, brothers_in_arms: { attack: 0, keywords: ["swift"] },
        iron_bloodline: { attack: 0, keywords: ["guard"] }, ravens_gambit: { attack: 1 }, brotherhood_of_steel: { attack: 1 },
      },
    },
  },
};

/** Apply a patch to the in-memory data (one process = one profile). Returns an undo function. */
export function applyBalancePatch(p: BalancePatch): () => void {
  const undo: (() => void)[] = [];
  const set = <T extends object>(obj: T, patch: object) => {
    const prev = Object.fromEntries(Object.keys(patch).map((k) => [k, (obj as Record<string, unknown>)[k]]));
    Object.assign(obj, patch);
    undo.push(() => Object.assign(obj, prev));
  };
  set(RULES as unknown as object, p.rules ?? {});
  set(DEVELOPMENT_RULES as unknown as object, p.development ?? {});
  for (const [id, m] of Object.entries(p.specs ?? {})) set(SPECIALIZATIONS[id], m);
  for (const [id, m] of Object.entries(p.gods ?? {})) set(GODS[id], m);
  for (const [id, m] of Object.entries(p.cards ?? {})) set(CARD_DEFS[id], m);
  for (const [id, b] of Object.entries(p.formations ?? {})) {
    const f = FORMATION_BY_ID[id];
    const prev = f.bonus;
    f.bonus = { ...f.bonus, ...b };
    undo.push(() => (f.bonus = prev));
  }
  return () => undo.reverse().forEach((u) => u());
}
