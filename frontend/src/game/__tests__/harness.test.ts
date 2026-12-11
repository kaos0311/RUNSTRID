import { describe, expect, it } from "vitest";
import { buildOpponentDeck, checkInvariants, runBatch } from "../harness";
import { blankBattle, give } from "./helpers";
import { applyAction } from "../combat";

describe("HUGINN harness", () => {
  it("invariant checker detects corrupted states (it is not vacuous)", () => {
    const s = blankBattle();
    expect(checkInvariants(s)).toEqual([]);
    const bad = structuredClone(s);
    bad.players.player.rune = 11;
    bad.players.ai.hearth = 0;
    expect(checkInvariants(bad).length).toBeGreaterThanOrEqual(2);
    let f = blankBattle();
    for (const id of ["young_ragnar", "young_lagertha"]) f = applyAction(f, { type: "play", side: "player", cardUid: give(f, "player", id, { level: 2 }).uid });
    f.players.player.board[1].formationId = "iron_bloodline";
    expect(checkInvariants(f).join()).toMatch(/wrong members/);
  });

  it("small mirrored batch is reproducible and records real metrics", () => {
    const deck = buildOpponentDeck();
    const spec = { id: "T", group: "t", label: "t", games: 20, seed: 9, mirrored: true, match: () => ({ a: { label: "a", deck, agent: "warrior" as const }, b: { label: "b", deck, agent: "warrior" as const } }) };
    const r1 = runBatch(spec);
    const r2 = runBatch(spec);
    expect(r1.completed).toBe(20);
    expect({ ...r1, ms: 0 }).toEqual({ ...r2, ms: 0 });
    expect(r1.invalidStates + r1.exceptions).toBe(0);
    expect(r1.winsA + r1.winsB + r1.draws).toBe(20);
  });
});
