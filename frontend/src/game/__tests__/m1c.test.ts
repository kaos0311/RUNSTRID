import { describe, expect, it } from "vitest";
import { affiliationOptions, chooseAffiliation, chooseSpecialization, developedProfile, specializationOptions } from "../arfr";
import { resolveFormations } from "../aett";
import { createStarterSave } from "../collection";
import { applyAction, createBattle, unitAttack, unitHealth, type Action, type BattleState } from "../combat";
import { CARD_DEFS, CARD_LIST } from "../data/cards";
import { applyBalancePatch, BALANCE_PROFILES } from "../data/balance";
import { DEVELOPMENT_RULES, RULES } from "../data/config";
import { GODS, SPECIALIZATIONS } from "../data/development";
import { copyToBattleCard } from "../deck";
import { legalActions, starterWarband } from "../harness";
import { nextRandom } from "../rng";
import type { CardCopy } from "../types";
import { bc, blankBattle, give } from "./helpers";

const NOW = "2026-12-11T00:00:00.000Z";
const at = (c: CardCopy, level: number, extra: Partial<CardCopy["development"]> = {}): CardCopy => ({
  ...c, development: { ...c.development, level, xp: [0, 25, 60, 110, 180][level - 1], ...extra },
});
const copyOf = (baseId: string) => createStarterSave(NOW).cards.find((c) => c.base_id === baseId)!;
const R = RULES as unknown as Record<string, number | boolean>;

/** Every base card × (no spec | its specs) × (no god | every god). */
function allCombos() {
  return CARD_LIST.flatMap((d) => [null, ...d.specializations].flatMap((spec) => [null, ...Object.keys(GODS)].map((god) => ({ d, spec, god, p: developedProfile(d.id, spec, god) }))));
}

describe("M1C balance defaults", () => {
  it("ships the authorized provisional values (and keeps Raider/Thor)", () => {
    expect(RULES.secondPlayerFirstTurnRune).toBe(1);
    expect([SPECIALIZATIONS.vanguard.attack, SPECIALIZATIONS.vanguard.health]).toEqual([-1, 3]);
    expect([GODS.freyja.attack, GODS.freyja.health]).toEqual([-1, 3]);
    expect([SPECIALIZATIONS.raider.attack, SPECIALIZATIONS.raider.health]).toEqual([1, -1]);
    expect([GODS.thor.attack, GODS.thor.health]).toEqual([1, -1]);
    expect([CARD_DEFS.norse_seer.attack, CARD_DEFS.norse_seer.health]).toEqual([1, 3]);
    expect([CARD_DEFS.norse_runecaster.attack, CARD_DEFS.norse_runecaster.health]).toEqual([2, 3]);
  });

  it("the M1A rollback profile restores every previous value exactly, and undo returns to M1C", () => {
    const undo = applyBalancePatch(BALANCE_PROFILES.m1a.patch);
    expect(RULES.secondPlayerFirstTurnRune).toBe(0);
    expect([SPECIALIZATIONS.vanguard.health, GODS.freyja.health, CARD_DEFS.norse_seer.health, CARD_DEFS.norse_runecaster.attack]).toEqual([1, 1, 2, 1]);
    expect(DEVELOPMENT_RULES.minDevelopedAttack).toBe(0);
    expect(DEVELOPMENT_RULES.blockRedundantKeywords).toBe(false);
    undo();
    expect([SPECIALIZATIONS.vanguard.health, GODS.freyja.health, CARD_DEFS.norse_seer.health, CARD_DEFS.norse_runecaster.attack]).toEqual([3, 3, 3, 2]);
    expect(RULES.secondPlayerFirstTurnRune).toBe(1);
    expect(DEVELOPMENT_RULES.blockRedundantKeywords).toBe(true);
  });

  it("opening compensation: the second player can spend 2 Rune Power on their first turn, once", () => {
    const s = createBattle({ seed: 3, playerDeck: Array.from({ length: 30 }, () => bc("norse_spearman")), aiDeck: Array.from({ length: 30 }, () => bc("norse_spearman")), first: "player" });
    const t2 = applyAction(s, { type: "endTurn", side: "player" });
    expect(t2.players.ai.rune).toBe(2);
    const played = applyAction(t2, { type: "play", side: "ai", cardUid: t2.players.ai.hand[0].uid });
    expect(played.players.ai.rune).toBe(0);
    expect(played.players.ai.board).toHaveLength(1);
    const t4 = applyAction(applyAction(played, { type: "endTurn", side: "ai" }), { type: "endTurn", side: "player" });
    expect([t4.players.ai.rune, t4.players.ai.runeMax]).toEqual([2, 2]); // no carry-over, no repeat bonus
  });
});

