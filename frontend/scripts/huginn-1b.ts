// HUGINN Milestone 1B: controlled balance experiments.
// Run one (experiment, variant) per process, because variants patch the editable data in-process only:
//   npx vite-node scripts/huginn-1b.ts -- <experiment> <variant> <batchId|all> [scale]
//   npx vite-node scripts/huginn-1b.ts -- --list      (prints every "experiment variant batch" job)
// Source data files are never modified. Results: /app/reports/huginn-1b/<experiment>/<variant>__<batch>.json.
import { mkdirSync, writeFileSync } from "node:fs";
import { developedProfile } from "../src/game/arfr";
import type { BattleCardInput } from "../src/game/combat";
import { CARD_DEFS } from "../src/game/data/cards";
import { RULES } from "../src/game/data/config";
import { GODS, SPECIALIZATIONS } from "../src/game/data/development";
import { FORMATION_BY_ID } from "../src/game/data/formations";
import { buildOpponentDeck, developDeck, randomDeck, runBatch, starterWarband, type Agent, type BatchSpec, type MatchSpec } from "../src/game/harness";
import type { Keyword } from "../src/game/types";

type Mod = { attack?: number; health?: number; cost?: number };
interface Patch {
  note: string;
  rules?: Record<string, number | boolean>;
  specs?: Record<string, Mod>;
  gods?: Record<string, Mod>;
  formations?: Record<string, { attack?: number; keywords?: Keyword[] }>;
  cards?: Record<string, Mod>;
}

