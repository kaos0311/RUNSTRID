import { describe, expect, it } from "vitest";
import { deckFormationReport, resolveFormations, type FormationCandidate } from "../aett";
import { affiliationOptions, applyBattleOutcome, chooseAffiliation, chooseSpecialization, developedProfile, levelForXp, setCosmetic } from "../arfr";
import { createStarterSave } from "../collection";
import { applyAction, unitAttack } from "../combat";
import { CARD_DEFS } from "../data/cards";
import { GODS, SPECIALIZATIONS } from "../data/development";
import { validateDeck } from "../deck";
import { localRarity } from "../saga";
import type { CardCopy, GameSave } from "../types";
import { blankBattle, give } from "./helpers";

const NOW = "2026-01-01T00:00:00.000Z";
const developed = (c: CardCopy, level: number, extra: Partial<CardCopy["development"]> = {}): CardCopy => ({
  ...c,
  development: { ...c.development, level, xp: [0, 25, 60, 110, 180][level - 1], ...extra },
});

describe("starter collection & persistent identity", () => {
  const save = createStarterSave(NOW);
  it("contains 40 uniquely identified copies across 16 base identities", () => {
    expect(save.cards).toHaveLength(40);
    expect(new Set(save.cards.map((c) => c.id)).size).toBe(40);
    expect(new Set(save.cards.map((c) => c.serial)).size).toBe(40);
    expect(new Set(save.cards.map((c) => c.base_id)).size).toBe(16);
    const count = (id: string) => save.cards.filter((c) => c.base_id === id).length;
    for (const id of ["young_ragnar", "young_lagertha", "young_bjorn", "young_ivarr", "young_ubba", "young_hvitserkr", "young_sigurdr"]) expect(count(id)).toBe(3);
    expect(count("norse_shieldmaiden")).toBe(3);
    expect(count("draugr")).toBe(2);
  });
  it("named characters begin unproven, without titles, and no card carries a rarity field", () => {
    for (const c of save.cards) {
      expect(c.development.level).toBe(1);
      expect(c.development.saga_title).toBeNull();
      expect(c.history[0].kind).toBe("created");
    }
    for (const d of Object.values(CARD_DEFS)) expect(Object.keys(d)).not.toContain("rarity");
  });
  it("survives a JSON round-trip unchanged (save/export/import shape)", () => {
    expect(JSON.parse(JSON.stringify(save))).toEqual(save);
  });
});

