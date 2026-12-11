import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { resolveFormations, type FormationCandidate } from "../aett";
import { applyBattleOutcome, levelForXp, setCosmetic } from "../arfr";
import { createStarterSave } from "../collection";
import { applyAction, unitAttack, type BattleState } from "../combat";
import { CARD_DEFS } from "../data/cards";
import { DEVELOPMENT_RULES } from "../data/config";
import { ACCOMPLISHMENTS, GODS, SPECIALIZATIONS } from "../data/development";
import { configurationSignature, localRarity } from "../saga";
import type { CardCopy } from "../types";
import { blankBattle, give } from "./helpers";

const NOW = "2026-01-01T00:00:00.000Z";
const play = (s: BattleState, side: "player" | "ai", uid: string) => applyAction(s, { type: "play", side, cardUid: uid });
const L2 = { level: 2 };
const T3 = { level: 3, specialization: "vanguard", affiliation: "tyr" };

/** Let MÍMIR's side play a card out of turn order (test setup only). */
function aiPlays(s: BattleState, baseId: string): BattleState {
  const c = give(s, "ai", baseId);
  s.active = "ai";
  const n = play(s, "ai", c.uid);
  n.active = "player";
  return n;
}

describe("ÆTT integrity", () => {
  it("removing a formation member invalidates the combined bonus", () => {
    let s = blankBattle();
    const r = give(s, "player", "young_ragnar", L2);
    const l = give(s, "player", "young_lagertha", L2);
    s = play(s, "player", r.uid);
    s = play(s, "player", l.uid);
    const ragnar = () => s.players.player.board.find((u) => u.uid === r.uid)!;
    expect(ragnar().formationId).toBe("united_by_oath");
    expect(unitAttack(ragnar())).toBe(4);
    s.players.player.board.find((u) => u.uid === l.uid)!.damage = 3; // Lagertha at 1 health
    s = aiPlays(s, "young_sigurdr"); // on play: 1 damage to weakest enemy → Lagertha falls
    expect(s.players.player.board.some((u) => u.uid === l.uid)).toBe(false);
    expect(ragnar().formationId).toBeNull();
    expect(unitAttack(ragnar())).toBe(3);
  });

  it("re-forming a formation cannot reset an ability cooldown", () => {
    let s = blankBattle();
    s.players.player.rune = 30;
    const b1 = give(s, "player", "young_bjorn", L2);
    const iv = give(s, "player", "young_ivarr", L2);
    const b2 = give(s, "player", "young_bjorn", L2);
    s = aiPlays(s, "jotunn_warrior");
    s = play(s, "player", b1.uid);
    s = play(s, "player", iv.uid);
    s = applyAction(s, { type: "ability", side: "player", unitUid: iv.uid });
    const ivarr = () => s.players.player.board.find((u) => u.uid === iv.uid)!;
    expect(ivarr().cooldown).toBe(2);
    s.players.player.board.find((u) => u.uid === b1.uid)!.damage = 4; // Björn at 1 health
    s = aiPlays(s, "young_sigurdr");
    expect(ivarr().formationId).toBeNull();
    s = play(s, "player", b2.uid);
    expect(ivarr().formationId).toBe("strength_and_cunning");
    expect(ivarr().cooldown).toBe(2);
    expect(() => applyAction(s, { type: "ability", side: "player", unitUid: iv.uid })).toThrow(/this turn/);
  });

  it("unrelated fourth and fifth units cannot amplify an existing Trinity", () => {
    let s = blankBattle();
    s.players.player.rune = 30;
    for (const id of ["young_ragnar", "young_lagertha", "young_bjorn"]) s = play(s, "player", give(s, "player", id, T3).uid);
    const trio = () => s.players.player.board.slice(0, 3).map(unitAttack);
    const before = trio();
    s = play(s, "player", give(s, "player", "norse_shieldmaiden", T3).uid);
    s = play(s, "player", give(s, "player", "young_ivarr", T3).uid); // would pair with Björn, but Björn is taken
    expect(trio()).toEqual(before.map((a) => a)); // Rally only fires on Ragnar's own deployment
    const [sm, iv] = s.players.player.board.slice(3);
    expect(sm.formationId).toBeNull();
    expect(iv.formationId).toBeNull();
    expect(new Set(s.players.player.board.slice(0, 3).map((u) => u.formationId))).toEqual(new Set(["iron_bloodline"]));
  });

  it("individual abilities remain available inside a formation", () => {
    let s = blankBattle();
    s.players.player.rune = 30;
    s = aiPlays(s, "jotunn_warrior");
    for (const id of ["young_ragnar", "young_ivarr", "young_sigurdr"]) s = play(s, "player", give(s, "player", id, T3).uid);
    const iv = s.players.player.board[1];
    expect(iv.formationId).toBe("ravens_gambit");
    s = applyAction(s, { type: "ability", side: "player", unitUid: iv.uid });
    expect(s.log.some((l) => l.text.includes("Cunning Strike"))).toBe(true);
  });

  it("eligibility is per copy, not per card name", () => {
    let s = blankBattle();
    s = play(s, "player", give(s, "player", "young_ragnar", { level: 1 }).uid);
    s = play(s, "player", give(s, "player", "young_lagertha", L2).uid);
    expect(s.players.player.board.every((u) => u.formationId === null)).toBe(true);
  });

  it("a full battlefield yields at most two disjoint formations, none larger than three", () => {
    const ids = ["young_ragnar", "young_lagertha", "young_bjorn", "young_ubba", "young_hvitserkr"];
    const cands: FormationCandidate[] = ids.map((b, i) => ({ uid: `u${i}`, baseId: b, level: 3, specialization: "vanguard", affiliation: "thor" }));
    const active = resolveFormations(cands);
    expect(active.map((f) => f.formationId)).toEqual(["iron_bloodline", "brothers_in_arms"]);
    const members = active.flatMap((f) => f.memberUids);
    expect(new Set(members).size).toBe(members.length);
    expect(Math.max(...active.map((f) => f.memberUids.length))).toBeLessThanOrEqual(3);
  });

  it("each formation is active at most once per side; duplicate copies stay Individual", () => {
    const c = (uid: string, baseId: string): FormationCandidate => ({ uid, baseId, level: 2, specialization: null, affiliation: null });
    const active = resolveFormations([c("r1", "young_ragnar"), c("r2", "young_ragnar"), c("l1", "young_lagertha"), c("l2", "young_lagertha")]);
    expect(active.map((f) => f.formationId)).toEqual(["united_by_oath"]);
    expect(active[0].memberUids).toEqual(["r1", "l1"]);
  });
});

