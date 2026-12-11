// Modular, deterministic turn-based combat engine. No UI, no I/O. State is plain serialisable data;
// applyAction never mutates its input (it works on a structuredClone).
import { resolveFormations } from "./aett";
import { developedProfile, type CopyBattleStats } from "./arfr";
import { CARD_DEFS } from "./data/cards";
import { RULES } from "./data/config";
import { FORMATION_BY_ID } from "./data/formations";
import { nextRandom, shuffleInPlace } from "./rng";
import type { Effect, Keyword, TargetRule } from "./types";

export type Side = "player" | "ai";
export const otherSide = (s: Side): Side => (s === "player" ? "ai" : "player");

export interface BattleCardInput {
  copyId: string | null;
  baseId: string;
  level: number;
  specialization: string | null;
  affiliation: string | null;
}

export interface BattleCard extends BattleCardInput {
  uid: string;
}

export interface Unit extends BattleCard {
  owner: Side;
  baseAttack: number;
  baseHealth: number;
  baseKeywords: Keyword[];
  buffAttack: number;
  buffHealth: number;
  damage: number;
  exhausted: boolean;
  attacksLeft: number;
  cooldown: number;
  abilityUsed: boolean;
  revived: boolean;
  formationId: string | null;
}

export interface PlayerState {
  side: Side;
  hearth: number;
  runeMax: number;
  rune: number;
  deck: BattleCard[];
  hand: BattleCard[];
  board: Unit[];
  fatigue: number;
}

export interface LogEntry {
  turn: number;
  side: Side | null;
  text: string;
}

export interface BattleState {
  seed: number;
  rng: number;
  turn: number;
  active: Side;
  first: Side;
  winner: Side | "draw" | null;
  players: Record<Side, PlayerState>;
  log: LogEntry[];
  uidSeq: number;
  copyStats: Record<string, CopyBattleStats>;
  attackStats: Record<Side, { hearth: number; unit: number }>;
  /** Side that conceded, if any. Conceded battles award no development (see ARFR). */
  concededBy: Side | null;
  /** Simulation/test-only control: sides whose formations never resolve (controlled HUGINN comparisons). */
  formationsDisabled: Side[];
}

export type AttackTarget = { kind: "hearth" } | { kind: "unit"; uid: string };

export type Action =
  | { type: "play"; side: Side; cardUid: string }
  | { type: "attack"; side: Side; attackerUid: string; target: AttackTarget }
  | { type: "ability"; side: Side; unitUid: string }
  | { type: "endTurn"; side: Side }
  | { type: "concede"; side: Side };

export class RuleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RuleError";
  }
}

// ---------- derived unit values ----------

export function unitAttack(u: Unit): number {
  const f = u.formationId ? FORMATION_BY_ID[u.formationId] : null;
  return Math.max(0, u.baseAttack + u.buffAttack + (f?.bonus.attack ?? 0));
}
export const unitMaxHealth = (u: Unit) => u.baseHealth + u.buffHealth;
export const unitHealth = (u: Unit) => unitMaxHealth(u) - u.damage;
export function unitKeywords(u: Unit): Keyword[] {
  const f = u.formationId ? FORMATION_BY_ID[u.formationId] : null;
  return [...new Set([...u.baseKeywords, ...(f?.bonus.keywords ?? [])])];
}
export const hasKeyword = (u: Unit, k: Keyword) => unitKeywords(u).includes(k);
export function canAttackNow(u: Unit): boolean {
  return !u.exhausted && u.attacksLeft > 0 && unitAttack(u) > 0;
}
export function abilityStatus(s: BattleState, u: Unit): { usable: boolean; reason: string | null } {
  const ab = CARD_DEFS[u.baseId].active;
  if (!ab) return { usable: false, reason: "No active ability" };
  if (u.abilityUsed) return { usable: false, reason: "Already used this turn" };
  if (u.cooldown > 0) return { usable: false, reason: `Cooldown: ${u.cooldown} turn(s)` };
  if (s.players[u.owner].rune < ab.cost) return { usable: false, reason: "Not enough Rune Power" };
  return { usable: true, reason: null };
}

