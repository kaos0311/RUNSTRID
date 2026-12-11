// HUGINN Milestone 1C: balance certification runs.
//   npx vite-node scripts/huginn-1c.ts -- --list                  (every "suite profile seedset batch" job)
//   npx vite-node scripts/huginn-1c.ts -- <suite> <profile> <primary|holdout> <batchId> [scale]
// Profiles come from src/game/data/balance.ts (m1c = shipped default, m1a = rollback, others experimental).
// Holdout seeds = primary base seed + 500000 (independent of every earlier experiment's seeds).
// Results: /app/reports/huginn-1c/<suite>/<profile>__<seedset>__<batch>.json
import { mkdirSync, writeFileSync } from "node:fs";
import { developedProfile } from "../src/game/arfr";
import type { BattleCardInput } from "../src/game/combat";
import { applyBalancePatch, BALANCE_PROFILES } from "../src/game/data/balance";
import { CARD_DEFS, CARD_LIST } from "../src/game/data/cards";
import { GODS, SPECIALIZATIONS } from "../src/game/data/development";
import { buildOpponentDeck, developDeck, POLICIES, randomDeck, runBatch, starterWarband, type Agent, type BatchSpec, type MatchSpec } from "../src/game/harness";

const HOLDOUT_OFFSET = 500000;
const SUITES: Record<string, { profiles: string[]; seedsets: ("primary" | "holdout")[] }> = {
  core: { profiles: ["m1a", "m1c"], seedsets: ["primary", "holdout"] },
  options: { profiles: ["m1a", "m1c"], seedsets: ["primary", "holdout"] },
  combos: { profiles: ["m1c"], seedsets: ["primary", "holdout"] },
  policies: { profiles: ["m1a", "m1c"], seedsets: ["primary"] },
  formation: { profiles: ["m1c", "m1c-duo0", "m1c-tri0", "m1c-duokw", "m1c-tri1", "m1c-duokw-tri1"], seedsets: ["primary"] },
  "formation-holdout": { profiles: ["m1c", "m1c-duokw", "m1c-duokw-tri1"], seedsets: ["holdout"] },
  heroes: { profiles: ["m1c"], seedsets: ["primary", "holdout"] },
  fimbul: { profiles: ["m1c", "m1c-fw40"], seedsets: ["primary", "holdout"] },
  warden: { profiles: ["m1c", "m1c-warden"], seedsets: ["primary", "holdout"] },
};

const u = (baseId: string): BattleCardInput => ({ copyId: null, baseId, level: 1, specialization: null, affiliation: null });
const deckOf = (spec: [string, number][]) => spec.flatMap(([id, n]) => Array.from({ length: n }, () => u(id)));
const OFFENSIVE: [string, number][] = [["young_hvitserkr", 3], ["norse_berserker", 3], ["young_sigurdr", 3], ["young_ragnar", 3], ["norse_archer", 3], ["norse_spearman", 3], ["young_ivarr", 3], ["norse_runecaster", 3], ["young_ubba", 3], ["jotunn_warrior", 1], ["draugr", 2]];
const DEFENSIVE: [string, number][] = [["young_lagertha", 3], ["young_bjorn", 3], ["norse_shieldmaiden", 3], ["norse_hearthguard", 3], ["young_ubba", 3], ["norse_spearman", 3], ["draugr", 3], ["norse_seer", 3], ["jotunn_warrior", 2], ["young_ragnar", 3], ["young_ivarr", 1]];

/** Each card takes the given spec and/or god where reachable-legal (spec legal alone, then god on top). */
function devWhereLegal(deck: BattleCardInput[], spec: string | null, god: string | null, requireBoth = false): BattleCardInput[] {
  return deck.map((c) => {
    const s = spec && CARD_DEFS[c.baseId].specializations.includes(spec) && developedProfile(c.baseId, spec, null).valid ? spec : null;
    const g = god && developedProfile(c.baseId, s, god).valid ? god : null;
    if (requireBoth && (!s || !g)) return c;
    if (!s && !g) return c;
    return { ...c, level: 3, specialization: s, affiliation: g };
  });
}

