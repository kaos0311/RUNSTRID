import { describe, expect, it } from "vitest";
import { applyAction, createBattle } from "../combat";
import { RULES } from "../data/config";
import { buildOpponentDeck } from "../deck";
import { simulate } from "../huginn";
import { chooseAction, observe, playerAggression, runAiTurn, updateMemory } from "../mimir";
import { bc, blankBattle, give } from "./helpers";

describe("MÍMIR fairness", () => {
  it("its view contains no opponent hand or deck contents", () => {
    const deck = buildOpponentDeck();
    const s = createBattle({ seed: 3, playerDeck: deck, aiDeck: deck, first: "player" });
    const v = observe(s, "ai");
    expect(Object.keys(v.foe).sort()).toEqual(["board", "deckCount", "handCount", "hearth"]);
    const json = JSON.stringify(v);
    for (const c of s.players.player.hand) expect(json).not.toContain(`"${c.uid}"`);
    for (const c of s.players.player.deck) expect(json).not.toContain(`"${c.uid}"`);
  });

  it("decisions do not change when only hidden player information changes", () => {
    const s1 = blankBattle(5);
    s1.active = "ai";
    give(s1, "ai", "norse_berserker");
    give(s1, "ai", "young_ivarr");
    const s2 = structuredClone(s1);
    give(s1, "player", "jotunn_warrior");
    give(s2, "player", "norse_seer");
    s2.players.player.deck = [...s2.players.player.deck].reverse();
    for (const d of ["novice", "warrior", "jarl"] as const)
      expect(chooseAction(observe(s1, "ai"), d)).toEqual(chooseAction(observe(s2, "ai"), d));
  });

  it("novice never uses activated abilities", () => {
    let s = blankBattle();
    s.active = "ai";
    const iv = give(s, "ai", "young_ivarr");
    s = applyAction(s, { type: "play", side: "ai", cardUid: iv.uid });
    s.active = "player";
    give(s, "player", "norse_seer");
    s = applyAction(s, { type: "play", side: "player", cardUid: s.players.player.hand[0].uid });
    s = applyAction(s, { type: "endTurn", side: "player" });
    const steps = runAiTurn(s, "ai", "novice");
    expect(steps.at(-1)!.log.some((l) => l.text.includes("Cunning Strike"))).toBe(false);
  });

  it("adapts only from public attack choices across battles", () => {
    let m = { observed_battles: 0, player_hearth_attacks: 0, player_unit_attacks: 0 };
    expect(playerAggression(m)).toBeNull();
    const s = blankBattle();
    s.attackStats.player = { hearth: 8, unit: 2 };
    m = updateMemory(updateMemory(m, s), s);
    expect(playerAggression(m)).toBeCloseTo(0.8);
  });
});

describe("HUGINN simulation", () => {
  it("AI-vs-AI battles always terminate within the turn limit", () => {
    for (const d of ["novice", "warrior", "jarl"] as const) {
      const r = simulate(15, 11, d);
      expect(r.firstPlayerWins + r.secondPlayerWins + r.draws).toBe(15);
      expect(r.maxTurns).toBeLessThanOrEqual(RULES.maxTurns);
    }
  });

  it("a full player-deck battle against MÍMIR is playable start to finish", () => {
    const deck = Array.from({ length: 30 }, (_, i) => bc(i % 2 ? "norse_shieldmaiden" : "young_ragnar", { copyId: `p${i}` }));
    let s = createBattle({ seed: 77, playerDeck: deck, aiDeck: buildOpponentDeck() });
    let guard = 0;
    while (!s.winner && guard++ < 200) s = runAiTurn(s, s.active, s.active === "ai" ? "jarl" : "warrior").at(-1)!;
    expect(s.winner).not.toBeNull();
    expect(Object.keys(s.copyStats)).toHaveLength(30);
  });
});