describe("ARFR / GUÐBAND integrity", () => {
  const save = createStarterSave(NOW);
  const r1 = save.cards[0];
  const stats = { played: 1, kills: 1, giantKills: 0, hearthDamage: 5, damageDealt: 6, survived: 1 };

  it("conceded battles award no XP, records or accomplishments (but count as a loss)", () => {
    const { save: next, reports } = applyBattleOutcome(save, { outcome: "loss", conceded: true, now: NOW, opponentLabel: "t", copyStats: { [r1.id]: stats } });
    expect(reports).toEqual([]);
    expect(next.cards).toEqual(save.cards);
    expect(next.profile.losses).toBe(1);
  });

  it("engine marks the conceding side; deploy-and-concede loops earn nothing", () => {
    let cur = save;
    for (let i = 0; i < 5; i++) {
      let s = blankBattle(100 + i);
      const c = give(s, "player", "norse_shieldmaiden", { copyId: r1.id });
      s = play(s, "player", c.uid);
      s = applyAction(s, { type: "concede", side: "player" });
      expect(s.concededBy).toBe("player");
      cur = applyBattleOutcome(cur, { outcome: "loss", conceded: s.concededBy === "player", now: NOW, opponentLabel: "t", copyStats: s.copyStats }).save;
    }
    expect(cur.cards[0].development.xp).toBe(0);
    expect(cur.profile.losses).toBe(5);
  });

  it("copies that were never deployed gain nothing (meaningful participation)", () => {
    const { reports } = applyBattleOutcome(save, { outcome: "win", now: NOW, opponentLabel: "t", copyStats: { [r1.id]: { ...stats, played: 0 } } });
    expect(reports).toEqual([]);
  });

  it("cumulative accomplishments award exactly at threshold and only once", () => {
    let cur = save;
    const half = { played: 1, kills: 0, giantKills: 0, hearthDamage: 5, damageDealt: 5, survived: 0 };
    cur = applyBattleOutcome(cur, { outcome: "loss", now: NOW, opponentLabel: "t", copyStats: { [r1.id]: half } }).save;
    expect(cur.cards[0].accomplishments.map((a) => a.id)).not.toContain("hearth_breaker");
    cur = applyBattleOutcome(cur, { outcome: "loss", now: NOW, opponentLabel: "t", copyStats: { [r1.id]: half } }).save;
    cur = applyBattleOutcome(cur, { outcome: "loss", now: NOW, opponentLabel: "t", copyStats: { [r1.id]: half } }).save;
    expect(cur.cards[0].accomplishments.filter((a) => a.id === "hearth_breaker")).toHaveLength(1);
    expect(cur.cards[1]).toEqual(save.cards[1]); // duplicate copy untouched
    expect(JSON.parse(JSON.stringify(cur))).toEqual(cur); // save/reload consistency
    expect(cur.cards[0].development.level).toBe(levelForXp(cur.cards[0].development.xp));
  });
});

