import { useMemo, useState } from "react";
import { AppShell, NeedsSave } from "@/components/game/AppShell";
import { CardDetailSheet } from "@/components/game/CardDetailSheet";
import { GameCard } from "@/components/game/GameCard";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { developedProfile } from "@/game/arfr";
import { copyDisplayName, copyTag } from "@/game/collection";
import { CARD_DEFS } from "@/game/data/cards";
import { distinctConfigurations, localRarity } from "@/game/saga";
import { useSave } from "@/lib/save";

const SORTS: Record<string, string> = { serial: "Serial", level: "Level", cost: "Rune cost" };

export default function Collection() {
  const save = useSave();
  const [group, setGroup] = useState("all");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("serial");
  const [openId, setOpenId] = useState<string | null>(null);

  const cards = useMemo(() => {
    const list = (save.data?.cards ?? []).filter((c) => {
      const def = CARD_DEFS[c.base_id];
      if (group !== "all" && def.group !== group) return false;
      return !q || copyDisplayName(c).toLowerCase().includes(q.toLowerCase()) || def.name.toLowerCase().includes(q.toLowerCase());
    });
    const key = (c: (typeof list)[number]) => (sort === "level" ? -c.development.level * 1000 - c.development.xp : sort === "cost" ? CARD_DEFS[c.base_id].cost : c.serial);
    return [...list].sort((a, b) => key(a) - key(b) || a.serial - b.serial);
  }, [save.data, group, q, sort]);

  const open = save.data?.cards.find((c) => c.id === openId) ?? null;

  return (
    <AppShell>
      <div className="flex flex-wrap items-end gap-4 mb-6">
        <div className="mr-auto">
          <div className="rune-label">Armory vault</div>
          <h1 className="text-4xl text-bone">Collection</h1>
          {save.data && (
            <p className="text-ash text-sm mt-1" data-testid="collection-summary">
              {save.data.cards.length} individual copies · {distinctConfigurations(save.data.cards)} distinct configurations (LOCAL)
            </p>
          )}
        </div>
        <Tabs value={group} onValueChange={(v) => setGroup(String(v))}>
          <TabsList>
            <TabsTrigger value="all" data-testid="collection-filter-all">All</TabsTrigger>
            <TabsTrigger value="named" data-testid="collection-filter-named">Named</TabsTrigger>
            <TabsTrigger value="general" data-testid="collection-filter-general">General</TabsTrigger>
          </TabsList>
        </Tabs>
        <Input className="w-48" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} data-testid="collection-search-input" />
        <Select value={sort} onValueChange={(v: string) => setSort(v)}>
          <SelectTrigger className="w-36" data-testid="collection-sort-select"><SelectValue>{(v) => SORTS[v as string]}</SelectValue></SelectTrigger>
          <SelectContent>
            {Object.entries(SORTS).map(([k, v]) => (
              <SelectItem key={k} value={k}>{v}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {!save.data && !save.isPending && <NeedsSave error={save.isError} />}
      {save.data && (
        <div className="flex flex-wrap gap-4" role="grid" data-testid="collection-grid">
          {cards.map((c) => {
            const p = developedProfile(c.base_id, c.development.specialization, c.development.affiliation);
            const r = localRarity(c, save.data!.cards);
            return (
              <GameCard
                key={c.id}
                baseId={c.base_id}
                attack={p.attack}
                health={p.health}
                keywords={p.keywords}
                level={c.development.level}
                title={c.development.saga_title}
                tag={`${copyTag(c)}${r.unique ? " · unique" : ""}`}
                frame={c.cosmetic.frame}
                backdrop={c.cosmetic.backdrop}
                onClick={() => setOpenId(c.id)}
                testId={`collection-card-${c.serial}`}
              />
            );
          })}
          {!cards.length && <p className="text-ash" data-testid="collection-empty">No copies match.</p>}
        </div>
      )}
      {save.data && <CardDetailSheet copy={open} save={save.data} onClose={() => setOpenId(null)} />}
    </AppShell>
  );
}
