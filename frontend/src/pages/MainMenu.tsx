import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Swords, Library, Layers, ScrollText, BookOpen } from "lucide-react";
import { AppShell } from "@/components/game/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createStarterSave } from "@/game/collection";
import { distinctConfigurations } from "@/game/saga";
import { nowIso, useCommitSave, useSave } from "@/lib/save";
import { cn } from "@/lib/utils";

const MENU = [
  { to: "/battle", label: "Begin Battle", text: "Face MÍMIR in turn-based PvE combat.", icon: Swords, id: "battle", primary: true },
  { to: "/collection", label: "Collection", text: "Every copy, its development and saga.", icon: Library, id: "collection" },
  { to: "/decks", label: "Deck Builder", text: "Forge 30-card warbands. Check formations.", icon: Layers, id: "decks" },
  { to: "/chronicle", label: "Chronicle", text: "Export, import, backups and recovery.", icon: ScrollText, id: "chronicle" },
  { to: "/codex", label: "Codex", text: "Rules, guidance and balance simulation.", icon: BookOpen, id: "codex" },
];

export default function MainMenu() {
  const save = useSave();
  const commit = useCommitSave();
  const [name, setName] = useState("");

  const begin = () => {
    const s = createStarterSave(nowIso(), name.trim() || "Wanderer");
    commit.mutate(s, { onSuccess: () => toast.success("Your warband of 40 has gathered.") });
  };

  return (
    <AppShell>
      <section
        className="relative overflow-hidden rounded-md border border-edge min-h-[420px] flex"
        style={{ backgroundImage: "url(/art/menu_backdrop.webp)", backgroundSize: "cover", backgroundPosition: "center right" }}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-iron via-iron/85 to-iron/20" />
        <div className="relative z-10 p-6 md:p-12 max-w-2xl flex flex-col justify-center animate-rise">
          <div className="rune-label mb-3">ᚹᚨᚱ · War of the Nine Realms</div>
          <h1 className="text-5xl md:text-6xl text-bone" data-testid="menu-title">
            RÚNSTRÍÐ
          </h1>
          <p className="mt-3 text-ash max-w-md">Forge your warriors. Choose your gods. Earn your honor. Write your saga.</p>
          <div className="knot-divider my-6 max-w-sm" />

          {save.isPending && <p className="text-ash text-sm">Reading the runes…</p>}
          {save.isError && (
            <p className="text-hearth text-sm" data-testid="menu-offline">
              The saga archive is unreachable right now. Please try again shortly.
            </p>
          )}
          {save.data === null && (
            <div className="flex flex-col sm:flex-row gap-2 max-w-md" data-testid="begin-saga-form">
              <Input
                placeholder="Your name (optional)"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={40}
                data-testid="begin-saga-name-input"
              />
              <Button onClick={begin} disabled={commit.isPending} data-testid="begin-saga-button">
                Begin your saga
              </Button>
            </div>
          )}
          {save.data && (
            <div className="grid grid-cols-3 gap-4 max-w-md text-sm" data-testid="menu-profile-stats">
              <Stat label="Battles" value={save.data.profile.battles} id="battles" />
              <Stat label="Victories" value={save.data.profile.wins} id="wins" />
              <Stat label="Card copies" value={save.data.cards.length} id="copies" />
            </div>
          )}
        </div>
      </section>

      {save.data && (
        <section className="mt-8 grid grid-cols-1 md:grid-cols-6 gap-4" data-testid="menu-grid">
          {MENU.map((m) => (
            <Link
              key={m.to}
              to={m.to}
              data-testid={`menu-${m.id}-link`}
              className={cn(
                "carved group p-5 transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-bronze/60",
                m.primary ? "md:col-span-3 md:row-span-2 flex flex-col justify-end min-h-[180px]" : "md:col-span-3 lg:col-span-3",
              )}
            >
              <m.icon className={cn("text-gold mb-3", m.primary ? "size-9" : "size-6")} />
              <div className={cn("font-heading text-bone", m.primary ? "text-3xl" : "text-xl")}>{m.label}</div>
              <div className="text-ash text-sm mt-1">{m.text}</div>
            </Link>
          ))}
          <div className="md:col-span-6 text-xs text-ash" data-testid="menu-local-note">
            LOCAL collection: {distinctConfigurations(save.data.cards)} distinct card configurations among your {save.data.cards.length} copies. All gameplay is free — cosmetics are earned, never sold for power.
          </div>
        </section>
      )}
    </AppShell>
  );
}

function Stat({ label, value, id }: { label: string; value: number; id: string }) {
  return (
    <div>
      <div className="rune-label">{label}</div>
      <div className="font-heading text-2xl text-gold" data-testid={`menu-stat-${id}`}>
        {value}
      </div>
    </div>
  );
}