describe("ARFR development & duplicate independence", () => {
  it("levels from XP thresholds", () => {
    expect(levelForXp(0)).toBe(1);
    expect(levelForXp(25)).toBe(2);
    expect(levelForXp(179)).toBe(4);
    expect(levelForXp(9999)).toBe(5);
  });

  it("developing one copy never alters another copy of the same card", () => {
    const save = createStarterSave(NOW);
    const [r1, r2] = save.cards.filter((c) => c.base_id === "young_ragnar");
    const { save: next, reports } = applyBattleOutcome(save, {
      outcome: "win",
      now: NOW,
      opponentLabel: "test",
      copyStats: { [r1.id]: { played: 1, kills: 2, giantKills: 1, hearthDamage: 4, damageDealt: 9, survived: 1 } },
    });
    const n1 = next.cards.find((c) => c.id === r1.id)!;
    const n2 = next.cards.find((c) => c.id === r2.id)!;
    expect(reports).toHaveLength(1);
    expect(n1.development.xp).toBe(10 + 10 + 5 + 10);
    expect(n1.development.level).toBe(2);
    expect(n1.accomplishments.map((a) => a.id).sort()).toEqual(["first_blood", "giant_slayer", "survivor"]);
    expect(n2).toEqual(r2);
    const spec = chooseSpecialization(n1, "raider", NOW);
    expect(spec.development.specialization).toBe("raider");
    expect(n2.development.specialization).toBeNull();
    expect(next.profile.wins).toBe(1);
  });

  it("specialization requires level 2 and is permanent", () => {
    const c = createStarterSave(NOW).cards[0];
    expect(() => chooseSpecialization(c, "vanguard", NOW)).toThrow(/level 2/);
    const s = chooseSpecialization(developed(c, 2), "vanguard", NOW);
    expect(() => chooseSpecialization(s, "raider", NOW)).toThrow(/already chosen/); // earned retraining: future (RÚN)
  });

  it("earns a saga title at level 4", () => {
    const save = createStarterSave(NOW);
    const c = save.cards.find((x) => x.base_id === "young_lagertha")!;
    const pre: GameSave = { ...save, cards: save.cards.map((x) => (x.id === c.id ? developed(x, 3, { xp: 105 }) : x)) };
    const { save: next } = applyBattleOutcome(pre, {
      outcome: "loss", now: NOW, opponentLabel: "t",
      copyStats: { [c.id]: { played: 1, kills: 0, giantKills: 0, hearthDamage: 0, damageDealt: 0, survived: 0 } },
    });
    expect(next.cards.find((x) => x.id === c.id)!.development.saga_title).toBe("Lagertha Shieldsworn");
  });

  it("cosmetics are earned per copy and do not change combat stats", () => {
    const c = createStarterSave(NOW).cards[0];
    expect(() => setCosmetic(c, "silver", "none")).toThrow(/not yet earned/);
    const styled = setCosmetic(developed(c, 3), "silver", "frost");
    expect(styled.cosmetic).toEqual({ frame: "silver", backdrop: "frost" });
    expect(developedProfile(styled.base_id, null, null)).toEqual(developedProfile(c.base_id, null, null));
  });

  it("every specialization and god trades something away (value balance is certified by HUGINN, not by stat sums)", () => {
    for (const m of [...Object.values(SPECIALIZATIONS), ...Object.values(GODS)]) {
      expect(m.attack < 0 || m.health < 0).toBe(true);
      expect(m.attack > 0 || m.health > 0 || !!m.keyword).toBe(true);
    }
  });
});

describe("GUÐBAND divine affiliation permanence", () => {
  it("requires level 3 and can be chosen exactly once", () => {
    const c = createStarterSave(NOW).cards.find((x) => x.base_id === "young_bjorn")!;
    expect(() => chooseAffiliation(c, "thor", NOW)).toThrow(/level 3/);
    const sworn = chooseAffiliation(developed(c, 3), "thor", NOW);
    expect(sworn.development.affiliation).toBe("thor");
    expect(() => chooseAffiliation(sworn, "odin", NOW)).toThrow(/permanent/);
    expect(affiliationOptions(sworn).every((o) => !o.allowed)).toBe(true);
    expect(sworn.history.at(-1)!.kind).toBe("affiliation");
  });
});