// ---------- setup ----------

function emptyStats(): CopyBattleStats {
  return { played: 0, kills: 0, giantKills: 0, hearthDamage: 0, damageDealt: 0, survived: 0 };
}

function log(s: BattleState, side: Side | null, text: string) {
  s.log.push({ turn: s.turn, side, text });
}

const cardName = (baseId: string) => CARD_DEFS[baseId].name;

export interface CreateBattleOptions {
  seed: number;
  playerDeck: BattleCardInput[];
  aiDeck: BattleCardInput[];
  /** Tests only: skip the exact deck-size requirement. */
  allowAnyDeckSize?: boolean;
  /** Tests only: force who goes first. */
  first?: Side;
  /** HUGINN only: disable ÆTT formations for these sides (controlled comparisons). */
  disableFormationsFor?: Side[];
}

export function createBattle(o: CreateBattleOptions): BattleState {
  if (!o.allowAnyDeckSize && (o.playerDeck.length !== RULES.deckSize || o.aiDeck.length !== RULES.deckSize))
    throw new RuleError(`Both decks must contain exactly ${RULES.deckSize} cards.`);
  const s: BattleState = {
    seed: o.seed,
    rng: o.seed | 0 || 1,
    turn: 0,
    active: "player",
    first: "player",
    winner: null,
    players: {
      player: { side: "player", hearth: RULES.startingHearth, runeMax: 0, rune: 0, deck: [], hand: [], board: [], fatigue: 0 },
      ai: { side: "ai", hearth: RULES.startingHearth, runeMax: 0, rune: 0, deck: [], hand: [], board: [], fatigue: 0 },
    },
    log: [],
    uidSeq: 0,
    copyStats: {},
    attackStats: { player: { hearth: 0, unit: 0 }, ai: { hearth: 0, unit: 0 } },
    concededBy: null,
    formationsDisabled: [...(o.disableFormationsFor ?? [])],
  };
  for (const side of ["player", "ai"] as Side[]) {
    const src = side === "player" ? o.playerDeck : o.aiDeck;
    s.players[side].deck = src.map((c) => ({ ...c, uid: `c${++s.uidSeq}` }));
    for (const c of src) if (c.copyId) s.copyStats[c.copyId] = emptyStats();
    shuffleInPlace(s, s.players[side].deck);
  }
  const first: Side = o.first ?? (nextRandom(s) < 0.5 ? "player" : "ai");
  s.first = first;
  for (let i = 0; i < RULES.startingHand; i++) drawCard(s, first);
  for (let i = 0; i < RULES.startingHand + RULES.secondPlayerBonusCards; i++) drawCard(s, otherSide(first));
  log(s, null, `${first === "player" ? "You" : "MÍMIR"} will act first.`);
  startTurn(s, first);
  return s;
}

// ---------- internals ----------

function drawCard(s: BattleState, side: Side) {
  const p = s.players[side];
  const card = p.deck.shift();
  if (!card) {
    p.fatigue += 1;
    p.hearth -= p.fatigue;
    log(s, side, `Deck empty — fatigue deals ${p.fatigue} to the Hearth.`);
    return;
  }
  if (p.hand.length >= RULES.maxHandSize) {
    log(s, side, `Hand full — ${cardName(card.baseId)} is lost.`);
    return;
  }
  p.hand.push(card);
}

function makeUnit(card: BattleCard, owner: Side): Unit {
  const prof = developedProfile(card.baseId, card.specialization, card.affiliation);
  return {
    ...card,
    owner,
    baseAttack: prof.attack,
    baseHealth: prof.health,
    baseKeywords: prof.keywords,
    buffAttack: 0,
    buffHealth: 0,
    damage: 0,
    exhausted: !prof.keywords.includes("swift"),
    attacksLeft: 1,
    cooldown: 0,
    abilityUsed: false,
    revived: false,
    formationId: null,
  };
}