describe("minimum attack safeguard", () => {
  it("no legal development leaves an ordinary attacking warrior below 1 attack", () => {
    for (const { d, spec, god, p } of allCombos()) {
      if (p.valid && d.attack >= 1 && !d.nonAttacking) expect(p.attack, `${d.id}/${spec}/${god}`).toBeGreaterThanOrEqual(1);
      if (p.attack < 1 && d.attack >= 1) expect(p.valid, `${d.id}/${spec}/${god}`).toBe(false);
    }
  });

  it("a floor-blocked option is disclosed and grants nothing (no free benefit)", () => {
    const shield = at(copyOf("norse_shieldmaiden"), 3);
    const freyja = affiliationOptions(shield).find((o) => o.god.id === "freyja")!;
    expect(freyja.allowed).toBe(false);
    expect(freyja.reason).toMatch(/attack/);
    expect(() => chooseAffiliation(shield, "freyja", NOW)).toThrow(/attack/);
    expect(affiliationOptions(shield).find((o) => o.god.id === "thor")!.allowed).toBe(true);
  });

  it("nonAttacking cards (future supports/structures) are exempt", () => {
    const def = CARD_DEFS.norse_seer;
    def.nonAttacking = true;
    try {
      expect(developedProfile("norse_seer", null, "freyja").valid).toBe(true);
    } finally {
      delete def.nonAttacking;
    }
    expect(developedProfile("norse_seer", null, "freyja").valid).toBe(false);
  });
});

describe("duplicate keyword correction", () => {
  it("Týr against every base card: Guard units are incompatible with a disclosed reason; others follow the normal rules", () => {
    for (const d of CARD_LIST) {
      const opt = affiliationOptions(at(copyOf(d.id), 3)).find((o) => o.god.id === "tyr")!;
      if (d.keywords.includes("guard")) {
        expect(opt.allowed, d.id).toBe(false);
        expect(opt.reason, d.id).toMatch(/grants Guard, which this card already has/);
      } else {
        expect(opt.allowed, d.id).toBe(d.attack - 1 >= 1);
      }
    }
  });

  it("no legal combination grants a keyword the card already has", () => {
    for (const { d, spec, god, p } of allCombos()) {
      if (!p.valid) continue;
      const kws = [d.keywords, spec ? SPECIALIZATIONS[spec].keyword : undefined, god ? GODS[god].keyword : undefined].flat().filter(Boolean);
      expect(new Set(kws).size, `${d.id}/${spec}/${god}`).toBe(kws.length);
    }
    expect(developedProfile("norse_archer", null, "odin").valid).toBe(false);
    expect(developedProfile("young_hvitserkr", null, "njordr").valid).toBe(false);
  });

  it("specialization + god granting the same keyword is blocked before the oath", () => {
    const withWarden = CARD_LIST.find((d) => d.specializations.includes("warden") && !d.keywords.includes("guard"));
    if (!withWarden) return; // no current card offers Warden without Guard
    const c = chooseSpecialization(at(copyOf(withWarden.id), 3), "warden", NOW);
    expect(affiliationOptions(c).find((o) => o.god.id === "tyr")!.allowed).toBe(false);
  });

  it("every legal specialization-affiliation combination is enumerated and internally consistent", () => {
    // Reachable = the specialization (level 2) is legal on its own, then the god (level 3) is legal on top.
    const legal = allCombos().filter((x) => x.p.valid && x.spec && x.god && developedProfile(x.d.id, x.spec, null).valid);
    expect(legal.length).toBeGreaterThan(0);
    for (const { d, spec, god, p } of legal) {
      const copy = chooseSpecialization(at(copyOf(d.id), 3), spec!, NOW);
      const sworn = chooseAffiliation(copy, god!, NOW);
      expect(developedProfile(d.id, sworn.development.specialization, sworn.development.affiliation)).toEqual(p);
    }
    expect(specializationOptions(at(copyOf("young_ragnar"), 2)).every((o) => o.preview && typeof o.preview.attack === "number")).toBe(true);
  });
});