describe("ÆTT Individual / Duality / Trinity", () => {
  const cand = (uid: string, baseId: string, level: number, specialization: string | null = null, affiliation: string | null = null): FormationCandidate => ({ uid, baseId, level, specialization, affiliation });

  it("undeveloped copies form nothing (Individual only)", () => {
    expect(resolveFormations([cand("a", "young_ragnar", 1), cand("b", "young_lagertha", 1)])).toEqual([]);
  });

  it("Duality requires level 2 on both members", () => {
    expect(resolveFormations([cand("a", "young_ragnar", 2), cand("b", "young_lagertha", 1)])).toEqual([]);
    expect(resolveFormations([cand("a", "young_ragnar", 2), cand("b", "young_lagertha", 2)]).map((f) => f.formationId)).toEqual(["united_by_oath"]);
  });

  it("Trinity requires level 3, specialization, affiliation and a shared pantheon", () => {
    const base = [cand("a", "young_ragnar", 3, "vanguard", "thor"), cand("b", "young_lagertha", 3, "vanguard", "tyr"), cand("c", "young_bjorn", 3, "raider", "odin")];
    expect(resolveFormations(base).map((f) => f.formationId)).toEqual(["iron_bloodline"]);
    const mixed = [...base.slice(0, 2), cand("c", "young_bjorn", 3, "raider", "freyja")];
    expect(resolveFormations(mixed).map((f) => f.formationId)).toEqual(["united_by_oath"]);
    const noSpec = [...base.slice(0, 2), cand("c", "young_bjorn", 3, null, "odin")];
    expect(resolveFormations(noSpec).map((f) => f.formationId)).toEqual(["united_by_oath"]);
  });

  it("Trinity replaces its Dualities and no unit is in two formations", () => {
    const units = [
      cand("r", "young_ragnar", 3, "vanguard", "thor"),
      cand("l", "young_lagertha", 3, "vanguard", "thor"),
      cand("b", "young_bjorn", 3, "raider", "thor"),
      cand("i", "young_ivarr", 3, "vanguard", "thor"),
    ];
    const active = resolveFormations(units);
    expect(active.map((f) => f.formationId)).toEqual(["iron_bloodline"]);
    const all = active.flatMap((f) => f.memberUids);
    expect(new Set(all).size).toBe(all.length);
    for (const f of active) expect(f.memberUids.length).toBeLessThanOrEqual(3);
  });

  it("in combat a unit receives only one formation bonus", () => {
    let s = blankBattle();
    s.players.player.rune = 20;
    const dev = { level: 3, specialization: "vanguard", affiliation: "tyr" };
    const r = give(s, "player", "young_ragnar", dev);
    const l = give(s, "player", "young_lagertha", dev);
    const b = give(s, "player", "young_bjorn", dev);
    s = applyAction(s, { type: "play", side: "player", cardUid: r.uid });
    s = applyAction(s, { type: "play", side: "player", cardUid: l.uid });
    expect(s.players.player.board.map((u) => u.formationId)).toEqual(["united_by_oath", "united_by_oath"]);
    s = applyAction(s, { type: "play", side: "player", cardUid: b.uid });
    expect(s.players.player.board.map((u) => u.formationId)).toEqual(["iron_bloodline", "iron_bloodline", "iron_bloodline"]);
    // Ragnar 3 atk −1 vanguard −1 Týr +1 Trinity = 2 (Duality +1 is NOT stacked on top)
    expect(unitAttack(s.players.player.board[0])).toBe(2);
  });

  it("deck report explains ineligibility from individual development", () => {
    const save = createStarterSave(NOW);
    const report = deckFormationReport(save.cards);
    const oath = report.find((r) => r.formation.id === "united_by_oath")!;
    expect(oath.status).toBe("ineligible");
    expect(oath.reasons.join(" ")).toMatch(/level 1 < 2/);
    const onlyRagnar = deckFormationReport(save.cards.filter((c) => c.base_id === "young_ragnar"));
    expect(onlyRagnar.find((r) => r.formation.id === "united_by_oath")!.status).toBe("absent");
  });
});

describe("deck validation", () => {
  const save = createStarterSave(NOW);
  const byId = new Map(save.cards.map((c) => [c.id, c]));
  it("requires exactly 30 distinct copies", () => {
    expect(validateDeck({ card_ids: save.cards.slice(0, 30).map((c) => c.id) }, byId).valid).toBe(true);
    expect(validateDeck({ card_ids: save.cards.slice(0, 29).map((c) => c.id) }, byId).valid).toBe(false);
    const dup = save.cards.slice(0, 29).map((c) => c.id);
    expect(validateDeck({ card_ids: [...dup, dup[0]] }, byId).errors.join()).toMatch(/more than once/);
    expect(validateDeck({ card_ids: [...dup, "nope"] }, byId).errors.join()).toMatch(/Unknown/);
  });
});

describe("SAGA local rarity", () => {
  it("is computed only from real local configurations", () => {
    const save = createStarterSave(NOW);
    const ragnars = save.cards.filter((c) => c.base_id === "young_ragnar");
    expect(localRarity(ragnars[0], save.cards)).toMatchObject({ scope: "local", matching: 3, sameBase: 3, unique: false });
    const changed = chooseSpecialization(developed(ragnars[0], 2), "raider", NOW);
    const cards = save.cards.map((c) => (c.id === changed.id ? changed : c));
    expect(localRarity(changed, cards)).toMatchObject({ matching: 1, unique: true });
    expect(localRarity(ragnars[1], cards).matching).toBe(2);
  });
});
