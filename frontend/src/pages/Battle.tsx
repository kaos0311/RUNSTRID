import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Flame, Gem, Layers, Sparkles, Flag } from "lucide-react";
import { AppShell, NeedsSave } from "@/components/game/AppShell";
import { GameCard } from "@/components/game/GameCard";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { applyBattleOutcome, type CopyReport } from "@/game/arfr";
import { copyDisplayName, copyTag } from "@/game/collection";
import {
  abilityStatus,
  applyAction,
  canAttackNow,
  createBattle,
  legalAttackTargets,
  RuleError,
  unitAttack,
  unitHealth,
  unitKeywords,
  unitMaxHealth,
  type Action,
  type BattleState,
  type Side,
  type Unit,
} from "@/game/combat";
import { CARD_DEFS } from "@/game/data/cards";
import { RULES } from "@/game/data/config";
import { ACCOMPLISHMENTS } from "@/game/data/development";
import { FORMATION_BY_ID } from "@/game/data/formations";
import { buildOpponentDeck, copyToBattleCard, validateDeck } from "@/game/deck";
import { DIFFICULTIES, runAiTurn, updateMemory, type Difficulty } from "@/game/mimir";
import type { GameSave } from "@/game/types";
import { nowIso, useCommitSave, useSave } from "@/lib/save";
import { cn } from "@/lib/utils";

export default function Battle() {
  const save = useSave();
  return (
    <AppShell wide>
      {save.data ? <BattleRoot save={save.data} /> : !save.isPending && <NeedsSave error={save.isError} />}
    </AppShell>
  );
}

type Outcome = "win" | "loss" | "draw";