describe("compatibility with earned progression", () => {
  it("copies developed under earlier rules still load and fight with their computed stats", () => {
    const save = createStarterSave(NOW);
    const lag = save.cards.find((c) => c.base_id === "young_lagertha")!;
    const shield = save.cards.find((c) => c.base_id === "norse_shieldmaiden")!;
    const devs = [at(lag, 3, { affiliation: "tyr" }), at(shield, 3, { affiliation: "freyja" })]; // legal under M1A rules
    for (const c of devs) {
      const p = developedProfile(c.base_id, null, c.development.affiliation);
      expect(p.valid).toBe(false);
      expect(p.blockers.length).toBeGreaterThan(0);
      const s = blankBattle();
      const card = give(s, "player", c.base_id, copyToBattleCard(c));
      const after = applyAction(s, { type: "play", side: "player", cardUid: card.uid });
      const u = after.players.player.board[0];
      expect([unitAttack(u), unitHealth(u)]).toEqual([Math.max(0, p.attack), p.health]);
      expect(c.development.affiliation).not.toBeNull(); // permanent affiliation untouched
      expect(() => chooseAffiliation(c, "thor", NOW)).toThrow(/permanent/);
    }
  });
});

describe("formations: Law of Three", () => {
  const cand = (baseId: string, i: number, extra = {}) => ({ uid: `${baseId}-${i}`, baseId, level: 3, specialization: "vanguard", affiliation: "odin", ...extra });
  it("Trinity replaces its Dualities; membership is exclusive; identical formations never stack", () => {
    const pool = [cand("young_ragnar", 1), cand("young_lagertha", 1), cand("young_bjorn", 1), cand("young_ragnar", 2), cand("young_lagertha", 2)];
    const out = resolveFormations(pool);
    const ids = out.map((f) => f.formationId);
    expect(ids.filter((x) => x === "iron_bloodline")).toHaveLength(1);
    expect(ids.filter((x) => x === "united_by_oath").length).toBeLessThanOrEqual(1);
    const members = out.flatMap((f) => f.memberUids);
    expect(new Set(members).size).toBe(members.length);
    expect(out.every((f) => f.memberUids.length <= 3)).toBe(true);
  });
});

describe("Fimbulwinter (experimental lever)", () => {
  it("warns 10 turns ahead, then deals the same escalating sequence to both sides, deterministically", () => {
    R.suddenDeathFromTurn = 40;
    try {
      const run = () => {
        let s: BattleState = createBattle({ seed: 11, playerDeck: starterWarband(), aiDeck: starterWarband(), first: "player" });
        while (s.turn < 46) s = applyAction(s, { type: "endTurn", side: s.active });
        return s;
      };
      const s = run();
      expect(s.log.some((l) => /Fimbulwinter approaches/.test(l.text) && l.turn === 30)).toBe(true);
      expect(s.log.some((l) => /Fimbulwinter — both/.test(l.text) && l.turn < 41)).toBe(false);
      // Round-based and simultaneous: first round starting on/after turn 40 is turn 41 (first player = odd turns).
      const frost = s.log.filter((l) => /^Fimbulwinter — both Hearths suffer/.test(l.text)).map((l) => [l.turn, Number(/(\d+) damage/.exec(l.text)![1])]);
      expect(frost).toEqual([[41, 1], [43, 2], [45, 3]]);
      expect(s.players.player.hearth).toBe(s.players.ai.hearth); // symmetric
      expect(s.players.player.hearth).toBe(RULES.startingHearth - 6);
      expect(run()).toEqual(s);
    } finally {
      R.suddenDeathFromTurn = 0;
    }
  });
});

describe("Fimbulwinter fairness", () => {
  it("if frost drops both Hearths to 0 at once the battle is a draw (no seat wins by being hit second)", () => {
    R.suddenDeathFromTurn = 3;
    try {
      let s = createBattle({ seed: 5, playerDeck: starterWarband(), aiDeck: starterWarband(), first: "player" });
      s = applyAction(s, { type: "endTurn", side: "player" });
      s.players.player.hearth = 1;
      s.players.ai.hearth = 1;
      s = applyAction(s, { type: "endTurn", side: "ai" });
      expect(s.winner).toBe("draw");
    } finally {
      R.suddenDeathFromTurn = 0;
    }
  });
});

describe("deterministic replay", () => {
  it("replaying a recorded action log from the same seed reproduces every state exactly", () => {
    const start = () => createBattle({ seed: 2024, playerDeck: starterWarband(), aiDeck: starterWarband() });
    const r = { rng: 99 };
    let s = start();
    const log: Action[] = [];
    const states: BattleState[] = [];
    while (!s.winner && log.length < 400) {
      const acts = legalActions(s, s.active);
      const a = acts.length > 1 && nextRandom(r) < 0.8 ? acts[1 + Math.floor(nextRandom(r) * (acts.length - 1))] : acts[0];
      s = applyAction(s, a);
      log.push(a);
      states.push(s);
    }
    let replay = start();
    log.forEach((a, i) => {
      replay = applyAction(replay, a);
      expect(replay).toEqual(states[i]);
    });
    expect(log.length).toBeGreaterThan(20);
  });
});
