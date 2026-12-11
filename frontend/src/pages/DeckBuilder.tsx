import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2, Wand2, Check, X } from "lucide-react";
import { AppShell, NeedsSave } from "@/components/game/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { deckFormationReport } from "@/game/aett";
import { developedProfile } from "@/game/arfr";
import { copyDisplayName, copyTag, newId } from "@/game/collection";
import { CARD_DEFS } from "@/game/data/cards";
import { RULES } from "@/game/data/config";
import { validateDeck } from "@/game/deck";
import type { CardCopy, Deck, GameSave } from "@/game/types";
import { nowIso, useCommitSave, useSave } from "@/lib/save";
import { cn } from "@/lib/utils";

interface Draft {
  id: string;
  name: string;
  card_ids: string[];
  isNew: boolean;
}

export default function DeckBuilder() {
  const save = useSave();
  return (
    <AppShell wide>
      <div className="rune-label">War-table</div>
      <h1 className="text-4xl text-bone mb-6">Deck Builder</h1>
      {save.data ? <Builder save={save.data} /> : !save.isPending && <NeedsSave error={save.isError} />}
    </AppShell>
  );
}

function Builder({ save }: { save: GameSave }) {
  const commit = useCommitSave();
  const byId = useMemo(() => new Map(save.cards.map((c) => [c.id, c])), [save.cards]);
  const [draft, setDraft] = useState<Draft | null>(() => (save.decks[0] ? { ...save.decks[0], isNew: false } : null));
  const [q, setQ] = useState("");

  const inDeck = new Set(draft?.card_ids ?? []);
  const deckCopies = (draft?.card_ids ?? []).map((id) => byId.get(id)).filter((c): c is CardCopy => !!c);
  const validation = draft ? validateDeck(draft, byId) : null;
  const report = useMemo(() => deckFormationReport(deckCopies), [deckCopies]);
  const perBase = (base: string) => deckCopies.filter((c) => c.base_id === base).length;

  const toggle = (c: CardCopy) => {
    if (!draft) return;
    if (inDeck.has(c.id)) return setDraft({ ...draft, card_ids: draft.card_ids.filter((x) => x !== c.id) });
    if (draft.card_ids.length >= RULES.deckSize) return toast.error(`A deck holds exactly ${RULES.deckSize} cards.`);
    if (perBase(c.base_id) >= RULES.maxCopiesPerBaseInDeck) return toast.error(`Max ${RULES.maxCopiesPerBaseInDeck} copies of ${CARD_DEFS[c.base_id].name}.`);
    setDraft({ ...draft, card_ids: [...draft.card_ids, c.id] });
  };

  const autofill = () => {
    if (!draft) return;
    const ids = [...draft.card_ids];
    const counts: Record<string, number> = {};
    for (const id of ids) counts[byId.get(id)!.base_id] = (counts[byId.get(id)!.base_id] ?? 0) + 1;
    const pool = [...save.cards].filter((c) => !ids.includes(c.id)).sort((a, b) => b.development.xp - a.development.xp || a.serial - b.serial);
    for (const c of pool) {
      if (ids.length >= RULES.deckSize) break;
      if ((counts[c.base_id] ?? 0) >= RULES.maxCopiesPerBaseInDeck) continue;
      ids.push(c.id);
      counts[c.base_id] = (counts[c.base_id] ?? 0) + 1;
    }
    setDraft({ ...draft, card_ids: ids });
  };

  const persist = () => {
    if (!draft) return;
    const deck: Deck = { id: draft.id, name: draft.name.trim() || "Unnamed warband", card_ids: draft.card_ids, updated_at: nowIso() };
    const decks = draft.isNew ? [...save.decks, deck] : save.decks.map((d) => (d.id === deck.id ? deck : d));
    commit.mutate({ ...save, decks }, { onSuccess: () => { toast.success(`Deck "${deck.name}" saved.`); setDraft({ ...deck, isNew: false }); } });
  };

  const remove = () => {
    if (!draft) return;
    if (draft.isNew) return setDraft(null);
    commit.mutate({ ...save, decks: save.decks.filter((d) => d.id !== draft.id) }, { onSuccess: () => { toast.success("Deck removed."); setDraft(null); } });
  };

  const pool = save.cards.filter((c) => !q || copyDisplayName(c).toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr_1fr_340px] gap-4">
      {/* deck list */}
      <aside className="carved p-3 space-y-2 h-fit" data-testid="deck-list">
        <div className="rune-label mb-1">Your decks</div>
        {save.decks.map((d) => {
          const ok = validateDeck(d, byId).valid;
          return (
            <button key={d.id} onClick={() => setDraft({ ...d, isNew: false })} data-testid={`deck-list-item-${d.id}`} className={cn("w-full text-left px-2 py-2 rounded-sm text-sm transition-colors duration-200", draft?.id === d.id ? "bg-secondary text-gold" : "hover:bg-secondary/60")}>
              <div className="truncate">{d.name}</div>
              <div className="text-[11px] text-ash">{d.card_ids.length}/{RULES.deckSize} · {ok ? "battle-ready" : "incomplete"}</div>
            </button>
          );
        })}
        <Button variant="outline" size="sm" className="w-full" onClick={() => setDraft({ id: newId(), name: "New warband", card_ids: [], isNew: true })} data-testid="deck-new-button">
          <Plus className="size-4" /> New deck
        </Button>
      </aside>

      {!draft ? (
        <div className="lg:col-span-3 text-ash p-6" data-testid="deck-none-selected">Select or create a deck.</div>
      ) : (
        <>
          {/* reserve */}
          <section className="carved p-3 min-h-0" data-testid="deck-reserve">
            <div className="flex items-center gap-2 mb-2">
              <div className="rune-label mr-auto">Reserve · {save.cards.length} copies</div>
              <Input className="h-8 w-36" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} data-testid="deck-reserve-search-input" />
            </div>
            <ul className="space-y-1 max-h-[62vh] overflow-y-auto pr-1">
              {pool.map((c) => <CopyRow key={c.id} copy={c} active={inDeck.has(c.id)} onClick={() => toggle(c)} testId={`reserve-card-${c.serial}`} />)}
            </ul>
          </section>

          {/* deck */}
          <section className="carved p-3" data-testid="deck-editor">
            <div className="flex gap-2 mb-3">
              <Input value={draft.name} maxLength={40} onChange={(e) => setDraft({ ...draft, name: e.target.value })} data-testid="deck-name-input" />
              <Button size="icon" variant="ghost" onClick={remove} title="Delete deck" data-testid="deck-delete-button"><Trash2 className="size-4" /></Button>
            </div>
            <div className="flex items-center gap-2 mb-2">
              <span className={cn("font-heading text-2xl", draft.card_ids.length === RULES.deckSize ? "text-hp" : "text-gold")} data-testid="deck-count">
                {draft.card_ids.length}/{RULES.deckSize}
              </span>
              <Button size="sm" variant="outline" onClick={autofill} className="ml-auto" data-testid="deck-autofill-button"><Wand2 className="size-4" /> Fill</Button>
              <Button size="sm" variant="outline" onClick={() => setDraft({ ...draft, card_ids: [] })} data-testid="deck-clear-button">Clear</Button>
              <Button size="sm" onClick={persist} disabled={commit.isPending} data-testid="deck-save-button">Save deck</Button>
            </div>
            {validation && !validation.valid && (
              <ul className="text-xs text-hearth mb-2" data-testid="deck-validation-errors">
                {validation.errors.map((e) => <li key={e}>{e}</li>)}
              </ul>
            )}
            {validation?.valid && <div className="text-xs text-hp mb-2" data-testid="deck-valid">Battle-ready.</div>}
            <ul className="space-y-1 max-h-[54vh] overflow-y-auto pr-1">
              {[...deckCopies].sort((a, b) => CARD_DEFS[a.base_id].cost - CARD_DEFS[b.base_id].cost || a.serial - b.serial).map((c) => (
                <CopyRow key={c.id} copy={c} active onClick={() => toggle(c)} testId={`deck-card-${c.serial}`} />
              ))}
            </ul>
          </section>

          {/* validator */}
          <aside className="carved p-3 h-fit" data-testid="formation-validator">
            <div className="rune-label mb-2">ÆTT formation check</div>
            <p className="text-xs text-ash mb-3">Individual: every card always fights on its own abilities. Relationships require developed copies on the battlefield together; a Trinity replaces its Dualities.</p>
            <ul className="space-y-2">
              {report.map((r) => (
                <li key={r.formation.id} className="text-sm border-b border-edge/60 pb-2" data-testid={`formation-report-${r.formation.id}`}>
                  <div className="flex items-center gap-2">
                    {r.status === "eligible" ? <Check className="size-4 text-hp" /> : <X className="size-4 text-ash" />}
                    <span className="text-bone">{r.formation.name}</span>
                    <Badge variant="outline" className="ml-auto text-[10px]">{r.formation.tier === "trinity" ? "Trinity" : "Duality"}</Badge>
                  </div>
                  <div className="text-[11px] text-ash pl-6">{r.formation.text}</div>
                  <div className="text-[11px] pl-6" data-testid={`formation-status-${r.formation.id}`}>
                    {r.status === "eligible" && <span className="text-hp">Eligible{r.supersededBy.length ? ` · replaced by ${r.supersededBy.join(", ")} when all three deploy` : ""}</span>}
                    {r.status !== "eligible" && <span className="text-ash">{r.reasons.join(" · ")}</span>}
                  </div>
                </li>
              ))}
            </ul>
          </aside>
        </>
      )}
    </div>
  );
}

function CopyRow({ copy, active, onClick, testId }: { copy: CardCopy; active: boolean; onClick: () => void; testId: string }) {
  const def = CARD_DEFS[copy.base_id];
  const p = developedProfile(copy.base_id, copy.development.specialization, copy.development.affiliation);
  return (
    <li>
      <button onClick={onClick} data-testid={testId} className={cn("w-full flex items-center gap-2 px-2 py-1.5 rounded-sm text-left text-sm transition-colors duration-150", active ? "bg-bronze/15 border border-bronze/40" : "border border-transparent hover:bg-secondary")}>
        <span className="grid place-items-center size-6 rounded-full bg-[#0e1a26] border border-rune text-rune text-xs font-bold shrink-0">{def.cost}</span>
        <img src={def.art} alt="" className="size-7 rounded-sm object-cover object-top shrink-0" />
        <span className="truncate flex-1">{copyDisplayName(copy)}</span>
        <span className="text-[10px] text-ash font-mono">{copyTag(copy)}</span>
        <span className="text-[10px] text-gold">L{copy.development.level}</span>
        <span className="text-xs text-atk w-6 text-right">{p.attack}</span>
        <span className="text-xs text-hp w-5">{p.health}</span>
      </button>
    </li>
  );
}