function refreshFormations(s: BattleState) {
  for (const side of ["player", "ai"] as Side[]) {
    const board = s.players[side].board;
    const active = s.formationsDisabled.includes(side) ? [] : resolveFormations(board.map((u) => ({ uid: u.uid, baseId: u.baseId, level: u.level, specialization: u.specialization, affiliation: u.affiliation })));
    const map = new Map<string, string>();
    for (const f of active) for (const uid of f.memberUids) map.set(uid, f.formationId);
    for (const u of board) {
      const next = map.get(u.uid) ?? null;
      if (next && next !== u.formationId) log(s, side, `${FORMATION_BY_ID[next].name} formed (${cardName(u.baseId)}).`);
      u.formationId = next;
    }
  }
}

function stat(s: BattleState, copyId: string | null): CopyBattleStats | null {
  return copyId ? (s.copyStats[copyId] ??= emptyStats()) : null;
}

function damageUnit(s: BattleState, source: Unit | null, target: Unit, amount: number) {
  if (amount <= 0) return;
  const before = unitHealth(target);
  target.damage += amount;
  const st = stat(s, source?.copyId ?? null);
  if (st && source) {
    st.damageDealt += amount;
    if (before > 0 && unitHealth(target) <= 0) {
      st.kills += 1;
      if (CARD_DEFS[target.baseId].cost > CARD_DEFS[source.baseId].cost) st.giantKills += 1;
    }
  }
}

function damageHearth(s: BattleState, source: Unit | null, side: Side, amount: number) {
  if (amount <= 0) return;
  s.players[side].hearth -= amount;
  const st = stat(s, source?.copyId ?? null);
  if (st) {
    st.hearthDamage += amount;
    st.damageDealt += amount;
  }
}

function alive(units: Unit[]) {
  return units.filter((u) => unitHealth(u) > 0);
}

function selectTargets(s: BattleState, source: Unit, rule: TargetRule | undefined): Unit[] {
  const mine = s.players[source.owner].board;
  const foes = alive(s.players[otherSide(source.owner)].board);
  switch (rule) {
    case "self":
      return mine.includes(source) ? [source] : [];
    case "otherAllies":
      return alive(mine).filter((u) => u.uid !== source.uid);
    case "allAllies":
      return alive(mine);
    case "allEnemies":
      return foes;
    case "weakestEnemy":
      return foes.length ? [foes.reduce((a, b) => (unitHealth(b) < unitHealth(a) ? b : a))] : [];
    case "strongestEnemy":
      return foes.length ? [foes.reduce((a, b) => (unitAttack(b) > unitAttack(a) ? b : a))] : [];
    default:
      return [];
  }
}

function runEffects(s: BattleState, source: Unit, effects: Effect[] | undefined) {
  for (const e of effects ?? []) {
    const side = source.owner;
    const amt = e.amount ?? 0;
    if (e.kind === "damage") {
      if (e.target === "enemyHearth") damageHearth(s, source, otherSide(side), amt);
      else for (const t of selectTargets(s, source, e.target)) damageUnit(s, source, t, amt);
    } else if (e.kind === "heal") {
      if (e.target === "ownHearth") s.players[side].hearth = Math.min(RULES.maxHearth, s.players[side].hearth + amt);
      else for (const t of selectTargets(s, source, e.target)) t.damage = Math.max(0, t.damage - amt);
    } else if (e.kind === "buff") {
      for (const t of selectTargets(s, source, e.target)) {
        t.buffAttack += e.attack ?? 0;
        t.buffHealth += e.health ?? 0;
      }
    } else if (e.kind === "draw") {
      for (let i = 0; i < amt; i++) drawCard(s, side);
    }
    // "revive" is resolved by resolveDeaths only.
  }
}

