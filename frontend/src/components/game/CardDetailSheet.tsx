import { useState } from "react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { GameCard, KW_LABEL } from "@/components/game/GameCard";
import { affiliationOptions, chooseAffiliation, chooseSpecialization, developedProfile, setCosmetic, specializationOptions, xpToNextLevel } from "@/game/arfr";
import { copyDisplayName, copyTag } from "@/game/collection";
import { CARD_DEFS } from "@/game/data/cards";
import { DEVELOPMENT_RULES } from "@/game/data/config";
import { ACCOMPLISHMENTS, COSMETIC_BACKDROPS, COSMETIC_FRAMES, GODS, SPECIALIZATIONS } from "@/game/data/development";
import { FORMATIONS } from "@/game/data/formations";
import { localRarity } from "@/game/saga";
import type { CardCopy, GameSave } from "@/game/types";
import { nowIso, useCommitSave } from "@/lib/save";

export function CardDetailSheet({ copy, save, onClose }: { copy: CardCopy | null; save: GameSave; onClose: () => void }) {
  return (
    <Sheet open={!!copy} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-xl overflow-y-auto bg-panel" data-testid="card-detail-sheet">
        {copy && <Detail copy={copy} save={save} />}
      </SheetContent>
    </Sheet>
  );
}

function Detail({ copy, save }: { copy: CardCopy; save: GameSave }) {
  const commit = useCommitSave();
  const [pendingGod, setPendingGod] = useState<string | null>(null);
  const def = CARD_DEFS[copy.base_id];
  const d = copy.development;
  const prof = developedProfile(copy.base_id, d.specialization, d.affiliation);
  const xp = xpToNextLevel(d.xp);
  const rarity = localRarity(copy, save.cards);
  const relations = FORMATIONS.filter((f) => f.members.includes(copy.base_id));

  const update = (next: CardCopy, msg: string) =>
    commit.mutate({ ...save, cards: save.cards.map((c) => (c.id === next.id ? next : c)) }, { onSuccess: () => toast.success(msg) });

  const tryDo = (fn: () => CardCopy, msg: string) => {
    try {
      update(fn(), msg);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Not allowed.");
    }
  };

  return (
    <div className="p-4 space-y-6">
      <SheetHeader className="p-0">
        <SheetTitle className="font-heading text-2xl text-bone" data-testid="detail-name">
          {copyDisplayName(copy)}
        </SheetTitle>
        <SheetDescription data-testid="detail-identity">
          {def.name} · copy {copyTag(copy)} · <span className="font-mono text-[11px]">{copy.id.slice(0, 8)}</span> · {def.role}
        </SheetDescription>
      </SheetHeader>

      <div className="flex gap-4">
        <GameCard baseId={copy.base_id} attack={prof.attack} health={prof.health} keywords={prof.keywords} level={d.level} title={d.saga_title} tag={copyTag(copy)} frame={copy.cosmetic.frame} backdrop={copy.cosmetic.backdrop} testId="detail-card" />
        <div className="flex-1 space-y-3 text-sm">
          <p className="text-bone/90">{def.text}</p>
          <p className="text-ash italic text-xs">{def.flavor}</p>
          <div>
            <div className="rune-label">Level {d.level} · {d.xp} XP</div>
            <div className="h-1.5 mt-1 bg-slab rounded-full overflow-hidden" data-testid="detail-xp-bar">
              <div className="h-full bg-gold transition-[width] duration-500" style={{ width: `${Math.round(xp.progress * 100)}%` }} />
            </div>
            <div className="text-[11px] text-ash mt-1">{xp.next ? `Next level at ${xp.next} XP` : "Maximum level"}</div>
          </div>
          <div className="carved p-2 text-xs" data-testid="detail-local-rarity">
            <div className="rune-label text-gold">Local rarity (this collection only)</div>
            <div data-testid="detail-rarity-counts">{rarity.matching} of {rarity.sameBase} local {def.name} copies share this configuration{rarity.unique ? " (unique locally)" : ""}.</div>
            <div className="text-ash">Local population: {rarity.totalLocal} copies. Counts level, specialization, oath, saga title and accomplishments — not cosmetics, serials or raw counters.</div>
            <div className="text-ash mt-1">Not a global statistic.</div>
          </div>
        </div>
      </div>

      <Section title="ARFR · Specialization" note={`Unlocks at level ${DEVELOPMENT_RULES.specializationLevel}. A sidegrade; each option shows its result. Earned retraining is planned but not yet available.`}>
        {d.specialization ? (
          <Badge data-testid="detail-specialization">{SPECIALIZATIONS[d.specialization].name} — {SPECIALIZATIONS[d.specialization].text}</Badge>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {specializationOptions(copy).map((o) => (
              <Button key={o.spec.id} variant="outline" disabled={!o.allowed || commit.isPending} onClick={() => tryDo(() => chooseSpecialization(copy, o.spec.id, nowIso()), `Trained as ${o.spec.name}.`)} data-testid={`spec-option-${o.spec.id}`} className="h-auto flex-col items-start py-2 whitespace-normal text-left">
                <span className="font-semibold">{o.spec.name}</span>
                <span className="text-[11px] text-ash">{o.spec.text}</span>
                <span className="text-[11px] text-bone/80" data-testid={`spec-preview-${o.spec.id}`}>{previewText(o.preview)}</span>
                {o.reason && <span className="text-[10px] text-ash/80" data-testid={`spec-reason-${o.spec.id}`}>{o.reason}</span>}
              </Button>
            ))}
          </div>
        )}
      </Section>

      <Section title="GUÐBAND · Divine affiliation" note={`Unlocks at level ${DEVELOPMENT_RULES.affiliationLevel}. Chosen once, forever.`}>
        {d.affiliation ? (
          <Badge data-testid="detail-affiliation">Sworn to {GODS[d.affiliation].name} ({GODS[d.affiliation].pantheon === "aesir" ? "Æsir" : "Vanir"}) — {GODS[d.affiliation].text}</Badge>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {affiliationOptions(copy).map((o) => (
              <Button key={o.god.id} variant="outline" disabled={!o.allowed || commit.isPending} onClick={() => setPendingGod(o.god.id)} data-testid={`god-option-${o.god.id}`} className="h-auto flex-col items-start py-2 whitespace-normal text-left">
                <span className="font-semibold">{o.god.name} <span className="text-ash font-normal">· {o.god.pantheon === "aesir" ? "Æsir" : "Vanir"}</span></span>
                <span className="text-[11px] text-ash">{o.god.text}</span>
                <span className="text-[11px] text-bone/80" data-testid={`god-preview-${o.god.id}`}>{previewText(o.preview)}</span>
                {o.reason && <span className="text-[10px] text-ash/80" data-testid={`god-reason-${o.god.id}`}>{o.reason}</span>}
              </Button>
            ))}
          </div>
        )}
      </Section>

      <Section title="ÆTT · Relationships" note="Duality needs level 2. Trinity needs level 3, specialization, and affiliations from one pantheon.">
        <ul className="space-y-1 text-sm">
          {relations.map((f) => (
            <li key={f.id} className="flex justify-between gap-2" data-testid={`detail-relation-${f.id}`}>
              <span><span className="text-gold">{f.tier === "trinity" ? "Trinity" : "Duality"}</span> · {f.name}</span>
              <span className="text-ash text-xs text-right">{f.members.filter((m) => m !== copy.base_id).map((m) => CARD_DEFS[m].name).join(" + ")}</span>
            </li>
          ))}
          {!relations.length && <li className="text-ash">Fights as an Individual — no relationship combinations defined.</li>}
        </ul>
      </Section>

      <Section title="Infinite Forge · Cosmetics" note="Earned free through this copy's development. Frames and backdrops mix freely; no combat effect.">
        <div className="grid grid-cols-2 gap-2">
          <Select value={copy.cosmetic.frame} onValueChange={(v: string) => tryDo(() => setCosmetic(copy, v, copy.cosmetic.backdrop), "Frame applied.")}>
            <SelectTrigger data-testid="cosmetic-frame-select"><SelectValue>{(v) => COSMETIC_FRAMES.find((f) => f.id === v)?.name}</SelectValue></SelectTrigger>
            <SelectContent>
              {COSMETIC_FRAMES.map((f) => (
                <SelectItem key={f.id} value={f.id} disabled={d.level < f.unlockLevel} data-testid={`cosmetic-frame-${f.id}`}>
                  {f.name}{d.level < f.unlockLevel ? ` (L${f.unlockLevel})` : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={copy.cosmetic.backdrop} onValueChange={(v: string) => tryDo(() => setCosmetic(copy, copy.cosmetic.frame, v), "Backdrop applied.")}>
            <SelectTrigger data-testid="cosmetic-backdrop-select"><SelectValue>{(v) => COSMETIC_BACKDROPS.find((f) => f.id === v)?.name}</SelectValue></SelectTrigger>
            <SelectContent>
              {COSMETIC_BACKDROPS.map((f) => (
                <SelectItem key={f.id} value={f.id} disabled={d.level < f.unlockLevel} data-testid={`cosmetic-backdrop-${f.id}`}>
                  {f.name}{d.level < f.unlockLevel ? ` (L${f.unlockLevel})` : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </Section>

      <Section title="Accomplishments" note="Earned by this copy alone.">
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
          {ACCOMPLISHMENTS.map((a) => {
            const got = copy.accomplishments.find((x) => x.id === a.id);
            const cur = Math.min(copy.record[a.stat], a.threshold);
            return (
              <li key={a.id} className={got ? "carved p-2" : "p-2 border border-dashed border-edge rounded-sm opacity-70"} data-testid={`accomplishment-${a.id}`}>
                <div className={got ? "text-gold" : "text-bone"}>{a.name}</div>
                <div className="text-[11px] text-ash">{a.text} {got ? "· earned" : `· ${cur}/${a.threshold}`}</div>
              </li>
            );
          })}
        </ul>
      </Section>

      <Section title="Record" note="Combat statistics are stored separately from development and cosmetics.">
        <div className="grid grid-cols-4 gap-2 text-center text-xs" data-testid="detail-record">
          {(["battles", "wins", "kills", "hearth_damage"] as const).map((k) => (
            <div key={k} className="bg-slab rounded-sm p-2">
              <div className="text-lg text-bone font-heading">{copy.record[k]}</div>
              <div className="text-ash">{k.replace("_", " ")}</div>
            </div>
          ))}
        </div>
        <div className="text-[11px] text-ash mt-2">Keywords now: {prof.keywords.map((k) => KW_LABEL[k]).join(", ") || "none"}</div>
        {!prof.valid && (
          <div className="text-[11px] text-hearth mt-1" data-testid="detail-legacy-notice">
            Developed under earlier rules ({prof.blockers.join(" ")}). Kept unchanged to preserve earned progression.
          </div>
        )}
      </Section>

      <Section title="Saga" note="This copy's permanent history.">
        <ol className="space-y-2 border-l border-bronze/40 pl-3" data-testid="detail-history">
          {[...copy.history].reverse().map((h, i) => (
            <li key={i} className="text-sm">
              <div className="text-bone/90">{h.text}</div>
              <div className="text-[10px] text-ash">{new Date(h.at).toLocaleString()} · {h.kind}</div>
            </li>
          ))}
        </ol>
      </Section>

      <Dialog open={!!pendingGod} onOpenChange={(o) => !o && setPendingGod(null)}>
        <DialogContent data-testid="god-confirm-dialog">
          <DialogHeader>
            <DialogTitle>Swear an eternal oath to {pendingGod ? GODS[pendingGod].name : ""}?</DialogTitle>
            <DialogDescription>Divine affiliation is permanent for this copy ({copyTag(copy)}). It can never be changed or removed. Other copies are unaffected.</DialogDescription>
          </DialogHeader>
          {pendingGod && (() => {
            const g = GODS[pendingGod];
            const after = developedProfile(copy.base_id, d.specialization, g.id);
            const def = CARD_DEFS[copy.base_id];
            return (
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm" data-testid="god-confirm-summary">
                <dt className="text-ash">Now</dt><dd data-testid="god-confirm-before">{previewText(prof)}</dd>
                <dt className="text-ash">After</dt><dd className="text-bone" data-testid="god-confirm-after">{previewText(after)}</dd>
                <dt className="text-ash">Benefit</dt><dd>{g.keyword ? `Gains ${KW_LABEL[g.keyword]}` : g.attack > 0 ? `+${g.attack} attack` : `+${g.health} health`}</dd>
                <dt className="text-ash">Tradeoff</dt><dd>{[g.attack < 0 && `${g.attack} attack`, g.health < 0 && `${g.health} health`].filter(Boolean).join(", ") || "none"}</dd>
                <dt className="text-ash">Abilities</dt><dd>{def.text} (unchanged)</dd>
                <dt className="text-ash">Trinity</dt><dd>Counts as {g.pantheon === "aesir" ? "Æsir" : "Vanir"}: Trinity partners must share this pantheon.</dd>
              </dl>
            );
          })()}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setPendingGod(null)} data-testid="god-confirm-cancel">Not yet</Button>
            <Button
              onClick={() => {
                const g = pendingGod!;
                setPendingGod(null);
                tryDo(() => chooseAffiliation(copy, g, nowIso()), `Sworn to ${GODS[g].name}.`);
              }}
              data-testid="god-confirm-accept"
            >
              Swear the oath
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function previewText(p: { attack: number; health: number; keywords: string[] }) {
  const kw = p.keywords.map((k) => KW_LABEL[k as keyof typeof KW_LABEL]).join(", ");
  return `→ ${p.attack} attack / ${p.health} health${kw ? ` · ${kw}` : ""}`;
}

function Section({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="text-lg text-bone">{title}</h3>
      <p className="text-[11px] text-ash mb-2">{note}</p>
      {children}
    </section>
  );
}
