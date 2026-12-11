// HUGINN harness — headless, reproducible batch simulation over the real engine.
// Every number it reports comes from battles actually executed; nothing is estimated.
import { affiliationOptions, developedProfile } from "./arfr";
import {
  abilityStatus,
  applyAction,
  canAttackNow,
  createBattle,
  legalAttackTargets,
  RuleError,
  unitHealth,
  type Action,
  type BattleCardInput,
  type BattleState,
  type Side,
} from "./combat";
import { CARD_DEFS, CARD_LIST } from "./data/cards";
import { DEVELOPMENT_RULES, RULES } from "./data/config";
import { GODS } from "./data/development";
import { FORMATION_BY_ID } from "./data/formations";
import { buildOpponentDeck } from "./deck";
import { runAiTurn, type Difficulty } from "./mimir";
import { nextRandom } from "./rng";
import { createCardCopy } from "./collection";

export type Agent = Difficulty | "random";
export interface Contestant { label: string; deck: BattleCardInput[]; agent: Agent }
export interface MatchSpec { a: Contestant; b: Contestant; disableA?: boolean; disableB?: boolean }
export interface BatchSpec {
  id: string;
  group: string;
  label: string;
  games: number;
  seed: number;
  /** Mirrored: games come in pairs on the same seed with first player swapped. */
  mirrored: boolean;
  match: (i: number, rng: { rng: number }) => MatchSpec;
}

export interface CardStat { deployedGames: number; deployments: number; winsWhenDeployed: number }
export interface FormationStat { activeGames: number; winsWhenActive: number }
export interface BatchResult {
  id: string; group: string; label: string; seed: number; games: number; completed: number;
  winsA: number; winsB: number; draws: number; firstWins: number; secondWins: number;
  turns: { avg: number; median: number; max: number };
  stalledAtTurnLimit: number; actionCapHits: number;
  invalidStates: number; invalidSamples: string[];
  exceptions: number; exceptionSamples: string[];
  illegalAttemptsRejected: number;
  runeUtilization: number;
  netHearthDamage: { toA: number; toB: number };
  cards: Record<string, CardStat>;
  formations: Record<string, FormationStat>;
  ms: number;
}

// ---------- invariants ----------

export function checkInvariants(s: BattleState): string[] {
  const errs: string[] = [];
  const uids = new Set<string>();
  for (const side of ["player", "ai"] as Side[]) {
    const p = s.players[side];
    if (p.board.length > RULES.battlefieldSize) errs.push(`${side} board ${p.board.length} > ${RULES.battlefieldSize}`);
    if (p.hand.length > RULES.maxHandSize) errs.push(`${side} hand ${p.hand.length} > ${RULES.maxHandSize}`);
    if (p.rune < 0 || p.rune > p.runeMax + RULES.secondPlayerFirstTurnRune || p.runeMax > RULES.runeCap) errs.push(`${side} rune ${p.rune}/${p.runeMax}`);
    if (p.hearth > RULES.maxHearth) errs.push(`${side} hearth ${p.hearth} > max`);
    if (!s.winner && p.hearth <= 0) errs.push(`${side} hearth ${p.hearth} but no winner`);
    const groups = new Map<string, string[]>();
    for (const u of p.board) {
      if (unitHealth(u) <= 0) errs.push(`${side} dead unit on board ${u.baseId}`);
      if (u.cooldown < 0 || u.attacksLeft < 0 || u.attacksLeft > 1) errs.push(`${side} unit counters ${u.baseId}`);
      if (u.formationId) groups.set(u.formationId, [...(groups.get(u.formationId) ?? []), u.baseId]);
    }
    for (const [fid, members] of groups) {
      const def = FORMATION_BY_ID[fid];
      if (members.length > 3) errs.push(`${fid} has ${members.length} members`);
      if ([...members].sort().join() !== [...def.members].sort().join()) errs.push(`${fid} wrong members ${members.join("+")}`);
    }
    for (const c of [...p.deck, ...p.hand, ...p.board]) {
      if (uids.has(c.uid)) errs.push(`duplicate uid ${c.uid}`);
      uids.add(c.uid);
    }
  }
  return errs;
}

// ---------- random / chaos agent ----------

function pick<T>(r: { rng: number }, arr: T[]): T {
  return arr[Math.floor(nextRandom(r) * arr.length)];
}

function legalActions(s: BattleState, side: Side): Action[] {
  const p = s.players[side];
  const out: Action[] = [{ type: "endTurn", side }];
  if (p.board.length < RULES.battlefieldSize)
    for (const c of p.hand) if (CARD_DEFS[c.baseId].cost <= p.rune) out.push({ type: "play", side, cardUid: c.uid });
  for (const u of p.board) {
    if (canAttackNow(u)) for (const t of legalAttackTargets(s, u)) out.push({ type: "attack", side, attackerUid: u.uid, target: t });
    if (abilityStatus(s, u).usable) out.push({ type: "ability", side, unitUid: u.uid });
  }
  return out;
}