// ---------- variants (experimental only) ----------
const HP2: Patch["specs"] = { vanguard: { attack: -1, health: 2 } };
const HP2G: Patch["gods"] = { freyja: { attack: -1, health: 2 } };
const VARIANTS: Record<string, Record<string, Patch>> = {
  first: {
    P0: { note: "Baseline (M1A rules: second player draws +1 card)" },
    P1: { note: "Second player draws +2 cards", rules: { secondPlayerBonusCards: 2 } },
    P2: { note: "First player skips the opening draw", rules: { firstPlayerSkipsFirstDraw: true } },
    P3: { note: "Second player +1 Rune Power on their first turn", rules: { secondPlayerFirstTurnRune: 1 } },
    P4: { note: "P2 + P3 (skip draw and +1 first-turn Rune Power)", rules: { firstPlayerSkipsFirstDraw: true, secondPlayerFirstTurnRune: 1 } },
    P5: { note: "Second player +2 Rune Power on their first turn", rules: { secondPlayerFirstTurnRune: 2 } },
    P6: { note: "P2 + second player draws +2 cards", rules: { firstPlayerSkipsFirstDraw: true, secondPlayerBonusCards: 2 } },
    P7: { note: "Second player +1 Rune Power on their first turn, NO bonus card", rules: { secondPlayerFirstTurnRune: 1, secondPlayerBonusCards: 0 } },
  },
  sidegrade: {
    S0: { note: "Baseline sidegrades" },
    S1: { note: "Health-for-attack trades give +2 HP (Vanguard, Freyja: +2 HP / −1 Atk)", specs: HP2, gods: HP2G },
    S2: { note: "S1 + attack-for-health trades cost 2 HP (Raider, Thor: +1 Atk / −2 HP)", specs: { ...HP2, raider: { attack: 1, health: -2 } }, gods: { ...HP2G, thor: { attack: 1, health: -2 } } },
    S3: {
      note: "S1 + keyword trades re-priced: Guard and Ranged trades cost −1 HP instead of −1 Atk; Swift trades cost −1 Atk instead of −1 HP",
      specs: { ...HP2, warden: { attack: 0, health: -1 }, skirmisher: { attack: -1, health: 0 } },
      gods: { ...HP2G, tyr: { attack: 0, health: -1 }, odin: { attack: 0, health: -1 }, njordr: { attack: -1, health: 0 } },
    },
    S4: {
      note: "S3 + Raider/Thor cost 2 HP",
      specs: { ...HP2, raider: { attack: 1, health: -2 }, warden: { attack: 0, health: -1 }, skirmisher: { attack: -1, health: 0 } },
      gods: { ...HP2G, thor: { attack: 1, health: -2 }, tyr: { attack: 0, health: -1 }, odin: { attack: 0, health: -1 }, njordr: { attack: -1, health: 0 } },
    },
    S5: { note: "Health-for-attack trades give +3 HP (Vanguard, Freyja: +3 HP / −1 Atk)", specs: { vanguard: { attack: -1, health: 3 } }, gods: { freyja: { attack: -1, health: 3 } } },
  },
  // (sidegrade round 2 variants are appended below)
  trinity: {
    T0: { note: "Baseline formations (Dualities +1 Atk; Iron Bloodline +1 Atk & Guard; Raven/Brotherhood +2 Atk)" },
    T1: { note: "Trinities +1 Atk, Iron Bloodline loses Guard", formations: { iron_bloodline: { attack: 1, keywords: [] }, ravens_gambit: { attack: 1 }, brotherhood_of_steel: { attack: 1 } } },
    T2: { note: "Raven/Brotherhood +1 Atk, Iron Bloodline Guard only (no Atk)", formations: { iron_bloodline: { attack: 0, keywords: ["guard"] }, ravens_gambit: { attack: 1 }, brotherhood_of_steel: { attack: 1 } } },
    T3: {
      note: "CONTROL: every formation bonus set to zero (ON vs OFF should then be ~50 %)",
      formations: Object.fromEntries(["iron_bloodline", "ravens_gambit", "brotherhood_of_steel", "united_by_oath", "strength_and_cunning", "brothers_in_arms"].map((id) => [id, { attack: 0, keywords: [] }])),
    },
  },
  named: {
    N0: { note: "Baseline cards" },
    N1: { note: "Weakest generals up: Seer 1/2→1/3, Runecaster 1/3→2/3", cards: { norse_seer: { health: 3 }, norse_runecaster: { attack: 2 } } },
    N2: { note: "N1 + strongest heroes down: Björn 3/5→3/4, Hvítserkr 4/2→3/2", cards: { norse_seer: { health: 3 }, norse_runecaster: { attack: 2 }, young_bjorn: { health: 4 }, young_hvitserkr: { attack: 3 } } },
  },
  package: {
    K0: { note: "Baseline (all M1A values)" },
    K1: {
      note: "Candidate package P3 + S5 + G2 + N1: second player +1 first-turn Rune Power; Vanguard/Freyja +3 HP/−1 Atk; Fimbulwinter from turn 40; Seer 1/3, Runecaster 2/3",
      rules: { secondPlayerFirstTurnRune: 1, suddenDeathFromTurn: 40 },
      specs: { vanguard: { attack: -1, health: 3 } }, gods: { freyja: { attack: -1, health: 3 } },
      cards: { norse_seer: { health: 3 }, norse_runecaster: { attack: 2 } },
    },
    K2: {
      note: "K1 + T2 formations (Raven/Brotherhood +1 Atk; Iron Bloodline Guard only)",
      rules: { secondPlayerFirstTurnRune: 1, suddenDeathFromTurn: 40 },
      specs: { vanguard: { attack: -1, health: 3 } }, gods: { freyja: { attack: -1, health: 3 } },
      cards: { norse_seer: { health: 3 }, norse_runecaster: { attack: 2 } },
      formations: { iron_bloodline: { attack: 0, keywords: ["guard"] }, ravens_gambit: { attack: 1 }, brotherhood_of_steel: { attack: 1 } },
    },
  },
  guard: {
    G0: { note: "Baseline (60-turn draw limit)" },
    G1: { note: "Iron Bloodline grants +1 Atk without Guard", formations: { iron_bloodline: { attack: 1, keywords: [] } } },
    G2: { note: "Fimbulwinter anti-stall from turn 40 (escalating Hearth damage at turn start)", rules: { suddenDeathFromTurn: 40 } },
    G3: { note: "Fimbulwinter anti-stall from turn 30", rules: { suddenDeathFromTurn: 30 } },
  },
};

