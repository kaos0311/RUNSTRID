// ARFR — individual card development. GUÐBAND — permanent divine affiliation.
// Pure functions: every mutation returns a new CardCopy / GameSave.
import { CARD_DEFS } from "./data/cards";
import { DEVELOPMENT_RULES } from "./data/config";
import { ACCOMPLISHMENTS, COSMETIC_BACKDROPS, COSMETIC_FRAMES, GODS, SPECIALIZATIONS } from "./data/development";
import type { CardCopy, CardRecord, GameSave, Keyword, StatModifier } from "./types";

export class DevelopmentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DevelopmentError";
  }
}

export function levelForXp(xp: number): number {
  const t = DEVELOPMENT_RULES.levelThresholds;
  let level = 1;
  for (let i = 0; i < t.length; i++) if (xp >= t[i]) level = i + 1;
  return Math.min(level, DEVELOPMENT_RULES.maxLevel);
}

export function xpToNextLevel(xp: number): { next: number | null; progress: number } {
  const t = DEVELOPMENT_RULES.levelThresholds;
  const level = levelForXp(xp);
  if (level >= t.length) return { next: null, progress: 1 };
  const lo = t[level - 1];
  const hi = t[level];
  return { next: hi, progress: (xp - lo) / (hi - lo) };
}

export interface DevelopedProfile {
  attack: number;
  health: number;
  keywords: Keyword[];
  /** True when no development rule is breached. Combat always uses the computed stats, so copies
   *  developed under earlier rules keep working (earned progression is never invalidated). */
  valid: boolean;
  /** Player-facing reasons this combination is incompatible (empty when valid). */
  blockers: string[];
}

const KW_NAME: Record<Keyword, string> = { guard: "Guard", swift: "Swift", ranged: "Ranged" };

/** Combat stats derived from base card + specialization + affiliation. Kept separate from cosmetics. */
export function developedProfile(baseId: string, specialization: string | null, affiliation: string | null): DevelopedProfile {
  const def = CARD_DEFS[baseId];
  if (!def) throw new DevelopmentError(`Unknown card ${baseId}`);
  const mods: StatModifier[] = [];
  if (specialization) mods.push(SPECIALIZATIONS[specialization]);
  if (affiliation) mods.push(GODS[affiliation]);
  let attack = def.attack;
  let health = def.health;
  const keywords = new Set<Keyword>(def.keywords);
  const blockers: string[] = [];
  for (const m of mods) {
    if (!m) continue;
    attack += m.attack;
    health += m.health;
    if (m.keyword) {
      if (keywords.has(m.keyword) && DEVELOPMENT_RULES.blockRedundantKeywords)
        blockers.push(`Incompatible: ${m.name} grants ${KW_NAME[m.keyword]}, which this card already has — its tradeoff would buy nothing.`);
      keywords.add(m.keyword);
    }
  }
  const floor = def.attack >= 1 && !def.nonAttacking ? DEVELOPMENT_RULES.minDevelopedAttack : 0;
  if (attack < floor) blockers.push(`Incompatible: would reduce attack to ${attack}; attacking warriors keep at least ${floor} attack.`);
  if (health < 1) blockers.push("Incompatible: would reduce health below 1.");
  return { attack, health, keywords: [...keywords], valid: blockers.length === 0, blockers };
}

function stamp(copy: CardCopy, kind: string, text: string, now: string): CardCopy {
  return { ...copy, history: [...copy.history, { at: now, kind, text }] };
}

export function specializationOptions(copy: CardCopy) {
  const def = CARD_DEFS[copy.base_id];
  return def.specializations.map((id) => {
    const spec = SPECIALIZATIONS[id];
    const prof = developedProfile(copy.base_id, id, copy.development.affiliation);
    let reason: string | null = null;
    if (copy.development.specialization) reason = "Specialization already chosen. Earned retraining is planned (RÚN) but not yet available.";
    else if (copy.development.level < DEVELOPMENT_RULES.specializationLevel)
      reason = `Requires level ${DEVELOPMENT_RULES.specializationLevel}.`;
    else if (!prof.valid) reason = prof.blockers.join(" ");
    return { spec, allowed: reason === null, reason, preview: prof };
  });
}

export function chooseSpecialization(copy: CardCopy, specId: string, now: string): CardCopy {
  const opt = specializationOptions(copy).find((o) => o.spec.id === specId);
  if (!opt) throw new DevelopmentError("Specialization not available for this card.");
  if (!opt.allowed) throw new DevelopmentError(opt.reason ?? "Not allowed.");
  const next = { ...copy, development: { ...copy.development, specialization: specId } };
  return stamp(next, "specialization", `Trained as ${opt.spec.name}.`, now);
}

export function affiliationOptions(copy: CardCopy) {
  return Object.values(GODS).map((god) => {
    const prof = developedProfile(copy.base_id, copy.development.specialization, god.id);
    // Only blockers introduced by this god count (a copy developed under earlier rules stays usable).
    const prior = new Set(developedProfile(copy.base_id, copy.development.specialization, null).blockers);
    const own = prof.blockers.filter((b) => !prior.has(b));
    let reason: string | null = null;
    if (copy.development.affiliation) reason = "Divine affiliation is permanent and already sworn.";
    else if (copy.development.level < DEVELOPMENT_RULES.affiliationLevel)
      reason = `Requires level ${DEVELOPMENT_RULES.affiliationLevel}.`;
    else if (own.length) reason = own.join(" ");
    return { god, allowed: reason === null, reason, preview: prof };
  });
}

