import { useState } from "react";
import { AppShell } from "@/components/game/AppShell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CARD_DEFS } from "@/game/data/cards";
import { DEVELOPMENT_RULES, FORMATION_RULES, RULES } from "@/game/data/config";
import { GODS, SPECIALIZATIONS } from "@/game/data/development";
import { FORMATIONS } from "@/game/data/formations";
import { cardName, simulate, type SimulationReport } from "@/game/huginn";
import type { Difficulty } from "@/game/mimir";

const GUIDE = [
  "Deploy cards by spending Rune Power. You gain +1 maximum Rune Power each turn, up to 10.",
  "New units need a turn before attacking — unless they are Swift.",
  "If the enemy has Guard units, you must defeat them before striking other units or the Hearth.",
  "Ranged units take no damage back when they attack a unit.",
  "Every copy you play earns its own XP. Level 2 unlocks a Specialization, level 3 a permanent divine oath (GUÐBAND).",
  "Developed named warriors fighting side by side form Dualities and Trinities. A Trinity replaces its Dualities.",
  "Start on Novice difficulty. MÍMIR plays fair at every level — it never sees your hand.",
];

export default function Codex() {
  const [sim, setSim] = useState<SimulationReport | null>(null);
  const [diff, setDiff] = useState<Difficulty>("jarl");
  const [ms, setMs] = useState(0);

  const run = () => {
    const t = performance.now();
    setSim(simulate(50, Math.floor(Math.random() * 1e6), diff));
    setMs(Math.round(performance.now() - t));
  };

  return (
    <AppShell>
      <div className="rune-label">Codex of the Nine Realms</div>
      <h1 className="text-4xl text-bone mb-6">Rules & guidance</h1>
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="carved p-5" data-testid="codex-muninn">
          <h2 className="text-2xl text-bone mb-1">MUNINN · First steps</h2>
          <p className="text-xs text-ash mb-3">Optional guidance. Skip it if you already know the way.</p>
          <ol className="list-decimal pl-5 space-y-2 text-sm text-bone/90">{GUIDE.map((g) => <li key={g}>{g}</li>)}</ol>
        </section>

        <section className="carved p-5" data-testid="codex-rules">
          <h2 className="text-2xl text-bone mb-3">Prototype rules (provisional)</h2>
          <dl className="grid grid-cols-2 gap-y-1 text-sm">
            <dt className="text-ash">Starting Hearth</dt><dd data-testid="rule-hearth">{RULES.startingHearth}</dd>
            <dt className="text-ash">Deck size</dt><dd data-testid="rule-deck">{RULES.deckSize}</dd>
            <dt className="text-ash">Battlefield</dt><dd>{RULES.battlefieldSize} units</dd>
            <dt className="text-ash">Max hand</dt><dd>{RULES.maxHandSize} (extra draws are lost)</dd>
            <dt className="text-ash">Opening hand</dt><dd>{RULES.startingHand} (+{RULES.secondPlayerBonusCards} for second player)</dd>
            <dt className="text-ash">Rune Power cap</dt><dd>{RULES.runeCap}</dd>
            <dt className="text-ash">Turn limit</dt><dd>{RULES.maxTurns} total turns → draw</dd>
            <dt className="text-ash">Empty deck</dt><dd>Escalating fatigue damage</dd>
            <dt className="text-ash">Level XP</dt><dd>{DEVELOPMENT_RULES.levelThresholds.join(" / ")}</dd>
            <dt className="text-ash">Duality</dt><dd>both members level ≥ {FORMATION_RULES.duality.minLevel}</dd>
            <dt className="text-ash">Trinity</dt><dd>level ≥ {FORMATION_RULES.trinity.minLevel}, specialization, oath, one pantheon</dd>
          </dl>
        </section>

        <section className="carved p-5" data-testid="codex-formations">
          <h2 className="text-2xl text-bone mb-3">ÆTT relationships</h2>
          <ul className="space-y-2 text-sm">
            {FORMATIONS.map((f) => (
              <li key={f.id}>
                <Badge variant="outline" className="mr-2">{f.tier === "trinity" ? "Trinity" : "Duality"}</Badge>
                <span className="text-gold">{f.name}</span> — {f.members.map((m) => CARD_DEFS[m].name).join(" + ")}. <span className="text-ash">{f.text}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="carved p-5" data-testid="codex-sidegrades">
          <h2 className="text-2xl text-bone mb-3">Sidegrades</h2>
          <div className="rune-label mb-1">Specializations</div>
          <ul className="text-sm mb-3">{Object.values(SPECIALIZATIONS).map((s) => <li key={s.id}><span className="text-bone">{s.name}</span> <span className="text-ash">— {s.text}</span></li>)}</ul>
          <div className="rune-label mb-1">Gods (GUÐBAND)</div>
          <ul className="text-sm">{Object.values(GODS).map((g) => <li key={g.id}><span className="text-bone">{g.name}</span> <span className="text-ash">({g.pantheon === "aesir" ? "Æsir" : "Vanir"}, {g.domain}) — {g.text}</span></li>)}</ul>
        </section>

        <section className="carved p-5 lg:col-span-2" data-testid="codex-huginn">
          <h2 className="text-2xl text-bone mb-1">HUGINN · Balance simulation</h2>
          <p className="text-xs text-ash mb-3">Runs 50 real MÍMIR-vs-MÍMIR battles in your browser with the base opponent deck. Results are from this run only.</p>
          <div className="flex gap-2 mb-3">
            {(["novice", "warrior", "jarl"] as Difficulty[]).map((d) => (
              <Button key={d} size="sm" variant={diff === d ? "default" : "outline"} onClick={() => setDiff(d)} data-testid={`huginn-difficulty-${d}`}>{d}</Button>
            ))}
            <Button size="sm" onClick={run} data-testid="huginn-run-button">Run 50 battles</Button>
          </div>
          {sim && (
            <div className="grid md:grid-cols-2 gap-4 text-sm" data-testid="huginn-results">
              <dl className="grid grid-cols-2 gap-y-1">
                <dt className="text-ash">First player wins</dt><dd data-testid="huginn-first-wins">{sim.firstPlayerWins}</dd>
                <dt className="text-ash">Second player wins</dt><dd>{sim.secondPlayerWins}</dd>
                <dt className="text-ash">Draws</dt><dd>{sim.draws}</dd>
                <dt className="text-ash">Average turns</dt><dd>{sim.averageTurns.toFixed(1)}</dd>
                <dt className="text-ash">Run time</dt><dd>{ms} ms</dd>
              </dl>
              <div>
                <div className="rune-label mb-1">Cards fielded by winners (games)</div>
                <ul className="text-xs columns-2">
                  {Object.entries(sim.playedByWinner).sort((a, b) => b[1] - a[1]).map(([id, n]) => <li key={id}>{cardName(id)}: {n}</li>)}
                </ul>
              </div>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