/** Random legal play, interleaved with deliberately unfiltered (often illegal) attempts. */
function runRandomTurn(s: BattleState, side: Side, r: { rng: number }, counters: { rejected: number }): BattleState[] {
  const steps: BattleState[] = [];
  let cur = s;
  for (let i = 0; i < 40 && !cur.winner && cur.active === side; i++) {
    if (nextRandom(r) < 0.25) {
      const p = cur.players[side];
      const foe = cur.players[side === "player" ? "ai" : "player"];
      const any: Action[] = [
        ...p.hand.map((c) => ({ type: "play", side, cardUid: c.uid }) as Action),
        ...p.board.flatMap((u) => [
          { type: "ability", side, unitUid: u.uid } as Action,
          { type: "attack", side, attackerUid: u.uid, target: { kind: "hearth" } } as Action,
          ...foe.board.map((d) => ({ type: "attack", side, attackerUid: u.uid, target: { kind: "unit", uid: d.uid } }) as Action),
        ]),
        { type: "play", side, cardUid: "nonexistent" },
      ];
      try {
        cur = applyAction(cur, pick(r, any));
        steps.push(cur);
      } catch (e) {
        if (!(e instanceof RuleError)) throw e;
        counters.rejected++;
      }
      continue;
    }
    const acts = legalActions(cur, side);
    const a = acts.length > 1 && nextRandom(r) < 0.85 ? pick(r, acts.slice(1)) : acts[0];
    cur = applyAction(cur, a);
    steps.push(cur);
  }
  if (!cur.winner && cur.active === side) {
    cur = applyAction(cur, { type: "endTurn", side });
    steps.push(cur);
  }
  return steps;
}

// ---------- batch runner ----------

const median = (xs: number[]) => {
  if (!xs.length) return 0;
  const a = [...xs].sort((x, y) => x - y);
  const m = a.length >> 1;
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
};