function applyPatch(p: Patch) {
  Object.assign(RULES as unknown as Record<string, unknown>, p.rules ?? {});
  for (const [id, m] of Object.entries(p.specs ?? {})) Object.assign(SPECIALIZATIONS[id], m);
  for (const [id, m] of Object.entries(p.gods ?? {})) Object.assign(GODS[id], m);
  for (const [id, m] of Object.entries(p.cards ?? {})) Object.assign(CARD_DEFS[id], m);
  for (const [id, b] of Object.entries(p.formations ?? {})) FORMATION_BY_ID[id].bonus = { ...FORMATION_BY_ID[id].bonus, ...b };
}

// ---------- decks ----------
const C = (label: string, deck: BattleCardInput[], agent: Agent) => ({ label, deck, agent });
const fixed = (m: MatchSpec) => () => m;
/** Every card that can legally take this single option gets it at level 3; the rest stay undeveloped. */
function optionDeck(deck: BattleCardInput[], kind: "spec" | "god", id: string) {
  return deck.map((c) => {
    if (kind === "spec" && !CARD_DEFS[c.baseId].specializations.includes(id)) return c;
    const spec = kind === "spec" ? id : null;
    const god = kind === "god" ? id : null;
    return developedProfile(c.baseId, spec, god).valid ? { ...c, level: 3, specialization: spec, affiliation: god } : c;
  });
}

function experiment(exp: string): BatchSpec[] {
  // Decks are built AFTER the patch so validity checks see the variant's numbers.
  const base = buildOpponentDeck();
  const warband = starterWarband();
  const trinityTyr = developDeck(warband, 3, "vanguard", "tyr", true);
  const trinityThor = developDeck(warband, 3, "raider", "thor", true);
  const duality = developDeck(warband, 2, null, null, true);
  const m = (id: string, label: string, games: number, seed: number, match: BatchSpec["match"], mirrored = true): BatchSpec => ({ id, group: exp, label, games, seed, mirrored, match });
  switch (exp) {
    case "first":
      return [
        m("FP-J", "Base mirror, Jarl vs Jarl", 4000, 1101, fixed({ a: C("base", base, "jarl"), b: C("base", base, "jarl") })),
        m("FP-W", "Base mirror, Warrior vs Warrior", 4000, 1102, fixed({ a: C("base", base, "warrior"), b: C("base", base, "warrior") })),
        m("FP-N", "Base mirror, Novice vs Novice", 2000, 1103, fixed({ a: C("base", base, "novice"), b: C("base", base, "novice") })),
        m("FP-WB", "Starter Warband mirror, Jarl", 2000, 1104, fixed({ a: C("warband", warband, "jarl"), b: C("warband", warband, "jarl") })),
      ];
    case "sidegrade": {
      const opts: ["spec" | "god", string][] = [
        ...Object.keys(SPECIALIZATIONS).map((k) => ["spec", k] as ["spec", string]),
        ...Object.keys(GODS).map((k) => ["god", k] as ["god", string]),
      ];
      return [
        ...opts.map(([kind, id], i) =>
          m(`SG-${id}`, `${kind === "spec" ? "Specialization" : "God"} ${id} (all eligible cards, L3) vs undeveloped base, Jarl, formations off`, 2000, 1201 + i,
            fixed({ a: C(id, optionDeck(base, kind, id), "jarl"), b: C("base", base, "jarl"), disableA: true, disableB: true }))),
        m("SG-random", "Random legal development vs undeveloped base, Jarl, formations off", 2000, 1250,
          (_i, r) => ({ a: C("random-dev", randomDeck(r, true), "jarl"), b: C("base", base, "jarl"), disableA: true, disableB: true })),
      ];
    }
    case "trinity":
      return [
        m("TR-tyr", "Trinity warband (Vanguard/Týr): formations ON vs OFF, identical decks", 2000, 1301, fixed({ a: C("on", trinityTyr, "jarl"), b: C("off", trinityTyr, "jarl"), disableB: true })),
        m("TR-thor", "Trinity warband (Raider/Thor): formations ON vs OFF, identical decks", 2000, 1302, fixed({ a: C("on", trinityThor, "jarl"), b: C("off", trinityThor, "jarl"), disableB: true })),
        m("TR-dual", "Duality warband (L2): formations ON vs OFF, identical decks", 2000, 1303, fixed({ a: C("on", duality, "jarl"), b: C("off", duality, "jarl"), disableB: true })),
        m("TR-vsbase", "Trinity warband (Raider/Thor) ON vs undeveloped base deck", 2000, 1304, fixed({ a: C("on", trinityThor, "jarl"), b: C("base", base, "jarl") })),
      ];
    case "named":
      return [
        m("NM-wb", "Starter Warband (L1, 21 named + 9 general) vs base deck, Warrior", 3000, 1401, fixed({ a: C("warband", warband, "warrior"), b: C("base", base, "warrior") })),
        m("NM-mirror", "Base mirror, Jarl (per-card contribution)", 3000, 1402, fixed({ a: C("base", base, "jarl"), b: C("base", base, "jarl") })),
      ];
    case "guard": {
      const wt = base.map((c) => {
        const spec = CARD_DEFS[c.baseId].specializations.includes("warden") ? "warden" : null;
        return developedProfile(c.baseId, spec, "tyr").valid ? { ...c, level: 3, specialization: spec, affiliation: "tyr" } : c;
      });
      return [
        m("GD-trinity", "Trinity warband (Vanguard/Týr) ON vs OFF (the M1A stall source)", 2000, 1501, fixed({ a: C("on", trinityTyr, "jarl"), b: C("off", trinityTyr, "jarl"), disableB: true })),
        m("GD-wall", "Guard wall mirror: every card Týr (+Warden where allowed), Jarl", 2000, 1502, fixed({ a: C("wall", wt, "jarl"), b: C("wall", wt, "jarl") })),
      ];
    }
    case "package": {
      const pickIds = (e: string, keep: string[]) => experiment(e).filter((b) => keep.includes(b.id)).map((b) => ({ ...b, group: "package" }));
      return [
        ...pickIds("first", ["FP-J", "FP-W"]),
        ...pickIds("sidegrade", ["SG-random", "SG-vanguard", "SG-freyja"]),
        ...pickIds("trinity", ["TR-tyr", "TR-dual"]),
        ...pickIds("named", ["NM-wb"]),
        ...pickIds("guard", ["GD-trinity"]),
      ];
    }
  }
  throw new Error(`unknown experiment ${exp}`);
}