/** Remove dead units. Bounded loop: onDeath effects cannot chain indefinitely. */
function resolveDeaths(s: BattleState) {
  for (let pass = 0; pass < 10; pass++) {
    let any = false;
    for (const side of ["player", "ai"] as Side[]) {
      const p = s.players[side];
      for (const u of [...p.board]) {
        if (unitHealth(u) > 0) continue;
        any = true;
        const def = CARD_DEFS[u.baseId];
        if (def.onDeath?.some((e) => e.kind === "revive") && !u.revived) {
          u.revived = true;
          u.buffHealth = 0;
          u.damage = u.baseHealth - 1;
          log(s, side, `${def.name} rises again with 1 health.`);
          continue;
        }
        p.board = p.board.filter((x) => x.uid !== u.uid);
        log(s, side, `${def.name} falls.`);
        runEffects(s, u, def.onDeath?.filter((e) => e.kind !== "revive"));
      }
    }
    if (!any) break;
  }
  refreshFormations(s);
}

function checkWinner(s: BattleState) {
  if (s.winner) return;
  const p = s.players.player.hearth <= 0;
  const a = s.players.ai.hearth <= 0;
  if (p && a) s.winner = "draw";
  else if (p) s.winner = "ai";
  else if (a) s.winner = "player";
  if (s.winner) finalize(s);
}

/** Conceding forfeits survival credit so battles cannot be farmed for accomplishments. */
function finalize(s: BattleState, conceded = false) {
  for (const u of conceded ? [] : s.players.player.board) {
    const st = stat(s, u.copyId);
    if (st) st.survived = 1;
  }
  log(s, null, s.winner === "draw" ? "The battle ends in a draw." : s.winner === "player" ? "Victory!" : "Defeat.");
}

/** Fimbulwinter frost for a round starting on this turn (first-player turns are odd): 0 when off or not yet active.
 *  Begins with the first round starting on or after RULES.suddenDeathFromTurn, then rises by 1 per round. */
export function fimbulwinterDamage(turn: number): number {
  const from = RULES.suddenDeathFromTurn;
  if (from <= 0 || turn % 2 === 0) return 0;
  const first = from % 2 === 1 ? from : from + 1;
  return turn >= first ? (turn - first) / 2 + 1 : 0;
}

function startTurn(s: BattleState, side: Side) {
  s.turn += 1;
  s.active = side;
  const p = s.players[side];
  p.runeMax = Math.min(RULES.runeCap, p.runeMax + 1);
  const opening = side !== s.first && s.turn === 2 ? RULES.secondPlayerFirstTurnRune : 0;
  p.rune = p.runeMax + opening;
  if (opening > 0) log(s, side, `Second-player compensation: +${opening} Rune Power this turn only.`);
  for (const u of p.board) {
    u.exhausted = false;
    u.attacksLeft = 1;
    u.abilityUsed = false;
    u.cooldown = Math.max(0, u.cooldown - 1);
  }
  if (!(RULES.firstPlayerSkipsFirstDraw && s.turn === 1)) drawCard(s, side);
  if (RULES.suddenDeathFromTurn > 0 && s.turn === Math.max(1, RULES.suddenDeathFromTurn - RULES.suddenDeathWarningTurns))
    log(s, null, `Fimbulwinter approaches: from turn ${RULES.suddenDeathFromTurn}, both Hearths suffer rising frost damage at the start of every round.`);
  const fw = fimbulwinterDamage(s.turn);
  if (fw > 0 && side === s.first) {
    // Round-based and simultaneous: both Hearths take the same damage at the start of each round, so
    // neither seat is hit first. If both fall, checkWinner declares a draw.
    damageHearth(s, null, "player", fw);
    damageHearth(s, null, "ai", fw);
    log(s, null, `Fimbulwinter — both Hearths suffer ${fw} damage.`);
  }
  for (const u of [...p.board]) runEffects(s, u, CARD_DEFS[u.baseId].turnStart);
  resolveDeaths(s);
  checkWinner(s);
}

// ---------- public API ----------

export function legalAttackTargets(s: BattleState, attacker: Unit): AttackTarget[] {
  const foes = s.players[otherSide(attacker.owner)].board;
  const guards = foes.filter((u) => hasKeyword(u, "guard"));
  if (guards.length) return guards.map((g) => ({ kind: "unit", uid: g.uid }));
  return [{ kind: "hearth" }, ...foes.map((u) => ({ kind: "unit" as const, uid: u.uid }))];
}

