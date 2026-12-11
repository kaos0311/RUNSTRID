// ÆTT — development-based Individual / Duality / Trinity relationships.
import { CARD_DEFS } from "./data/cards";
import { FORMATION_RULES } from "./data/config";
import { GODS } from "./data/development";
import { FORMATIONS } from "./data/formations";
import type { CardCopy, FormationDef, FormationTier } from "./types";

export interface FormationCandidate {
  uid: string;
  baseId: string;
  level: number;
  specialization: string | null;
  affiliation: string | null;
}

export function memberEligibility(c: FormationCandidate, tier: FormationTier): string[] {
  const reasons: string[] = [];
  if (tier === "duality") {
    if (c.level < FORMATION_RULES.duality.minLevel) reasons.push(`level ${c.level} < ${FORMATION_RULES.duality.minLevel}`);
  } else {
    const r = FORMATION_RULES.trinity;
    if (c.level < r.minLevel) reasons.push(`level ${c.level} < ${r.minLevel}`);
    if (r.requireSpecialization && !c.specialization) reasons.push("no specialization");
    if (r.requireAffiliation && !c.affiliation) reasons.push("no divine affiliation");
  }
  return reasons;
}

export function groupEligibility(tier: FormationTier, combo: FormationCandidate[]): string[] {
  if (tier !== "trinity" || !FORMATION_RULES.trinity.requireSharedPantheon) return [];
  const pantheons = new Set(combo.map((c) => (c.affiliation ? GODS[c.affiliation]?.pantheon : "none")));
  return pantheons.size > 1 ? ["divine affiliations are from different pantheons"] : [];
}

function findCombo(f: FormationDef, pool: FormationCandidate[]): FormationCandidate[] | null {
  const options = f.members.map((m) => pool.filter((c) => c.baseId === m && memberEligibility(c, f.tier).length === 0));
  if (options.some((o) => o.length === 0)) return null;
  const pick = (i: number, acc: FormationCandidate[]): FormationCandidate[] | null => {
    if (i === options.length) return groupEligibility(f.tier, acc).length === 0 ? acc : null;
    for (const c of options[i]) {
      if (acc.some((a) => a.uid === c.uid)) continue;
      const r = pick(i + 1, [...acc, c]);
      if (r) return r;
    }
    return null;
  };
  return pick(0, []);
}

export interface ActiveFormation {
  formationId: string;
  memberUids: string[];
}

/**
 * Resolve active formations on one battlefield. Trinities are resolved first; every unit belongs
 * to at most one formation, so a Trinity REPLACES its constituent Dualities (no stacking/overlap).
 */
export function resolveFormations(cands: FormationCandidate[]): ActiveFormation[] {
  const used = new Set<string>();
  const out: ActiveFormation[] = [];
  const ordered = [...FORMATIONS.filter((f) => f.tier === "trinity"), ...FORMATIONS.filter((f) => f.tier === "duality")];
  for (const f of ordered) {
    const combo = findCombo(f, cands.filter((c) => !used.has(c.uid)));
    if (!combo) continue;
    out.push({ formationId: f.id, memberUids: combo.map((c) => c.uid) });
    combo.forEach((c) => used.add(c.uid));
  }
  return out;
}

export function candidateFromCopy(copy: CardCopy): FormationCandidate {
  return {
    uid: copy.id,
    baseId: copy.base_id,
    level: copy.development.level,
    specialization: copy.development.specialization,
    affiliation: copy.development.affiliation,
  };
}

export interface FormationReport {
  formation: FormationDef;
  status: "eligible" | "ineligible" | "absent";
  reasons: string[];
  supersededBy: string[];
}

/** Deck-builder validation: which relationships this exact set of copies can form, and why not. */
export function deckFormationReport(copies: CardCopy[]): FormationReport[] {
  const cands = copies.map(candidateFromCopy);
  const reports: FormationReport[] = FORMATIONS.map((f) => {
    const missing = f.members.filter((m) => !cands.some((c) => c.baseId === m));
    if (missing.length) {
      return { formation: f, status: "absent", reasons: missing.map((m) => `${CARD_DEFS[m].name} not in deck`), supersededBy: [] };
    }
    if (findCombo(f, cands)) return { formation: f, status: "eligible", reasons: [], supersededBy: [] };
    const reasons: string[] = [];
    for (const m of f.members) {
      const mine = cands.filter((c) => c.baseId === m);
      if (!mine.some((c) => memberEligibility(c, f.tier).length === 0)) {
        const best = [...mine].sort((a, b) => b.level - a.level)[0];
        reasons.push(`${CARD_DEFS[m].name}: ${memberEligibility(best, f.tier).join(", ")}`);
      }
    }
    if (!reasons.length) reasons.push("No combination of copies shares a single pantheon (Æsir or Vanir).");
    return { formation: f, status: "ineligible", reasons, supersededBy: [] };
  });
  for (const r of reports) {
    if (r.formation.tier !== "duality" || r.status !== "eligible") continue;
    r.supersededBy = reports
      .filter((t) => t.formation.tier === "trinity" && t.status === "eligible" && r.formation.members.every((m) => t.formation.members.includes(m)))
      .map((t) => t.formation.name);
  }
  return reports;
}
