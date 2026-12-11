import type { BattleCard, BattleCardInput, BattleState, Side } from "../combat";
import { createBattle } from "../combat";

export function bc(baseId: string, dev: Partial<BattleCardInput> = {}): BattleCardInput {
  return { copyId: null, baseId, level: 1, specialization: null, affiliation: null, ...dev };
}

/** A started battle with cleared hands/boards so tests control exact positions. Player acts. */
export function blankBattle(seed = 42): BattleState {
  const deck = Array.from({ length: 10 }, () => bc("norse_shieldmaiden"));
  const s = createBattle({ seed, playerDeck: deck, aiDeck: deck, allowAnyDeckSize: true, first: "player" });
  for (const side of ["player", "ai"] as Side[]) {
    s.players[side].hand = [];
    s.players[side].board = [];
    s.players[side].rune = 10;
    s.players[side].runeMax = 10;
  }
  return s;
}

let seq = 1000;
export function give(s: BattleState, side: Side, baseId: string, dev: Partial<BattleCardInput> = {}): BattleCard {
  const card: BattleCard = { ...bc(baseId, dev), uid: `t${++seq}` };
  s.players[side].hand.push(card);
  if (card.copyId) s.copyStats[card.copyId] ??= { played: 0, kills: 0, giantKills: 0, hearthDamage: 0, damageDealt: 0, survived: 0 };
  return card;
}
