import { describe, expect, it } from "vitest";
import { applyAction, createBattle, RuleError, unitAttack, unitHealth, type BattleState } from "../combat";
import { RULES } from "../data/config";
import { buildOpponentDeck } from "../deck";
import { bc, blankBattle, give } from "./helpers";

const play = (s: BattleState, side: "player" | "ai", uid: string) => applyAction(s, { type: "play", side, cardUid: uid });
const end = (s: BattleState) => applyAction(s, { type: "endTurn", side: s.active });

describe("battle setup", () => {
  it("uses provisional prototype settings", () => {
    const deck = buildOpponentDeck();
    expect(deck).toHaveLength(RULES.deckSize);
    const s = createBattle({ seed: 7, playerDeck: deck, aiDeck: deck, first: "player" });
    expect(s.players.player.hearth).toBe(25);
    expect(s.players.ai.hearth).toBe(25);
    expect(s.players.player.hand).toHaveLength(RULES.startingHand + 1); // opening hand + turn draw
    expect(s.players.ai.hand).toHaveLength(RULES.startingHand + RULES.secondPlayerBonusCards);
    expect(s.players.player.rune).toBe(1);
  });

  it("rejects decks that are not exactly 30 cards", () => {
    const deck = buildOpponentDeck().slice(0, 29);
    expect(() => createBattle({ seed: 1, playerDeck: deck, aiDeck: buildOpponentDeck() })).toThrow(RuleError);
  });

  it("is deterministic for a given seed", () => {
    const deck = buildOpponentDeck();
    const a = createBattle({ seed: 99, playerDeck: deck, aiDeck: deck });
    const b = createBattle({ seed: 99, playerDeck: deck, aiDeck: deck });
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    const a2 = end(a);
    const b2 = end(b);
    expect(JSON.stringify(a2)).toBe(JSON.stringify(b2));
  });
});

describe("deploying units", () => {
  it("spends Rune Power and does not mutate the input state", () => {
    const s = blankBattle();
    s.players.player.rune = 3;
    const c = give(s, "player", "norse_shieldmaiden");
    const before = JSON.stringify(s);
    const s2 = play(s, "player", c.uid);
    expect(JSON.stringify(s)).toBe(before);
    expect(s2.players.player.rune).toBe(1);
    expect(s2.players.player.board).toHaveLength(1);
  });

  it("rejects cards costing more than available Rune Power", () => {
    const s = blankBattle();
    s.players.player.rune = 5;
    const c = give(s, "player", "jotunn_warrior");
    expect(() => play(s, "player", c.uid)).toThrow(/Rune Power/);
  });

  it("enforces the five-unit battlefield", () => {
    let s = blankBattle();
    s.players.player.rune = 99;
    const cards = Array.from({ length: 6 }, () => give(s, "player", "norse_shieldmaiden"));
    for (const c of cards.slice(0, 5)) s = play(s, "player", c.uid);
    expect(s.players.player.board).toHaveLength(5);
    expect(() => play(s, "player", cards[5].uid)).toThrow(/full/);
  });

  it("rejects actions out of turn", () => {
    const s = blankBattle();
    const c = give(s, "ai", "norse_shieldmaiden");
    expect(() => play(s, "ai", c.uid)).toThrow(/not your turn/);
  });
});

describe("attacking", () => {
  it("units cannot attack the turn they deploy unless Swift", () => {
    let s = blankBattle();
    const a = give(s, "player", "norse_shieldmaiden");
    const b = give(s, "player", "norse_berserker");
    s = play(s, "player", a.uid);
    s = play(s, "player", b.uid);
    expect(() => applyAction(s, { type: "attack", side: "player", attackerUid: a.uid, target: { kind: "hearth" } })).toThrow(/cannot attack yet/);
    s = applyAction(s, { type: "attack", side: "player", attackerUid: b.uid, target: { kind: "hearth" } });
    expect(s.players.ai.hearth).toBe(25 - 3);
    expect(() => applyAction(s, { type: "attack", side: "player", attackerUid: b.uid, target: { kind: "hearth" } })).toThrow(/already attacked/);
  });

  it("Guard units must be attacked before the Hearth or other units", () => {
    let s = blankBattle();
    const g = give(s, "ai", "norse_shieldmaiden");
    const o = give(s, "ai", "norse_seer");
    s.active = "ai";
    s = play(s, "ai", g.uid);
    s = play(s, "ai", o.uid);
    s.active = "player";
    const b = give(s, "player", "norse_berserker");
    s = play(s, "player", b.uid);
    expect(() => applyAction(s, { type: "attack", side: "player", attackerUid: b.uid, target: { kind: "hearth" } })).toThrow(/Guard/);
    expect(() => applyAction(s, { type: "attack", side: "player", attackerUid: b.uid, target: { kind: "unit", uid: o.uid } })).toThrow(/Guard/);
    s = applyAction(s, { type: "attack", side: "player", attackerUid: b.uid, target: { kind: "unit", uid: g.uid } });
    // Shieldmaiden (1/3) takes 3 and falls; the Seer remains.
    expect(s.players.ai.board.map((u) => u.uid)).toEqual([o.uid]);
  });

  it("damage is exchanged and dead units leave the battlefield; kills are credited to the copy", () => {
    let s = blankBattle();
    const d = give(s, "ai", "norse_seer"); // 1/2
    s.active = "ai";
    s = play(s, "ai", d.uid);
    s.active = "player";
    const a = give(s, "player", "norse_berserker", { copyId: "copy-A" }); // 3/1 swift
    s = play(s, "player", a.uid);
    s = applyAction(s, { type: "attack", side: "player", attackerUid: a.uid, target: { kind: "unit", uid: d.uid } });
    expect(s.players.ai.board).toHaveLength(0);
    expect(s.players.player.board).toHaveLength(0); // took 1 retaliation with 1 health
    expect(s.copyStats["copy-A"].kills).toBe(1);
  });

  it("Ranged attackers take no retaliation", () => {
    let s = blankBattle();
    const d = give(s, "ai", "norse_shieldmaiden");
    s.active = "ai";
    s = play(s, "ai", d.uid);
    s.active = "player";
    const a = give(s, "player", "norse_archer");
    s = play(s, "player", a.uid);
    s = end(end(s));
    s = applyAction(s, { type: "attack", side: "player", attackerUid: a.uid, target: { kind: "unit", uid: d.uid } });
    expect(unitHealth(s.players.player.board[0])).toBe(1);
  });

  it("reducing a Hearth to 0 ends the battle", () => {
    let s = blankBattle();
    s.players.ai.hearth = 3;
    const b = give(s, "player", "norse_berserker");
    s = play(s, "player", b.uid);
    s = applyAction(s, { type: "attack", side: "player", attackerUid: b.uid, target: { kind: "hearth" } });
    expect(s.winner).toBe("player");
    expect(() => end(s)).toThrow(/over/);
  });
});