/** GUÐBAND: permanent, once per copy. Throws if already affiliated. */
export function chooseAffiliation(copy: CardCopy, godId: string, now: string): CardCopy {
  if (copy.development.affiliation) throw new DevelopmentError("Divine affiliation is permanent and already sworn.");
  const opt = affiliationOptions(copy).find((o) => o.god.id === godId);
  if (!opt) throw new DevelopmentError("Unknown god.");
  if (!opt.allowed) throw new DevelopmentError(opt.reason ?? "Not allowed.");
  const next = { ...copy, development: { ...copy.development, affiliation: godId } };
  return stamp(next, "affiliation", `Swore eternal oath to ${opt.god.name}.`, now);
}

export function setCosmetic(copy: CardCopy, frame: string, backdrop: string): CardCopy {
  const f = COSMETIC_FRAMES.find((x) => x.id === frame);
  const b = COSMETIC_BACKDROPS.find((x) => x.id === backdrop);
  if (!f || !b) throw new DevelopmentError("Unknown cosmetic part.");
  if (copy.development.level < f.unlockLevel || copy.development.level < b.unlockLevel)
    throw new DevelopmentError("Cosmetic part not yet earned by this copy.");
  return { ...copy, cosmetic: { frame, backdrop } };
}

export interface CopyBattleStats {
  played: number;
  kills: number;
  giantKills: number;
  hearthDamage: number;
  damageDealt: number;
  survived: number;
}

export interface CopyReport {
  copyId: string;
  xpGained: number;
  levelBefore: number;
  levelAfter: number;
  newAccomplishments: string[];
  titleEarned: string | null;
}

export interface BattleOutcomeInput {
  outcome: "win" | "loss" | "draw";
  copyStats: Record<string, CopyBattleStats>;
  now: string;
  opponentLabel: string;
  /** True when the player conceded. Conceded battles grant no XP, records or accomplishments. */
  conceded?: boolean;
}

/** Apply a finished PvE battle to the save: XP, records, accomplishments, titles, history. */
export function applyBattleOutcome(save: GameSave, input: BattleOutcomeInput): { save: GameSave; reports: CopyReport[] } {
  const X = DEVELOPMENT_RULES.xp;
  const reports: CopyReport[] = [];
  const cards = save.cards.map((copy) => {
    const st = input.copyStats[copy.id];
    // Meaningful participation: the copy must have been deployed, and the battle not conceded.
    if (!st || st.played === 0 || input.conceded) return copy;
    const won = input.outcome === "win";
    const xpGained = X.played + st.kills * X.perKill + (st.survived ? X.survived : 0) + (won ? X.win : 0);
    const record: CardRecord = {
      battles: copy.record.battles + 1,
      wins: copy.record.wins + (won ? 1 : 0),
      played: copy.record.played + st.played,
      kills: copy.record.kills + st.kills,
      giant_kills: copy.record.giant_kills + st.giantKills,
      hearth_damage: copy.record.hearth_damage + st.hearthDamage,
      damage_dealt: copy.record.damage_dealt + st.damageDealt,
      survived: copy.record.survived + st.survived,
    };
    const xp = copy.development.xp + xpGained;
    const levelBefore = copy.development.level;
    const levelAfter = Math.max(levelBefore, levelForXp(xp));
    let next: CardCopy = { ...copy, record, development: { ...copy.development, xp, level: levelAfter } };
    next = stamp(next, "battle", `Fought vs ${input.opponentLabel} (${input.outcome}): ${st.kills} kill(s), ${st.hearthDamage} Hearth dmg, +${xpGained} XP.`, input.now);
    if (levelAfter > levelBefore) next = stamp(next, "level_up", `Reached level ${levelAfter}.`, input.now);
    const have = new Set(next.accomplishments.map((a) => a.id));
    const fresh = ACCOMPLISHMENTS.filter((a) => !have.has(a.id) && record[a.stat] >= a.threshold);
    for (const a of fresh) {
      next = { ...next, accomplishments: [...next.accomplishments, { id: a.id, earned_at: input.now }] };
      next = stamp(next, "accomplishment", `Earned "${a.name}".`, input.now);
    }
    let titleEarned: string | null = null;
    if (!next.development.saga_title && levelAfter >= DEVELOPMENT_RULES.sagaTitleLevel) {
      titleEarned = CARD_DEFS[copy.base_id].sagaTitle;
      next = { ...next, development: { ...next.development, saga_title: titleEarned } };
      next = stamp(next, "title", `Earned the saga name "${titleEarned}".`, input.now);
    }
    reports.push({ copyId: copy.id, xpGained, levelBefore, levelAfter, newAccomplishments: fresh.map((a) => a.id), titleEarned });
    return next;
  });
  const p = save.profile;
  const profile = {
    ...p,
    battles: p.battles + 1,
    wins: p.wins + (input.outcome === "win" ? 1 : 0),
    losses: p.losses + (input.outcome === "loss" ? 1 : 0),
    draws: p.draws + (input.outcome === "draw" ? 1 : 0),
  };
  return { save: { ...save, cards, profile }, reports };
}
