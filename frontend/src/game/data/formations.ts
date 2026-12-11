import type { FormationDef } from "../types";

// ÆTT relationship combinations. Max size is 3 (Trinity). Trinity replaces constituent Dualities.
export const FORMATIONS: FormationDef[] = [
  { id: "iron_bloodline", name: "The Iron Bloodline", tier: "trinity", members: ["young_ragnar", "young_lagertha", "young_bjorn"], bonus: { attack: 1, keywords: ["guard"] }, text: "Members gain +1 attack and Guard." },
  { id: "ravens_gambit", name: "The Raven's Gambit", tier: "trinity", members: ["young_ragnar", "young_ivarr", "young_sigurdr"], bonus: { attack: 2 }, text: "Members gain +2 attack." },
  { id: "brotherhood_of_steel", name: "Brotherhood of Steel", tier: "trinity", members: ["young_bjorn", "young_ubba", "young_hvitserkr"], bonus: { attack: 2 }, text: "Members gain +2 attack." },
  { id: "united_by_oath", name: "United by Oath", tier: "duality", members: ["young_ragnar", "young_lagertha"], bonus: { attack: 1 }, text: "Members gain +1 attack." },
  { id: "strength_and_cunning", name: "Strength and Cunning", tier: "duality", members: ["young_bjorn", "young_ivarr"], bonus: { attack: 1 }, text: "Members gain +1 attack." },
  { id: "brothers_in_arms", name: "Brothers in Arms", tier: "duality", members: ["young_ubba", "young_hvitserkr"], bonus: { attack: 1 }, text: "Members gain +1 attack." },
];

export const FORMATION_BY_ID: Record<string, FormationDef> = Object.fromEntries(FORMATIONS.map((f) => [f.id, f]));