function BattleRoot({ save }: { save: GameSave }) {
  const commit = useCommitSave();
  const byId = useMemo(() => new Map(save.cards.map((c) => [c.id, c])), [save.cards]);
  const readyDecks = save.decks.filter((d) => validateDeck(d, byId).valid);
  const [deckId, setDeckId] = useState(readyDecks[0]?.id ?? "");
  const [difficulty, setDifficulty] = useState<Difficulty>("novice");
  const [battle, setBattle] = useState<BattleState | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [result, setResult] = useState<{ outcome: Outcome; reports: CopyReport[] } | null>(null);
  const committed = useRef(false);
  const saveRef = useRef(save);
  saveRef.current = save;

  const start = () => {
    const deck = save.decks.find((d) => d.id === deckId);
    if (!deck || !validateDeck(deck, byId).valid) return toast.error(`Choose a battle-ready ${RULES.deckSize}-card deck.`);
    const seed = Math.floor(Math.random() * 2 ** 31);
    committed.current = false;
    setResult(null);
    setSelected(null);
    setBattle(createBattle({ seed, playerDeck: deck.card_ids.map((id) => copyToBattleCard(byId.get(id)!)), aiDeck: buildOpponentDeck() }));
  };

  // MÍMIR's turn: compute from its fair view, then reveal step by step.
  useEffect(() => {
    if (!battle || battle.winner || battle.active !== "ai") return;
    const steps = runAiTurn(battle, "ai", difficulty, saveRef.current.mimir);
    const timers = steps.map((st, i) => setTimeout(() => setBattle(st), 500 * (i + 1)));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [battle?.turn, battle?.active, battle?.winner]);

  // Battle end: record development once.
  useEffect(() => {
    if (!battle?.winner || committed.current) return;
    committed.current = true;
    const outcome: Outcome = battle.winner === "player" ? "win" : battle.winner === "ai" ? "loss" : "draw";
    const base = saveRef.current;
    const { save: next, reports } = applyBattleOutcome(base, {
      outcome,
      copyStats: battle.copyStats,
      now: nowIso(),
      opponentLabel: `MÍMIR (${DIFFICULTIES.find((d) => d.id === difficulty)!.name})`,
      conceded: battle.concededBy === "player",
    });
    commit.mutate({ ...next, mimir: updateMemory(next.mimir, battle) });
    setResult({ outcome, reports });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [battle?.winner]);

  if (!battle) {
    return (
      <div className="max-w-2xl" data-testid="battle-setup">
        <div className="rune-label">Player versus MÍMIR</div>
        <h1 className="text-4xl text-bone mb-6">Prepare for battle</h1>
        <div className="carved p-5 space-y-5">
          <div>
            <div className="rune-label mb-2">Warband</div>
            {readyDecks.length ? (
              <Select value={deckId} onValueChange={(v: string) => setDeckId(v)}>
                <SelectTrigger className="w-full" data-testid="battle-deck-select">
                  <SelectValue>{(v) => save.decks.find((d) => d.id === v)?.name ?? "Choose a deck"}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {readyDecks.map((d) => (
                    <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <p className="text-sm text-ash" data-testid="battle-no-deck">
                No battle-ready deck. <Link to="/decks" className="text-gold underline">Build a {RULES.deckSize}-card deck</Link>.
              </p>
            )}
          </div>
          <div>
            <div className="rune-label mb-2">MÍMIR difficulty</div>
            <div className="grid sm:grid-cols-3 gap-2">
              {DIFFICULTIES.map((d) => (
                <button key={d.id} onClick={() => setDifficulty(d.id)} data-testid={`difficulty-${d.id}`} className={cn("text-left p-3 rounded-sm border transition-colors duration-200", difficulty === d.id ? "border-bronze bg-bronze/10" : "border-edge hover:border-bronze/50")}>
                  <div className="font-heading text-bone">{d.name}</div>
                  <div className="text-[11px] text-ash mt-1">{d.text}</div>
                </button>
              ))}
            </div>
            <p className="text-[11px] text-ash mt-2">MÍMIR never sees your hand or deck order and never alters draws. Its opponent deck is undeveloped base cards.</p>
          </div>
          <Button size="lg" onClick={start} disabled={!readyDecks.length} data-testid="battle-start-button">Enter the battlefield</Button>
        </div>
      </div>
    );
  }

  const me = battle.players.player;
  const foe = battle.players.ai;
  const myTurn = battle.active === "player" && !battle.winner;
  const attacker = selected ? me.board.find((u) => u.uid === selected) ?? null : null;
  const targets = attacker ? legalAttackTargets(battle, attacker) : [];
  const canHitHearth = targets.some((t) => t.kind === "hearth");
  const canHitUnit = (uid: string) => targets.some((t) => t.kind === "unit" && t.uid === uid);

  const act = (a: Action) => {
    try {
      setBattle(applyAction(battle, a));
      setSelected(null);
    } catch (e) {
      if (e instanceof RuleError) toast.error(e.message);
      else throw e;
    }
  };

  const copyName = (copyId: string) => {
    const c = byId.get(copyId);
    return c ? `${copyDisplayName(c)} ${copyTag(c)}` : copyId;
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-4" data-testid="battle-board">
      <div className="space-y-3">
        {RULES.suddenDeathFromTurn > 0 && battle.turn >= RULES.suddenDeathFromTurn - RULES.suddenDeathWarningTurns && (
          <div className="carved px-3 py-2 text-sm text-rune" data-testid="battle-fimbulwinter-banner">
            {battle.turn >= RULES.suddenDeathFromTurn
              ? "Fimbulwinter: at the start of every round both Hearths suffer the same, rising frost damage."
              : `Fimbulwinter approaches: from turn ${RULES.suddenDeathFromTurn} (now ${battle.turn}), both Hearths suffer rising frost damage at the start of every round.`}
          </div>
        )}
        {/* Enemy */}
        <SideBar side="ai" hearth={foe.hearth} rune={foe.rune} runeMax={foe.runeMax} deck={foe.deck.length} hand={foe.hand.length} targetable={!!attacker && canHitHearth} onHearth={() => attacker && act({ type: "attack", side: "player", attackerUid: attacker.uid, target: { kind: "hearth" } })} active={battle.active === "ai"} />
        <BoardRow testId="ai-board">
          {foe.board.map((u) => (
            <UnitView key={u.uid} u={u} testId={`ai-unit-${u.uid}`} targetable={!!attacker && canHitUnit(u.uid)} onClick={() => attacker && act({ type: "attack", side: "player", attackerUid: attacker.uid, target: { kind: "unit", uid: u.uid } })} />
          ))}
        </BoardRow>
        <div className="knot-divider" />
        <BoardRow testId="player-board">
          {me.board.map((u) => {
            const ab = CARD_DEFS[u.baseId].active;
            const st = abilityStatus(battle, u);
            return (
              <div key={u.uid} className="flex flex-col items-center gap-1">
                <UnitView u={u} testId={`player-unit-${u.uid}`} selected={selected === u.uid} actionable={myTurn && canAttackNow(u)} onClick={() => myTurn && canAttackNow(u) && setSelected(selected === u.uid ? null : u.uid)} />
                {ab && (
                  <Button size="xs" variant="outline" disabled={!myTurn || !st.usable} title={st.reason ?? ab.text} onClick={() => act({ type: "ability", side: "player", unitUid: u.uid })} data-testid={`ability-${u.uid}`} className="w-[104px] text-[10px]">
                    <Sparkles className="size-3" /> {ab.name} ({ab.cost}){u.cooldown > 0 ? ` · ${u.cooldown}` : ""}
                  </Button>
                )}
              </div>
            );
          })}
        </BoardRow>
        <SideBar side="player" hearth={me.hearth} rune={me.rune} runeMax={me.runeMax} deck={me.deck.length} hand={me.hand.length} active={myTurn}>
          <Button onClick={() => act({ type: "endTurn", side: "player" })} disabled={!myTurn} data-testid="end-turn-button" className="ml-auto">
            {myTurn ? "End turn" : battle.winner ? "Battle over" : "MÍMIR is thinking…"}
          </Button>
        </SideBar>
        <div className="flex gap-2 overflow-x-auto pb-2 pt-1" data-testid="player-hand">
          {me.hand.map((c) => {
            const affordable = CARD_DEFS[c.baseId].cost <= me.rune && me.board.length < RULES.battlefieldSize;
            const copy = c.copyId ? byId.get(c.copyId) : undefined;
            return (
              <GameCard
                key={c.uid}
                baseId={c.baseId}
                size="sm"
                level={c.level}
                title={copy?.development.saga_title}
                frame={copy?.cosmetic.frame}
                backdrop={copy?.cosmetic.backdrop}
                actionable={myTurn && affordable}
                dimmed={!affordable}
                onClick={() => myTurn && act({ type: "play", side: "player", cardUid: c.uid })}
                testId={`hand-card-${c.uid}`}
              />
            );
          })}
          {!me.hand.length && <span className="text-ash text-sm">Your hand is empty.</span>}
        </div>
        <p className="text-[11px] text-ash">
          {attacker ? "Choose a glowing target. Guard units must be attacked first." : "Click a card in hand to deploy it. Click a ready (blue-glowing) unit, then a target, to attack."}
        </p>
      </div>

      <aside className="space-y-3">
        <div className="carved p-3" data-testid="active-formations">
          <div className="rune-label mb-2 flex items-center gap-1"><Layers className="size-3" /> Active formations</div>
          {(["player", "ai"] as Side[]).map((s) => {
            const ids = [...new Set(battle.players[s].board.map((u) => u.formationId).filter(Boolean))] as string[];
            return (
              <div key={s} className="text-sm mb-1">
                <span className="text-ash">{s === "player" ? "You" : "MÍMIR"}: </span>
                {ids.length ? ids.map((id) => <span key={id} className="text-gold">{FORMATION_BY_ID[id].name} </span>) : <span className="text-ash">Individual</span>}
              </div>
            );
          })}
        </div>
        <div className="carved p-3" data-testid="combat-log">
          <div className="rune-label mb-2">Saga of this battle · seed {battle.seed}</div>
          <ol aria-live="polite" className="text-xs space-y-1 max-h-[46vh] overflow-y-auto flex flex-col-reverse">
            {[...battle.log].reverse().slice(0, 80).map((l, i) => (
              <li key={i} className={l.side === "ai" ? "text-[#f0a08f]" : l.side === "player" ? "text-bone" : "text-gold"}>
                <span className="text-ash">T{l.turn} </span>{l.side === "ai" ? "MÍMIR: " : ""}{l.text}
              </li>
            ))}
          </ol>
        </div>
        <Button variant="ghost" size="sm" disabled={!!battle.winner} onClick={() => act({ type: "concede", side: "player" })} data-testid="concede-button">
          <Flag className="size-4" /> Concede
        </Button>
      </aside>

      <Dialog open={!!result} onOpenChange={() => undefined}>
        <DialogContent showCloseButton={false} data-testid="battle-result-dialog" className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-3xl font-heading" data-testid="battle-result-title">
              {result?.outcome === "win" ? "Victory" : result?.outcome === "loss" ? "Defeat" : "Draw"}
            </DialogTitle>
            <DialogDescription>{commit.isPending ? "Recording the saga…" : commit.isError ? "Progress could not be saved." : battle.concededBy === "player" ? "You conceded — no development is awarded for conceded battles." : "Development recorded for every copy that took the field."}</DialogDescription>
          </DialogHeader>
          <ul className="space-y-2 max-h-[50vh] overflow-y-auto text-sm" data-testid="battle-result-reports">
            {result?.reports.map((r) => (
              <li key={r.copyId} className="flex flex-wrap gap-x-2 border-b border-edge/60 pb-1">
                <span className="text-bone">{copyName(r.copyId)}</span>
                <span className="text-gold">+{r.xpGained} XP</span>
                {r.levelAfter > r.levelBefore && <span className="text-hp">Level {r.levelAfter}!</span>}
                {r.newAccomplishments.map((a) => <span key={a} className="text-rune">★ {ACCOMPLISHMENTS.find((x) => x.id === a)?.name}</span>)}
                {r.titleEarned && <span className="text-gold">Saga name: {r.titleEarned}</span>}
              </li>
            ))}
            {result && !result.reports.length && <li className="text-ash">{battle.concededBy === "player" ? "Conceded battles count as a loss and award no XP or accomplishments." : "No copies took the field."}</li>}
          </ul>
          <DialogFooter>
            <Link to="/collection" className={buttonVariants({ variant: "ghost" })} data-testid="battle-result-collection-link">View collection</Link>
            <Button onClick={() => { setBattle(null); setResult(null); }} disabled={commit.isPending} data-testid="battle-result-again-button">Battle again</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function BoardRow({ children, testId }: { children: React.ReactNode; testId: string }) {
  return (
    <div role="region" aria-label={testId} data-testid={testId} className="min-h-[170px] rounded-md border border-edge bg-[#101419] p-2 flex flex-wrap gap-2 items-start">
      {children}
    </div>
  );
}

function UnitView({ u, testId, ...rest }: { u: Unit; testId: string; selected?: boolean; actionable?: boolean; targetable?: boolean; onClick?: () => void }) {
  const fname = u.formationId ? FORMATION_BY_ID[u.formationId].name : null;
  return (
    <div className="animate-rise">
      <GameCard baseId={u.baseId} size="sm" attack={unitAttack(u)} health={unitHealth(u)} maxHealth={unitMaxHealth(u)} keywords={unitKeywords(u)} level={u.level} badge={fname ?? (u.exhausted ? "Not ready" : null)} testId={testId} {...rest} />
    </div>
  );
}

function SideBar(p: { side: Side; hearth: number; rune: number; runeMax: number; deck: number; hand: number; active: boolean; targetable?: boolean; onHearth?: () => void; children?: React.ReactNode }) {
  return (
    <div className={cn("carved flex flex-wrap items-center gap-4 px-3 py-2", p.active && "border-bronze/60")} data-testid={`${p.side}-bar`}>
      <button
        key={p.hearth}
        onClick={p.onHearth}
        disabled={!p.targetable}
        data-testid={`${p.side}-hearth`}
        data-targetable={p.targetable ? "true" : "false"}
        className={cn("flex items-center gap-2 rounded-sm px-2 py-1 animate-hearth-hit", p.targetable ? "ring-2 ring-[#ff8c42] cursor-crosshair" : "")}
      >
        <Flame className="size-5 text-hearth" />
        <span className="font-heading text-2xl text-bone" data-testid={`${p.side}-hearth-value`}>{p.hearth}</span>
        <span className="text-xs text-ash">/ {RULES.maxHearth} Hearth</span>
      </button>
      <div className="flex items-center gap-1" data-testid={`${p.side}-rune`}>
        <Gem className="size-4 text-rune" />
        <span className="text-bone font-semibold" data-testid={`${p.side}-rune-value`}>{p.rune}/{p.runeMax}</span>
        <span className="text-xs text-ash">Rune Power</span>
      </div>
      <span className="text-xs text-ash">{p.side === "ai" ? "MÍMIR" : "You"} · hand {p.hand}/{RULES.maxHandSize} · deck {p.deck}</span>
      {p.children}
    </div>
  );
}
