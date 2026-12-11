// MÍMIR — fair adaptive opponent. It only ever receives a BattleView: its own hand plus PUBLIC
// information. It never sees the opponent's hand or either deck order, and never alters draws.
import {
  abilityStatus,
  applyAction,
  canAttackNow,
  hasKeyword,
  legalAttackTargets,
  otherSide,
  RuleError,
  unitAttack,
  unitHealth,
  type Action,
  type AttackTarget,
  type BattleCard,
  type BattleState,
  type Side,
  type Unit,
} from "./combat";
import { CARD_DEFS } from "./data/cards";
import { RULES } from "./data/config";
import type { MimirMemory } from "./types";

export type Difficulty = "novice" | "warrior" | "jarl";
export const DIFFICULTIES: { id: Difficulty; name: string; text: string }[] = [
  { id: "novice", name: "Novice", text: "Plays simply, rushes the Hearth, ignores abilities. For learning." },
  { id: "warrior", name: "Warrior", text: "Plays its strongest cards and takes favourable trades." },
  { id: "jarl", name: "Jarl", text: "Values trades, uses abilities, seeks lethal and adapts to your habits." },
];

export interface BattleView {
  side: Side;
  turn: number;
  me: { hearth: number; rune: number; runeMax: number; hand: BattleCard[]; board: Unit[]; deckCount: number };
  foe: { hearth: number; board: Unit[]; handCount: number; deckCount: number };
}

/** The ONLY window MÍMIR has into a battle. */
export function observe(s: BattleState, side: Side): BattleView {
  const me = s.players[side];
  const foe = s.players[otherSide(side)];
  return structuredClone({
    side,
    turn: s.turn,
    me: { hearth: me.hearth, rune: me.rune, runeMax: me.runeMax, hand: me.hand, board: me.board, deckCount: me.deck.length },
    foe: { hearth: foe.hearth, board: foe.board, handCount: foe.hand.length, deckCount: foe.deck.length },
  });
}

/** Observed opponent aggression from public attack choices across past battles (0..1, or null). */
export function playerAggression(m: MimirMemory | undefined): number | null {
  if (!m || m.observed_battles < 2) return null;
  const total = m.player_hearth_attacks + m.player_unit_attacks;
  return total < 5 ? null : m.player_hearth_attacks / total;
}

export function updateMemory(m: MimirMemory, s: BattleState): MimirMemory {
  return {
    observed_battles: m.observed_battles + 1,
    player_hearth_attacks: m.player_hearth_attacks + s.attackStats.player.hearth,
    player_unit_attacks: m.player_unit_attacks + s.attackStats.player.unit,
  };
}

function viewLegalTargets(v: BattleView): AttackTarget[] {
  const guards = v.foe.board.filter((u) => hasKeyword(u, "guard"));
  if (guards.length) return guards.map((g) => ({ kind: "unit", uid: g.uid }));
  return [{ kind: "hearth" }, ...v.foe.board.map((u) => ({ kind: "unit" as const, uid: u.uid }))];
}

export function chooseAction(v: BattleView, difficulty: Difficulty, memory?: MimirMemory): Action {
  const side = v.side;
  const aggression = difficulty === "jarl" ? playerAggression(memory) : null;
  const defensive = aggression !== null && aggression > 0.6;

  // 1. Deploy
  if (v.me.board.length < RULES.battlefieldSize) {
    const affordable = v.me.hand.filter((c) => CARD_DEFS[c.baseId].cost <= v.me.rune);
    if (affordable.length) {
      let pick = affordable[0];
      if (difficulty !== "novice") {
        const score = (c: BattleCard) =>
          CARD_DEFS[c.baseId].cost * 10 + (defensive && CARD_DEFS[c.baseId].keywords.includes("guard") ? 15 : 0);
        pick = [...affordable].sort((a, b) => score(b) - score(a))[0];
      }
      return { type: "play", side, cardUid: pick.uid };
    }
  }

  // 2. Abilities
  if (difficulty !== "novice") {
    for (const u of v.me.board) {
      const ab = CARD_DEFS[u.baseId].active;
      if (!ab || u.abilityUsed || u.cooldown > 0 || ab.cost > v.me.rune) continue;
      const needsUnit = ab.effects.some((e) => e.target === "weakestEnemy" || e.target === "strongestEnemy");
      if (needsUnit && v.foe.board.length === 0) continue;
      return { type: "ability", side, unitUid: u.uid };
    }
  }

  // 3. Attacks
  const ready = v.me.board.filter(canAttackNow);
  if (ready.length) {
    const targets = viewLegalTargets(v);
    const u = ready[0];
    const atk = unitAttack(u);
    const unitTargets = targets.filter((t): t is { kind: "unit"; uid: string } => t.kind === "unit").map((t) => v.foe.board.find((x) => x.uid === t.uid)!);
    const hearthOpen = targets.some((t) => t.kind === "hearth");
    const face: Action = { type: "attack", side, attackerUid: u.uid, target: { kind: "hearth" } };
    const hit = (d: Unit): Action => ({ type: "attack", side, attackerUid: u.uid, target: { kind: "unit", uid: d.uid } });

    if (!hearthOpen) {
      const sorted = [...unitTargets].sort((a, b) => unitHealth(a) - unitHealth(b));
      return hit(difficulty === "novice" ? unitTargets[0] : sorted[0]);
    }
    if (difficulty === "novice") return face;
    const totalReady = ready.reduce((n, x) => n + unitAttack(x), 0);
    if (totalReady >= v.foe.hearth) return face;
    const survives = (d: Unit) => hasKeyword(u, "ranged") || unitAttack(d) < unitHealth(u);
    const kills = unitTargets.filter((d) => unitHealth(d) <= atk);
    if (difficulty === "warrior") {
      const good = kills.filter(survives).sort((a, b) => unitAttack(b) - unitAttack(a))[0];
      return good ? hit(good) : face;
    }
    // jarl
    const value = (d: Unit) => unitAttack(d) * 2 + CARD_DEFS[d.baseId].cost - (survives(d) ? 0 : CARD_DEFS[u.baseId].cost);
    const best = kills.filter((d) => survives(d) || unitAttack(d) >= atk || defensive).sort((a, b) => value(b) - value(a))[0];
    if (best && (defensive || value(best) > 2)) return hit(best);
    return face;
  }

  return { type: "endTurn", side };
}

/** Play out MÍMIR's whole turn. Returns each intermediate state so the UI can animate it. */
export function runAiTurn(s: BattleState, side: Side, difficulty: Difficulty, memory?: MimirMemory): BattleState[] {
  const steps: BattleState[] = [];
  let cur = s;
  for (let i = 0; i < 40 && !cur.winner && cur.active === side; i++) {
    const action = chooseAction(observe(cur, side), difficulty, memory);
    try {
      cur = applyAction(cur, action);
    } catch (e) {
      if (!(e instanceof RuleError)) throw e;
      cur = applyAction(cur, { type: "endTurn", side });
    }
    steps.push(cur);
  }
  if (!cur.winner && cur.active === side) {
    cur = applyAction(cur, { type: "endTurn", side });
    steps.push(cur);
  }
  return steps;
}

export { abilityStatus, legalAttackTargets };