// ---------- CLI ----------
const args = process.argv.slice(2).filter((a) => a !== "--");
if (args[0] === "--list") {
  // One job per (experiment, variant, batch) so work spreads evenly across processes.
  for (const [e, vs] of Object.entries(VARIANTS)) for (const v of Object.keys(vs)) for (const b of experiment(e)) console.log(`${e} ${v} ${b.id}`);
} else {
  const [exp, variant, batchId, scaleArg] = args;
  const patch = VARIANTS[exp]?.[variant];
  if (!patch) throw new Error(`unknown experiment/variant ${exp}/${variant}`);
  const scale = Number(scaleArg ?? "1");
  applyPatch(patch);
  const out = new URL(`../../reports/huginn-1b/${exp}/`, import.meta.url);
  mkdirSync(out, { recursive: true });
  const results = experiment(exp).filter((b) => batchId === "all" || b.id === batchId).map((spec) => {
    const games = Math.max(2, Math.round((spec.games * scale) / 2) * 2);
    const r = runBatch({ ...spec, games });
    console.log(`${exp}/${variant} ${spec.id} ${r.completed}/${games} A:${r.winsA} B:${r.winsB} D:${r.draws} first:${r.firstWins} second:${r.secondWins} inv:${r.invalidStates} exc:${r.exceptions} ${r.ms}ms`);
    return r;
  });
  writeFileSync(new URL(`${variant}__${batchId}${scale < 1 ? "-verify" : ""}.json`, out), JSON.stringify({ experiment: exp, variant, note: patch.note, patch, scale, results }, null, 2));
}