function batches(suite: string): BatchSpec[] {
  const base = buildOpponentDeck();
  const warband = starterWarband();
  const off = deckOf(OFFENSIVE);
  const def = deckOf(DEFENSIVE);
  const offDev = devWhereLegal(off, "raider", "thor");
  const defDev = devWhereLegal(def, "vanguard", "freyja");
  const C = (label: string, deck: BattleCardInput[], agent: Agent) => ({ label, deck, agent });
  const fx = (m: MatchSpec) => () => m;
  let seed = 3000 + Object.keys(SUITES).indexOf(suite) * 100;
  const m = (id: string, label: string, games: number, match: BatchSpec["match"], mirrored = true): BatchSpec => ({ id, group: suite, label, games, seed: ++seed, mirrored, match });
  const vsBase = (id: string, label: string, deck: BattleCardInput[], games: number, agent: Agent = "jarl", formationsOff = true) =>
    m(id, label, games, fx({ a: C(id, deck, agent), b: C("base", base, agent), disableA: formationsOff, disableB: formationsOff }));
  switch (suite) {
    case "core":
      return [
        m("FP-J", "Base mirror, Jarl (first-player test)", 2000, fx({ a: C("base", base, "jarl"), b: C("base", base, "jarl") })),
        m("FP-W", "Base mirror, Warrior", 2000, fx({ a: C("base", base, "warrior"), b: C("base", base, "warrior") })),
        m("FP-N", "Base mirror, Novice", 1000, fx({ a: C("base", base, "novice"), b: C("base", base, "novice") })),
        m("FP-WB", "Starter Warband mirror, Jarl", 1000, fx({ a: C("wb", warband, "jarl"), b: C("wb", warband, "jarl") })),
        m("NM-wb", "Starter Warband (L1) vs base deck, Warrior", 2000, fx({ a: C("wb", warband, "warrior"), b: C("base", base, "warrior") })),
        m("DV-random", "Random legal development vs undeveloped base, Jarl, formations off", 2000, (_i, r) => ({ a: C("rand", randomDeck(r, true), "jarl"), b: C("base", base, "jarl"), disableA: true, disableB: true })),
        m("AR-off-def", "Offensive (undeveloped) vs Defensive (undeveloped), Jarl", 1000, fx({ a: C("off", off, "jarl"), b: C("def", def, "jarl") })),
        m("AR-off-mix", "Offensive vs mixed base deck, Jarl", 1000, fx({ a: C("off", off, "jarl"), b: C("base", base, "jarl") })),
        m("AR-def-mix", "Defensive vs mixed base deck, Jarl", 1000, fx({ a: C("def", def, "jarl"), b: C("base", base, "jarl") })),
        m("AR-offdev-defdev", "Offensive developed (Raider/Thor) vs Defensive developed (Vanguard/Freyja), Jarl, formations off", 1000, fx({ a: C("offdev", offDev, "jarl"), b: C("defdev", defDev, "jarl"), disableA: true, disableB: true })),
      ];
    case "options":
      return [
        ...Object.keys(SPECIALIZATIONS).map((s) => vsBase(`SP-${s}`, `Specialization ${s} on every eligible card (L3) vs undeveloped base`, devWhereLegal(base, s, null), 1500)),
        ...Object.keys(GODS).map((g) => vsBase(`GD-${g}`, `God ${g} on every eligible card (L3) vs undeveloped base`, devWhereLegal(base, null, g), 1500)),
      ];
    case "combos":
      return Object.keys(SPECIALIZATIONS).flatMap((s) => Object.keys(GODS).map((g) => vsBase(`CB-${s}-${g}`, `${s} + ${g} on every card where both are reachable-legal vs undeveloped base`, devWhereLegal(base, s, g, true), 800)));
    case "policies": {
      const out: BatchSpec[] = [];
      for (const p of POLICIES) {
        out.push(m(`PO-${p}-FP`, `Base mirror, policy ${p} (first-player test)`, 1000, fx({ a: C("base", base, p), b: C("base", base, p) })));
        out.push(vsBase(`PO-${p}-vanguard`, `Vanguard deck vs base, policy ${p}`, devWhereLegal(base, "vanguard", null), 800, p));
        out.push(vsBase(`PO-${p}-freyja`, `Freyja deck vs base, policy ${p}`, devWhereLegal(base, null, "freyja"), 800, p));
        out.push(m(`PO-${p}-random`, `Random development vs base, policy ${p}`, 800, (_i, r) => ({ a: C("rand", randomDeck(r, true), p), b: C("base", base, p), disableA: true, disableB: true })));
        out.push(m(`PO-${p}-wb`, `Starter Warband vs base, policy ${p}`, 800, fx({ a: C("wb", warband, p), b: C("base", base, p) })));
      }
      return out;
    }
    case "formation":
    case "formation-holdout": {
      const trDef = developDeck(warband, 3, "vanguard", "odin", true);
      const trOff = developDeck(warband, 3, "raider", "thor", true);
      const duo = developDeck(warband, 2, null, null, true);
      const baseDef = developDeck(base, 3, "vanguard", "odin");
      const baseOff = developDeck(base, 3, "raider", "thor");
      return [
        m("FO-def-onoff", "Trinity-ready warband (Vanguard/Æsir): formations ON vs OFF, identical decks", 1500, fx({ a: C("on", trDef, "jarl"), b: C("off", trDef, "jarl"), disableB: true })),
        m("FO-off-onoff", "Trinity-ready warband (Raider/Thor): ON vs OFF, identical decks", 1500, fx({ a: C("on", trOff, "jarl"), b: C("off", trOff, "jarl"), disableB: true })),
        m("FO-duo-onoff", "Duality-ready warband (L2): ON vs OFF, identical decks", 1500, fx({ a: C("on", duo, "jarl"), b: C("off", duo, "jarl"), disableB: true })),
        m("FO-def-cmp", "Comparable decks: formation warband (Vanguard/Æsir, ON) vs equally developed base deck (formations OFF)", 1500, fx({ a: C("on", trDef, "jarl"), b: C("base-dev", baseDef, "jarl"), disableB: true })),
        m("FO-off-cmp", "Comparable decks: formation warband (Raider/Thor, ON) vs equally developed base deck (OFF)", 1500, fx({ a: C("on", trOff, "jarl"), b: C("base-dev", baseOff, "jarl"), disableB: true })),
        m("FO-def-cmp-nf", "Control: same as FO-def-cmp with formations OFF on both sides", 1500, fx({ a: C("off", trDef, "jarl"), b: C("base-dev", baseDef, "jarl"), disableA: true, disableB: true })),
      ];
    }
    case "heroes": {
      // Substitution value: base deck (with card X) vs the base deck with every X replaced by the reference Spearman.
      const out: BatchSpec[] = [];
      for (const d of CARD_LIST) {
        if (d.id === "norse_spearman") continue;
        const sub = base.map((c) => (c.baseId === d.id ? u("norse_spearman") : c));
        for (const p of ["jarl", "efficient"] as Agent[]) out.push(m(`HS-${p}-${d.id}`, `Base (with ${d.name}) vs base with ${d.name} → Spearman, ${p}`, 1000, fx({ a: C("with", base, p), b: C("sub", sub, p) })));
      }
      for (const p of ["jarl", "warrior", "novice", ...POLICIES] as Agent[]) out.push(m(`HW-${p}`, `Starter Warband vs base, ${p}`, 800, fx({ a: C("wb", warband, p), b: C("base", base, p) })));
      return out;
    }
    case "fimbul":
      return [
        m("FW-base", "Base mirror, Jarl", 1500, fx({ a: C("base", base, "jarl"), b: C("base", base, "jarl") })),
        m("FW-defdev-mirror", "Defensive developed mirror (Vanguard/Freyja), Jarl", 1500, fx({ a: C("d", defDev, "jarl"), b: C("d", defDev, "jarl") })),
        m("FW-defdev-defpol", "Defensive developed mirror, defensive policy", 1500, fx({ a: C("d", defDev, "defensive"), b: C("d", defDev, "defensive") })),
        m("FW-defdev-vs-offdev", "Defensive developed vs offensive developed, Jarl", 1500, fx({ a: C("d", defDev, "jarl"), b: C("o", offDev, "jarl") })),
        m("FW-def-vs-base", "Defensive (undeveloped) vs base, Jarl", 1500, fx({ a: C("d", def, "jarl"), b: C("base", base, "jarl") })),
        m("FW-trdef-onoff", "Trinity warband (Vanguard/Æsir) ON vs OFF (former stall source)", 1500, fx({ a: C("on", developDeck(warband, 3, "vanguard", "odin", true), "jarl"), b: C("off", developDeck(warband, 3, "vanguard", "odin", true), "jarl"), disableB: true })),
        m("FW-defpol-vs-aggpol", "Defensive developed deck + defensive policy vs offensive developed deck + aggressive policy", 1500, fx({ a: C("d", defDev, "defensive"), b: C("o", offDev, "aggressive") })),
      ];
    case "warden":
      return [
        vsBase("WD-single", "Warden on every eligible card vs undeveloped base", devWhereLegal(base, "warden", null), 1500),
        m("WD-def-vs-off", "Defensive deck with Warden where legal vs offensive deck, Jarl, formations off", 1500, fx({ a: C("dw", devWhereLegal(def, "warden", null), "jarl"), b: C("off", off, "jarl"), disableA: true, disableB: true })),
      ];
  }
  throw new Error(`unknown suite ${suite}`);
}

