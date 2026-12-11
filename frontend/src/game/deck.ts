import { CARD_DEFS } from "./data/cards";
import { RULES } from "./data/config";
import type { BattleCardInput } from "./combat";
import type { CardCopy, Deck } from "./types";

export function validateDeck(deck: Pick<Deck, "card_ids">, cardsById: Map<string, CardCopy>): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (deck.card_ids.length !== RULES.deckSize) errors.push(`Deck must contain exactly ${RULES.deckSize} cards (has ${deck.card_ids.length}).`);
  if (new Set(deck.card_ids).size !== deck.card_ids.length) errors.push("A card copy appears more than once.");
  const perBase: Record<string, number> = {};
  for (const id of deck.card_ids) {
    const c = cardsById.get(id);
    if (!c) {
      errors.push(`Unknown card copy ${id}.`);
      continue;
    }
    perBase[c.base_id] = (perBase[c.base_id] ?? 0) + 1;
  }
  for (const [b, n] of Object.entries(perBase))
    if (n > RULES.maxCopiesPerBaseInDeck) errors.push(`${CARD_DEFS[b].name}: max ${RULES.maxCopiesPerBaseInDeck} copies.`);
  return { valid: errors.length === 0, errors };
}

export function copyToBattleCard(c: CardCopy): BattleCardInput {
  return {
    copyId: c.id,
    baseId: c.base_id,
    level: c.development.level,
    specialization: c.development.specialization,
    affiliation: c.development.affiliation,
  };
}

/** Opponent deck: fresh, undeveloped catalogue cards (not persisted, no copy identity). */
export function buildOpponentDeck(): BattleCardInput[] {
  const out: BattleCardInput[] = [];
  for (const id of Object.keys(CARD_DEFS)) {
    const n = id === "jotunn_warrior" ? 1 : 2;
    for (let i = 0; i < n; i++) out.push({ copyId: null, baseId: id, level: 1, specialization: null, affiliation: null });
  }
  return out.slice(0, RULES.deckSize);
}
