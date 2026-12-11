import { afterEach, describe, expect, it } from "vitest";
import { applyAction, createBattle } from "../combat";
import { RULES } from "../data/config";
import { starterWarband } from "../harness";

// M1B experimental levers: default OFF (baseline preserved), and behave as specified when switched on.
const R = RULES as unknown as Record<string, number | boolean>;
const saved = { ...R };
afterEach(() => Object.assign(R, saved));
const battle = () => createBattle({ seed: 7, playerDeck: starterWarband(), aiDeck: starterWarband(), first: "player" });

describe("M1B experimental rule levers", () => {
  it("M1C defaults: second player +1 first-turn Rune Power; skip-draw and Fimbulwinter off", () => {
    expect(RULES.firstPlayerSkipsFirstDraw).toBe(false);
    expect(RULES.secondPlayerFirstTurnRune).toBe(1);
    expect(RULES.suddenDeathFromTurn).toBe(0);
    const s = battle();
    expect(s.players.player.hand.length).toBe(RULES.startingHand + 1);
    expect(s.players.player.rune).toBe(s.players.player.runeMax); // first player gets no bonus
    expect(s.players.player.hearth).toBe(RULES.startingHearth);
    const t2 = applyAction(s, { type: "endTurn", side: "player" });
    expect(t2.players.ai.rune).toBe(t2.players.ai.runeMax + 1);
  });

  it("first player can skip the opening draw", () => {
    R.firstPlayerSkipsFirstDraw = true;
    const s = battle();
    expect(s.players.player.hand.length).toBe(RULES.startingHand);
    const t3 = applyAction(applyAction(s, { type: "endTurn", side: "player" }), { type: "endTurn", side: "ai" });
    expect(t3.players.player.hand.length).toBe(RULES.startingHand + 1); // later draws are unaffected
  });

  it("second player's bonus Rune Power applies to their first turn only", () => {
    R.secondPlayerFirstTurnRune = 1;
    const t2 = applyAction(battle(), { type: "endTurn", side: "player" });
    expect(t2.players.ai.runeMax).toBe(1);
    expect(t2.players.ai.rune).toBe(2);
    const t4 = applyAction(applyAction(t2, { type: "endTurn", side: "ai" }), { type: "endTurn", side: "player" });
    expect(t4.players.ai.rune).toBe(t4.players.ai.runeMax);
    expect(t4.players.player.rune).toBeLessThanOrEqual(t4.players.player.runeMax);
  });

  it("Fimbulwinter anti-stall hits both Hearths simultaneously at each round start, escalating", () => {
    R.suddenDeathFromTurn = 1;
    const s = battle();
    expect([s.players.player.hearth, s.players.ai.hearth]).toEqual([RULES.startingHearth - 1, RULES.startingHearth - 1]);
    const t2 = applyAction(s, { type: "endTurn", side: "player" });
    expect(t2.players.ai.hearth).toBe(RULES.startingHearth - 1); // no damage on the second player's turn
    const t3 = applyAction(t2, { type: "endTurn", side: "ai" });
    expect([t3.players.player.hearth, t3.players.ai.hearth]).toEqual([RULES.startingHearth - 3, RULES.startingHearth - 3]);
  });
});
