// SAGA — card history and quantitative rarity computed from REAL local configurations only.
import type { CardCopy } from "./types";

export function configurationSignature(copy: CardCopy): string {
  const d = copy.development;
  const acc = copy.accomplishments.map((a) => a.id).sort().join(",");
  return [copy.base_id, `L${d.level}`, d.specialization ?? "-", d.affiliation ?? "-", d.saga_title ? "titled" : "-", acc].join("|");
}

export interface LocalRarity {
  scope: "local";
  matching: number;
  sameBase: number;
  totalLocal: number;
  share: number;
  unique: boolean;
}

/** Rarity within THIS local collection — never presented as global. */
export function localRarity(copy: CardCopy, collection: CardCopy[]): LocalRarity {
  const sig = configurationSignature(copy);
  const sameBase = collection.filter((c) => c.base_id === copy.base_id);
  const matching = sameBase.filter((c) => configurationSignature(c) === sig).length;
  return {
    scope: "local",
    matching,
    sameBase: sameBase.length,
    totalLocal: collection.length,
    share: collection.length ? matching / collection.length : 0,
    unique: matching === 1,
  };
}

export function distinctConfigurations(collection: CardCopy[]): number {
  return new Set(collection.map(configurationSignature)).size;
}