const args = process.argv.slice(2).filter((a) => a !== "--");
if (args[0] === "--list") {
  for (const [s, cfg] of Object.entries(SUITES)) for (const p of cfg.profiles) for (const ss of cfg.seedsets) for (const b of batches(s)) console.log(`${s} ${p} ${ss} ${b.id}`);
} else {
  const [suite, profile, seedset, batchId, scaleArg] = args;
  const prof = BALANCE_PROFILES[profile];
  if (!prof || !SUITES[suite]) throw new Error(`unknown suite/profile ${suite}/${profile}`);
  applyBalancePatch(prof.patch);
  const scale = Number(scaleArg ?? "1");
  const spec = batches(suite).find((b) => b.id === batchId);
  if (!spec) throw new Error(`unknown batch ${batchId}`);
  const games = Math.max(2, Math.round((spec.games * scale) / 2) * 2);
  const seed = spec.seed + (seedset === "holdout" ? HOLDOUT_OFFSET : 0);
  const affected = spec.match(0, { rng: 1 }).a.deck.filter((c) => c.level > 1).length;
  const r = runBatch({ ...spec, games, seed });
  const out = new URL(`../../reports/huginn-1c/${suite}/`, import.meta.url);
  mkdirSync(out, { recursive: true });
  writeFileSync(new URL(`${profile}__${seedset}__${batchId}${scale < 1 ? "-verify" : ""}.json`, out), JSON.stringify({ suite, profile, seedset, profileNote: prof.note, scale, developedCardsInDeckA: affected, ...r, seed }, null, 2));
  console.log(`${suite}/${profile}/${seedset} ${batchId} ${r.completed}/${games} A:${r.winsA} B:${r.winsB} D:${r.draws} first:${r.firstWins} inv:${r.invalidStates} exc:${r.exceptions} ${r.ms}ms`);
}