describe("SAGA rarity signature", () => {
  const base = createStarterSave(NOW).cards[0];
  const with_ = (c: CardCopy, patch: Partial<CardCopy>) => ({ ...c, ...patch });

  it("ignores cosmetics, serials, ids, raw counters and XP within a level", () => {
    const sig = configurationSignature(base);
    const dev3: CardCopy = { ...base, development: { ...base.development, level: 3, xp: 60 } };
    expect(configurationSignature(setCosmetic(dev3, "silver", "frost"))).toBe(configurationSignature(dev3));
    expect(configurationSignature(with_(base, { serial: 999, id: "other" }))).toBe(sig);
    expect(configurationSignature(with_(base, { record: { ...base.record, damage_dealt: 77, kills: 0 } }))).toBe(sig);
    expect(configurationSignature(with_(base, { development: { ...base.development, xp: 24 } }))).toBe(sig);
    expect(configurationSignature(with_(base, { development: { ...base.development, xp: 25, level: 2 } }))).not.toBe(sig);
  });

  it("reports population, same-card and matching counts and is always scoped local", () => {
    const save = createStarterSave(NOW);
    const r = localRarity(save.cards[0], save.cards);
    expect(r).toEqual({ scope: "local", matching: 3, sameBase: 3, totalLocal: 40, share: 3 / 40, unique: false });
  });
});

describe("server constants stay in sync with engine data", () => {
  const py = readFileSync(new URL("../../../../backend/lib/game_constants.py", import.meta.url), "utf8");
  const list = (name: string) => JSON.parse(py.match(new RegExp(`^${name} = (\\[.*\\])$`, "m"))![1]);
  const num = (name: string) => Number(py.match(new RegExp(`^${name} = (\\d+)$`, "m"))![1]);

  it("matches thresholds, ids and accomplishment rules", () => {
    expect(list("LEVEL_THRESHOLDS")).toEqual([...DEVELOPMENT_RULES.levelThresholds]);
    expect(num("SPECIALIZATION_LEVEL")).toBe(DEVELOPMENT_RULES.specializationLevel);
    expect(num("AFFILIATION_LEVEL")).toBe(DEVELOPMENT_RULES.affiliationLevel);
    expect(num("SAGA_TITLE_LEVEL")).toBe(DEVELOPMENT_RULES.sagaTitleLevel);
    expect(list("BASE_IDS")).toEqual(Object.keys(CARD_DEFS));
    expect(list("SPECIALIZATION_IDS")).toEqual(Object.keys(SPECIALIZATIONS));
    expect(list("GOD_IDS")).toEqual(Object.keys(GODS));
    for (const a of ACCOMPLISHMENTS) expect(py).toContain(`"${a.id}": ("${a.stat}", ${a.threshold})`);
  });
});
