// HUGINN — independent simulation & balance testing. Runs MÍMIR vs MÍMIR on real engine rules.
import { createBattle, type BattleCardInput, type Side } from "./combat";
import { buildOpponentDeck } from "./deck";
import { runAiTurn, type Difficulty } from "./mimir";
import { CARD_DEFS } from "./data/cards";

export interface SimulationReport {
  games: number;
  firstPlayerWins: number;
  secondPlayerWins: number;
  draws: number;
  averageTurns: number;
  maxTurns: number;
  /** Per base card: games in which it was played by the eventual winner. */
  playedByWinner: Record<string, number>;
}

export function simulate(games: number, seed = 1, difficulty: Difficulty = "jarl", deck: BattleCardInput[] = buildOpponentDeck()): SimulationReport {
  const r: SimulationReport = { games, firstPlayerWins: 0, secondPlayerWins: 0, draws: 0, averageTurns: 0, maxTurns: 0, playedByWinner: {} };
  let turns = 0;
  for (let g = 0; g < games; g++) {
    let s = createBattle({ seed: seed + g * 7919, playerDeck: deck, aiDeck: deck });
    const played: Record<Side, Set<string>> = { player: new Set(), ai: new Set() };
    while (!s.winner) {
      const steps = runAiTurn(s, s.active, difficulty);
      s = steps[steps.length - 1];
      for (const side of ["player", "ai"] as Side[]) for (const u of s.players[side].board) played[side].add(u.baseId);
    }
    turns += s.turn;
    r.maxTurns = Math.max(r.maxTurns, s.turn);
    if (s.winner === "draw") r.draws++;
    else {
      if (s.winner === s.first) r.firstPlayerWins++;
      else r.secondPlayerWins++;
      for (const id of played[s.winner]) r.playedByWinner[id] = (r.playedByWinner[id] ?? 0) + 1;
    }
  }
  r.averageTurns = games ? turns / games : 0;
  return r;
}

export const cardName = (id: string) => CARD_DEFS[id]?.name ?? id;