export function runBatch(spec: BatchSpec): BatchResult {
  const t0 = performance.now();
  const res: BatchResult = {
    id: spec.id, group: spec.group, label: spec.label, seed: spec.seed, games: spec.games, completed: 0,
    winsA: 0, winsB: 0, draws: 0, firstWins: 0, secondWins: 0, turns: { avg: 0, median: 0, max: 0 },
    stalledAtTurnLimit: 0, actionCapHits: 0, invalidStates: 0, invalidSamples: [], exceptions: 0, exceptionSamples: [],
    illegalAttemptsRejected: 0, runeUtilization: 0, netHearthDamage: { toA: 0, toB: 0 }, cards: {}, formations: {}, ms: 0,
  };
  const turnList: number[] = [];
  let runeSpent = 0;
  let runeAvail = 0;
  const counters = { rejected: 0 };
  const rng = { rng: spec.seed | 0 || 1 };
  let match = spec.match(0, rng);

  for (let g = 0; g < spec.games; g++) {
    const pair = spec.mirrored ? g >> 1 : g;
    if (!spec.mirrored || g % 2 === 0) match = spec.match(pair, rng);
    const seed = (spec.seed * 31 + pair * 7919) | 0;
    const first: Side = spec.mirrored ? (g % 2 === 0 ? "player" : "ai") : nextRandom(rng) < 0.5 ? "player" : "ai";
    const agents: Record<Side, Agent> = { player: match.a.agent, ai: match.b.agent };
    const disabled: Side[] = [...(match.disableA ? ["player" as Side] : []), ...(match.disableB ? ["ai" as Side] : [])];
    const seen: Record<Side, Map<string, string>> = { player: new Map(), ai: new Map() };
    const formSeen: Record<Side, Set<string>> = { player: new Set(), ai: new Set() };
    try {
      let s = createBattle({ seed, playerDeck: match.a.deck, aiDeck: match.b.deck, first, disableFormationsFor: disabled });
      let guard = 0;
      while (!s.winner) {
        if (++guard > RULES.maxTurns + 5) throw new Error("battle exceeded turn limit without resolving");
        const side = s.active;
        const avail = s.players[side].rune;
        const agent = agents[side];
        const steps = agent === "random" ? runRandomTurn(s, side, rng, counters) : runAiTurn(s, side, agent);
        if (steps.length > 40) res.actionCapHits++;
        for (const st of steps) {
          const errs = checkInvariants(st);
          if (errs.length) {
            res.invalidStates++;
            if (res.invalidSamples.length < 5) res.invalidSamples.push(`seed ${seed} T${st.turn}: ${errs.join("; ")}`);
          }
          for (const sd of ["player", "ai"] as Side[]) {
            for (const u of st.players[sd].board) seen[sd].set(u.uid, u.baseId);
            for (const u of st.players[sd].board) if (u.formationId) formSeen[sd].add(u.formationId);
          }
        }
        const pre = [...steps].reverse().find((st) => st.active === side) ?? s;
        runeAvail += avail;
        runeSpent += avail - pre.players[side].rune;
        s = steps[steps.length - 1];
      }
      res.completed++;
      turnList.push(s.turn);
      if (s.winner === "draw") {
        res.draws++;
        if (s.turn >= RULES.maxTurns) res.stalledAtTurnLimit++;
      } else {
        if (s.winner === "player") res.winsA++;
        else res.winsB++;
        if (s.winner === s.first) res.firstWins++;
        else res.secondWins++;
      }
      res.netHearthDamage.toA += RULES.startingHearth - s.players.player.hearth;
      res.netHearthDamage.toB += RULES.startingHearth - s.players.ai.hearth;
      for (const sd of ["player", "ai"] as Side[]) {
        const won = s.winner === sd;
        const perBase = new Map<string, number>();
        for (const b of seen[sd].values()) perBase.set(b, (perBase.get(b) ?? 0) + 1);
        for (const [b, n] of perBase) {
          const c = (res.cards[b] ??= { deployedGames: 0, deployments: 0, winsWhenDeployed: 0 });
          c.deployedGames++;
          c.deployments += n;
          if (won) c.winsWhenDeployed++;
        }
        for (const f of formSeen[sd]) {
          const fs = (res.formations[f] ??= { activeGames: 0, winsWhenActive: 0 });
          fs.activeGames++;
          if (won) fs.winsWhenActive++;
        }
      }
    } catch (e) {
      res.exceptions++;
      if (res.exceptionSamples.length < 5) res.exceptionSamples.push(`seed ${seed}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  res.turns = { avg: turnList.reduce((a, b) => a + b, 0) / (turnList.length || 1), median: median(turnList), max: Math.max(0, ...turnList) };
  res.runeUtilization = runeAvail ? runeSpent / runeAvail : 0;
  res.netHearthDamage = { toA: res.netHearthDamage.toA / (res.completed || 1), toB: res.netHearthDamage.toB / (res.completed || 1) };
  res.illegalAttemptsRejected = counters.rejected;
  res.ms = Math.round(performance.now() - t0);
  return res;
}

// ---------- deck fixtures ----------

const undeveloped = (baseId: string): BattleCardInput => ({ copyId: null, baseId, level: 1, specialization: null, affiliation: null });

/** The 30-card "Starter Warband" composition (first 30 starter serials). */
export function starterWarband(): BattleCardInput[] {
  const ids = ["young_ragnar", "young_lagertha", "young_bjorn", "young_ivarr", "young_ubba", "young_hvitserkr", "young_sigurdr"];
  return [...ids.flatMap((b) => [b, b, b]), "norse_shieldmaiden", "norse_shieldmaiden", "norse_shieldmaiden", "norse_berserker", "norse_berserker", "norse_spearman", "norse_spearman", "norse_archer", "norse_archer"].map(undeveloped);
}

/** Apply a legal development to every card. Falls back to the other spec/god if a choice is invalid. */
export function developDeck(deck: BattleCardInput[], level: number, specPref: string | null, godPref: string | null, namedOnly = false): BattleCardInput[] {
  return deck.map((c) => {
    if (namedOnly && CARD_DEFS[c.baseId].group !== "named") return c;
    const specs = CARD_DEFS[c.baseId].specializations;
    const spec = level >= DEVELOPMENT_RULES.specializationLevel && specPref ? (specs.includes(specPref) ? specPref : specs[0]) : null;
    let god = level >= DEVELOPMENT_RULES.affiliationLevel ? godPref : null;
    if (god && !developedProfile(c.baseId, spec, god).valid) {
      const pantheon = GODS[god].pantheon;
      const copy = { ...createCardCopy(c.baseId, 1, "x"), development: { xp: 0, level, specialization: spec, affiliation: null, saga_title: null } };
      god = affiliationOptions(copy).find((o) => o.allowed && o.god.pantheon === pantheon)?.god.id ?? null;
    }
    return { ...c, level, specialization: spec, affiliation: god };
  });
}

export function randomDeck(r: { rng: number }, developed: boolean): BattleCardInput[] {
  const counts: Record<string, number> = {};
  const out: BattleCardInput[] = [];
  while (out.length < RULES.deckSize) {
    const d = pick(r, CARD_LIST);
    if ((counts[d.id] ?? 0) >= RULES.maxCopiesPerBaseInDeck) continue;
    counts[d.id] = (counts[d.id] ?? 0) + 1;
    if (!developed) { out.push(undeveloped(d.id)); continue; }
    const level = 1 + Math.floor(nextRandom(r) * 5);
    const spec = level >= 2 ? pick(r, d.specializations) : null;
    const godId = level >= 3 ? pick(r, Object.keys(GODS)) : null;
    const ok = developedProfile(d.id, spec, godId).valid;
    out.push({ copyId: null, baseId: d.id, level, specialization: ok ? spec : null, affiliation: ok ? godId : null });
  }
  return out;
}

export { buildOpponentDeck };