export function applyAction(state: BattleState, action: Action): BattleState {
  if (state.winner) throw new RuleError("The battle is over.");
  if (action.type !== "concede" && action.side !== state.active) throw new RuleError("It is not your turn.");
  const s = structuredClone(state);
  const side = action.side;
  const p = s.players[side];
  const foe = s.players[otherSide(side)];

  switch (action.type) {
    case "play": {
      const idx = p.hand.findIndex((c) => c.uid === action.cardUid);
      if (idx < 0) throw new RuleError("That card is not in your hand.");
      const card = p.hand[idx];
      const def = CARD_DEFS[card.baseId];
      if (def.cost > p.rune) throw new RuleError("Not enough Rune Power.");
      if (p.board.length >= RULES.battlefieldSize) throw new RuleError(`Battlefield is full (${RULES.battlefieldSize} units).`);
      p.rune -= def.cost;
      p.hand.splice(idx, 1);
      const unit = makeUnit(card, side);
      p.board.push(unit);
      const st = stat(s, unit.copyId);
      if (st) st.played += 1;
      log(s, side, `Played ${def.name}.`);
      refreshFormations(s);
      runEffects(s, unit, def.onPlay);
      resolveDeaths(s);
      break;
    }
    case "attack": {
      const u = p.board.find((x) => x.uid === action.attackerUid);
      if (!u) throw new RuleError("Attacker not found.");
      if (u.exhausted) throw new RuleError("This unit was deployed this turn and cannot attack yet.");
      if (u.attacksLeft <= 0) throw new RuleError("This unit has already attacked.");
      const atk = unitAttack(u);
      if (atk <= 0) throw new RuleError("This unit has no attack.");
      const legal = legalAttackTargets(s, u);
      const t = action.target;
      const ok = legal.some((l) => l.kind === t.kind && (l.kind === "hearth" || (t.kind === "unit" && l.uid === t.uid)));
      if (!ok) throw new RuleError(foe.board.some((x) => hasKeyword(x, "guard")) ? "A Guard unit must be attacked first." : "Invalid target.");
      u.attacksLeft -= 1;
      if (t.kind === "hearth") {
        damageHearth(s, u, otherSide(side), atk);
        s.attackStats[side].hearth += 1;
        log(s, side, `${cardName(u.baseId)} strikes the Hearth for ${atk}.`);
      } else {
        const d = foe.board.find((x) => x.uid === t.uid)!;
        const back = hasKeyword(u, "ranged") ? 0 : unitAttack(d);
        damageUnit(s, u, d, atk);
        damageUnit(s, d, u, back);
        s.attackStats[side].unit += 1;
        log(s, side, `${cardName(u.baseId)} attacks ${cardName(d.baseId)} (${atk} / ${back}).`);
      }
      resolveDeaths(s);
      break;
    }
    case "ability": {
      const u = p.board.find((x) => x.uid === action.unitUid);
      if (!u) throw new RuleError("Unit not found.");
      const status = abilityStatus(s, u);
      if (!status.usable) throw new RuleError(status.reason ?? "Ability unavailable.");
      const ab = CARD_DEFS[u.baseId].active!;
      p.rune -= ab.cost;
      u.cooldown = ab.cooldown;
      u.abilityUsed = true;
      log(s, side, `${cardName(u.baseId)} uses ${ab.name}.`);
      runEffects(s, u, ab.effects);
      resolveDeaths(s);
      break;
    }
    case "endTurn": {
      log(s, side, "Ends turn.");
      if (s.turn >= RULES.maxTurns) {
        s.winner = "draw";
        finalize(s);
        break;
      }
      startTurn(s, otherSide(side));
      break;
    }
    case "concede": {
      log(s, side, "Concedes the battle.");
      s.winner = otherSide(side);
      s.concededBy = side;
      finalize(s, true);
      break;
    }
  }
  checkWinner(s);
  return s;
}
