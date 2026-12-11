// HUGINN Milestone 1A suite. Run: cd frontend && npx vite-node scripts/huginn-suite.ts -- [scale] [batchIds...]
// Writes actual results to /app/reports/huginn/<batch>.json. scale < 1 runs reduced verification batches.
import { mkdirSync, writeFileSync } from "node:fs";
import { buildOpponentDeck, developDeck, randomDeck, runBatch, starterWarband, type Agent, type BatchSpec, type MatchSpec } from "../src/game/harness";
import { nextRandom } from "../src/game/rng";

const args = process.argv.slice(2).filter((a) => a !== "--");
const scale = Number(args[0] ?? "1");
const only = new Set(args.slice(1));
const OUT = new URL("../../reports/huginn/", import.meta.url);
mkdirSync(OUT, { recursive: true });

const base = buildOpponentDeck();
const warband = starterWarband();
const trinity = developDeck(warband, 3, "vanguard", "tyr", true); // named L3 + spec + Æsir oath
const duality = developDeck(warband, 2, null, null, true); // named L2, no spec/oath: stat-identical to L1
const C = (label: string, deck: MatchSpec["a"]["deck"], agent: Agent) => ({ label, deck, agent });
const fixed = (m: MatchSpec) => () => m;

const B: BatchSpec[] = [
  // Baseline card & deck balance — 20,000
  { id: "B1", group: "baseline", label: "Base deck mirror, Jarl vs Jarl", games: 10000, seed: 101, mirrored: true, match: fixed({ a: C("base", base, "jarl"), b: C("base", base, "jarl") }) },
  { id: "B2", group: "baseline", label: "Starter Warband (L1) vs base deck, Warrior vs Warrior", games: 10000, seed: 102, mirrored: true, match: fixed({ a: C("warband", warband, "warrior"), b: C("base", base, "warrior") }) },
  // First / second player — 20,000
  { id: "P1", group: "first-player", label: "Base mirror, Warrior vs Warrior, first player swapped per seed", games: 10000, seed: 201, mirrored: true, match: fixed({ a: C("base", base, "warrior"), b: C("base", base, "warrior") }) },
  { id: "P2", group: "first-player", label: "Base mirror, Novice vs Novice, first player swapped per seed", games: 10000, seed: 202, mirrored: true, match: fixed({ a: C("base", base, "novice"), b: C("base", base, "novice") }) },
  // Formations — 20,000
  { id: "F1", group: "formations", label: "Trinity-ready warband: formations ON (A) vs OFF (B), identical decks", games: 5000, seed: 301, mirrored: true, match: fixed({ a: C("trinity-on", trinity, "jarl"), b: C("trinity-off", trinity, "jarl"), disableB: true }) },
  { id: "F2", group: "formations", label: "Duality-ready warband (L2): formations ON (A) vs OFF (B), identical decks", games: 5000, seed: 302, mirrored: true, match: fixed({ a: C("duality-on", duality, "jarl"), b: C("duality-off", duality, "jarl"), disableB: true }) },
  { id: "F3", group: "formations", label: "Trinity-ready warband, formations ON vs base deck", games: 5000, seed: 303, mirrored: true, match: fixed({ a: C("trinity-on", trinity, "jarl"), b: C("base", base, "jarl") }) },
  { id: "F4", group: "formations", label: "Trinity-ready warband, formations OFF vs base deck", games: 5000, seed: 304, mirrored: true, match: fixed({ a: C("trinity-off", trinity, "jarl"), b: C("base", base, "jarl"), disableA: true }) },
  // AI difficulty — 15,000
  { id: "A1", group: "difficulty", label: "Novice (A) vs Warrior (B), base mirror", games: 5000, seed: 401, mirrored: true, match: fixed({ a: C("novice", base, "novice"), b: C("warrior", base, "warrior") }) },
  { id: "A2", group: "difficulty", label: "Warrior (A) vs Jarl (B), base mirror", games: 5000, seed: 402, mirrored: true, match: fixed({ a: C("warrior", base, "warrior"), b: C("jarl", base, "jarl") }) },
  { id: "A3", group: "difficulty", label: "Novice (A) vs Jarl (B), base mirror", games: 5000, seed: 403, mirrored: true, match: fixed({ a: C("novice", base, "novice"), b: C("jarl", base, "jarl") }) },
  // Developed vs undeveloped — 15,000 (formations off both sides to isolate sidegrades)
  { id: "D1", group: "development", label: "All-Vanguard L3 (Freyja) vs undeveloped base, Jarl", games: 5000, seed: 501, mirrored: true, match: fixed({ a: C("vanguard", developDeck(base, 3, "vanguard", "freyja"), "jarl"), b: C("base", base, "jarl"), disableA: true, disableB: true }) },
  { id: "D2", group: "development", label: "All-Raider L3 (Thor) vs undeveloped base, Jarl", games: 5000, seed: 502, mirrored: true, match: fixed({ a: C("raider", developDeck(base, 3, "raider", "thor"), "jarl"), b: C("base", base, "jarl"), disableA: true, disableB: true }) },
  { id: "D3", group: "development", label: "Random legal development vs undeveloped base, Jarl", games: 5000, seed: 503, mirrored: true, match: (_i, r) => ({ a: C("random-dev", randomDeck(r, true).map((c) => c), "jarl"), b: C("base", base, "jarl"), disableA: true, disableB: true }) },
  // Randomized stress & edge cases — 10,000
  {
    id: "S1", group: "stress", label: "Random decks/development/agents incl. chaos agent with illegal attempts", games: 10000, seed: 601, mirrored: false,
    match: (_i, r) => {
      const agents: Agent[] = ["random", "random", "novice", "warrior", "jarl"];
      const ag = () => agents[Math.floor(nextRandom(r) * agents.length)];
      return { a: C("rand", randomDeck(r, nextRandom(r) < 0.7), ag()), b: C("rand", randomDeck(r, nextRandom(r) < 0.7), ag()), disableA: nextRandom(r) < 0.2 };
    },
  },
];

const total = { planned: 0, completed: 0 };
for (const spec of B) {
  if (only.size && !only.has(spec.id)) continue;
  const games = Math.max(2, Math.round((spec.games * scale) / 2) * 2);
  const r = runBatch({ ...spec, games });
  total.planned += games;
  total.completed += r.completed;
  writeFileSync(new URL(`${spec.id}${scale < 1 ? "-verify" : ""}.json`, OUT), JSON.stringify({ scale, ...r }, null, 2));
  console.log(`${spec.id} ${r.completed}/${games} A:${r.winsA} B:${r.winsB} D:${r.draws} first:${r.firstWins} second:${r.secondWins} turns avg ${r.turns.avg.toFixed(1)} max ${r.turns.max} inv:${r.invalidStates} exc:${r.exceptions} cap:${r.actionCapHits} ${r.ms}ms`);
}
console.log(`TOTAL ${total.completed}/${total.planned}`);