describe("cards, hand and deck limits", () => {
  it("burns cards drawn into a full hand of eight", () => {
    let s = blankBattle();
    for (let i = 0; i < 8; i++) give(s, "ai", "norse_seer");
    const deckBefore = s.players.ai.deck.length;
    s = end(s);
    expect(s.players.ai.hand).toHaveLength(RULES.maxHandSize);
    expect(s.players.ai.deck.length).toBe(deckBefore - 1);
    expect(s.log.some((l) => l.text.includes("Hand full"))).toBe(true);
  });

  it("applies escalating fatigue when the deck is empty", () => {
    let s = blankBattle();
    s.players.ai.deck = [];
    s = end(s);
    expect(s.players.ai.hearth).toBe(24);
    s = end(end(s));
    expect(s.players.ai.hearth).toBe(22);
  });

  it("Draugr returns once with 1 health", () => {
    let s = blankBattle();
    const d = give(s, "ai", "draugr");
    s.active = "ai";
    s = play(s, "ai", d.uid);
    s.active = "player";
    const j1 = give(s, "player", "norse_berserker");
    const j2 = give(s, "player", "norse_berserker");
    s = play(s, "player", j1.uid);
    s = play(s, "player", j2.uid);
    s = applyAction(s, { type: "attack", side: "player", attackerUid: j1.uid, target: { kind: "unit", uid: d.uid } });
    expect(s.players.ai.board).toHaveLength(1);
    expect(unitHealth(s.players.ai.board[0])).toBe(1);
    s = applyAction(s, { type: "attack", side: "player", attackerUid: j2.uid, target: { kind: "unit", uid: d.uid } });
    expect(s.players.ai.board).toHaveLength(0);
  });

  it("declares a draw at the turn limit", () => {
    let s = blankBattle();
    s.turn = RULES.maxTurns;
    s = end(s);
    expect(s.winner).toBe("draw");
  });
});

describe("activated abilities & cooldowns", () => {
  it("costs Rune Power, is once per turn, and respects its cooldown", () => {
    let s = blankBattle();
    const e = give(s, "ai", "jotunn_warrior");
    s.active = "ai";
    s = play(s, "ai", e.uid);
    s.active = "player";
    const iv = give(s, "player", "young_ivarr");
    s = play(s, "player", iv.uid);
    const rune = s.players.player.rune;
    s = applyAction(s, { type: "ability", side: "player", unitUid: iv.uid });
    expect(s.players.player.rune).toBe(rune - 2);
    expect(s.players.ai.board[0].damage).toBe(2);
    expect(() => applyAction(s, { type: "ability", side: "player", unitUid: iv.uid })).toThrow(/this turn/);
    s = end(end(s)); // next own turn: cooldown 2 -> 1
    expect(() => applyAction(s, { type: "ability", side: "player", unitUid: iv.uid })).toThrow(/Cooldown/);
    s = end(end(s)); // cooldown 1 -> 0
    s = applyAction(s, { type: "ability", side: "player", unitUid: iv.uid });
    expect(s.players.ai.board[0].damage).toBe(4);
  });

  it("Rally buffs only other allies", () => {
    let s = blankBattle();
    const a = give(s, "player", "norse_shieldmaiden");
    const r = give(s, "player", "young_ragnar");
    s = play(s, "player", a.uid);
    s = play(s, "player", r.uid);
    expect(unitAttack(s.players.player.board[0])).toBe(2);
    expect(unitAttack(s.players.player.board[1])).toBe(3);
  });
});

describe("unused helper sanity", () => {
  it("bc produces undeveloped cards", () => {
    expect(bc("draugr").level).toBe(1);
  });
});

describe("concede", () => {
  it("ends the battle for the opponent and grants no survival credit", () => {
    let s = blankBattle();
    const c = give(s, "player", "norse_shieldmaiden", { copyId: "copy-S" });
    s = play(s, "player", c.uid);
    s = applyAction(s, { type: "concede", side: "player" });
    expect(s.winner).toBe("ai");
    expect(s.copyStats["copy-S"].survived).toBe(0);
    expect(s.copyStats["copy-S"].played).toBe(1);
  });
});
