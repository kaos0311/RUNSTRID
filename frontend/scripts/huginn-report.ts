// Builds /app/reports/huginn/SUMMARY.md from the full-scale batch JSON files (no -verify files).
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import type { BatchResult } from "../src/game/harness";
import { CARD_DEFS } from "../src/game/data/cards";
import { FORMATION_BY_ID } from "../src/game/data/formations";

const DIR = "/app/reports/huginn/";
const rs: BatchResult[] = readdirSync(DIR)
  .filter((f) => /^[A-Z]\d\.json$/.test(f))
  .map((f) => JSON.parse(readFileSync(DIR + f, "utf8")))
  .sort((a, b) => a.id.localeCompare(b.id));
const pct = (n: number, d: number) => (d ? `${((100 * n) / d).toFixed(1)}%` : "—");
const sum = (f: (r: BatchResult) => number) => rs.reduce((a, r) => a + f(r), 0);

let md = `# HUGINN Milestone 1A — actual simulation results\n\nGenerated ${new Date().toISOString()} from ${rs.length} batch files.\n\n`;
md += `**Planned ${sum((r) => r.games)} · completed ${sum((r) => r.completed)} · invalid states ${sum((r) => r.invalidStates)} · unhandled exceptions ${sum((r) => r.exceptions)} · action-cap (loop) hits ${sum((r) => r.actionCapHits)} · turn-limit draws ${sum((r) => r.stalledAtTurnLimit)} · illegal attempts correctly rejected ${sum((r) => r.illegalAttemptsRejected)} · CPU time ${(sum((r) => r.ms) / 1000).toFixed(0)} s (15 parallel processes)**\n\n`;
md += `| Batch | Scenario | Games | A win | B win | Draw | 1st-player win | Turns avg / med / max | Rune use | Net Hearth dmg A / B | Invalid | Exc | ms |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|\n`;
for (const r of rs) {
  const decided = r.firstWins + r.secondWins;
  md += `| ${r.id} | ${r.label} | ${r.completed}/${r.games} | ${pct(r.winsA, r.completed)} | ${pct(r.winsB, r.completed)} | ${pct(r.draws, r.completed)} | ${pct(r.firstWins, decided)} | ${r.turns.avg.toFixed(1)} / ${r.turns.median} / ${r.turns.max} | ${(100 * r.runeUtilization).toFixed(1)}% | ${r.netHearthDamage.toA.toFixed(1)} / ${r.netHearthDamage.toB.toFixed(1)} | ${r.invalidStates} | ${r.exceptions} | ${r.ms} |\n`;
}

const cardAgg: Record<string, { g: number; n: number; w: number }> = {};
const games = { n: 0 };
for (const r of rs.filter((x) => ["B1", "B2", "P1", "P2", "A1", "A2", "A3"].includes(x.id))) {
  games.n += r.completed * 2;
  for (const [id, c] of Object.entries(r.cards)) {
    const a = (cardAgg[id] ??= { g: 0, n: 0, w: 0 });
    a.g += c.deployedGames; a.n += c.deployments; a.w += c.winsWhenDeployed;
  }
}
md += `\n## Card deployment & contribution (batches B1, B2, P1, P2, A1–A3; undeveloped cards)\n\nDeployment rate = share of side-games in which the card was deployed at least once. Win-when-deployed is correlational, not causal.\n\n| Card | Deployment rate | Avg copies deployed | Win rate when deployed |\n|---|---|---|---|\n`;
for (const [id, a] of Object.entries(cardAgg).sort((x, y) => y[1].w / y[1].g - x[1].w / x[1].g))
  md += `| ${CARD_DEFS[id].name} | ${pct(a.g, games.n)} | ${(a.n / a.g).toFixed(2)} | ${pct(a.w, a.g)} |\n`;

md += `\n## Formation activation & effectiveness\n\n| Batch | Formation | Side-games active | Win rate when active |\n|---|---|---|---|\n`;
for (const r of rs.filter((x) => x.group === "formations" || x.id === "S1"))
  for (const [id, f] of Object.entries(r.formations)) md += `| ${r.id} | ${FORMATION_BY_ID[id].name} | ${f.activeGames} | ${pct(f.winsWhenActive, f.activeGames)} |\n`;

const samples = rs.flatMap((r) => [...r.invalidSamples, ...r.exceptionSamples].map((s) => `${r.id}: ${s}`));
md += `\n## Invalid-state / exception samples\n\n${samples.length ? samples.map((s) => `- ${s}`).join("\n") : "None recorded."}\n`;
writeFileSync(DIR + "SUMMARY.md", md);
console.log(md);
