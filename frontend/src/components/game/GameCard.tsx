import { Shield, Wind, Crosshair, Sparkles } from "lucide-react";
import { CARD_DEFS } from "@/game/data/cards";
import type { Keyword } from "@/game/types";
import { cn } from "@/lib/utils";

const KW_ICON: Record<Keyword, typeof Shield> = { guard: Shield, swift: Wind, ranged: Crosshair };
export const KW_LABEL: Record<Keyword, string> = { guard: "Guard", swift: "Swift", ranged: "Ranged" };

export interface GameCardProps {
  baseId: string;
  attack?: number;
  health?: number;
  maxHealth?: number;
  keywords?: Keyword[];
  level?: number;
  title?: string | null;
  tag?: string;
  frame?: string;
  backdrop?: string;
  size?: "sm" | "md";
  selected?: boolean;
  actionable?: boolean;
  targetable?: boolean;
  dimmed?: boolean;
  badge?: string | null;
  onClick?: () => void;
  testId: string;
}

/** Visual card. Cosmetic props (frame/backdrop) are rendering-only and never touch combat data. */
export function GameCard(p: GameCardProps) {
  const def = CARD_DEFS[p.baseId];
  const atk = p.attack ?? def.attack;
  const hp = p.health ?? def.health;
  const kws = p.keywords ?? def.keywords;
  const sm = p.size === "sm";
  const damaged = p.maxHealth !== undefined && hp < p.maxHealth;
  return (
    <button
      type="button"
      onClick={p.onClick}
      data-testid={p.testId}
      data-selected={p.selected ? "true" : "false"}
      data-actionable={p.actionable ? "true" : "false"}
      data-targetable={p.targetable ? "true" : "false"}
      className={cn(
        "game-card relative flex flex-col text-left rounded-md overflow-hidden shrink-0",
        `frame-${p.frame ?? "iron"}`,
        `bd-${p.backdrop ?? "none"}`,
        sm ? "w-[104px] h-[150px]" : "w-[150px] h-[214px]",
        p.dimmed && "opacity-45",
        p.onClick ? "cursor-pointer" : "cursor-default",
      )}
    >
      <div className={cn("relative w-full overflow-hidden", sm ? "h-[78px]" : "h-[112px]")}>
        <img src={def.art} alt={def.name} loading="lazy" className="w-full h-full object-cover object-top" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#1a2027]" />
        <span
          className={cn("absolute top-1 left-1 grid place-items-center rounded-full bg-[#0e1a26] border border-rune text-rune font-bold", sm ? "size-6 text-xs" : "size-7 text-sm")}
          data-testid={`${p.testId}-cost`}
        >
          {def.cost}
        </span>
        {p.level !== undefined && (
          <span className="absolute top-1 right-1 rounded-sm bg-iron/85 px-1.5 py-0.5 text-[10px] text-gold border border-bronze/50" data-testid={`${p.testId}-level`}>
            L{p.level}
          </span>
        )}
        {p.badge && (
          <span className="absolute bottom-1 left-1 right-1 truncate rounded-sm bg-bronze/90 px-1 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-iron text-center">
            {p.badge}
          </span>
        )}
      </div>
      <div className="flex-1 px-1.5 pt-1 flex flex-col min-h-0">
        <div className={cn("font-heading leading-tight text-bone line-clamp-2", sm ? "text-[11px]" : "text-[13px]")}>{p.title ?? def.name}</div>
        {p.tag && <div className="text-[10px] text-ash font-mono">{p.tag}</div>}
        <div className="flex gap-1 mt-0.5 flex-wrap">
          {kws.map((k) => {
            const Icon = KW_ICON[k];
            return (
              <span key={k} title={KW_LABEL[k]} className="inline-flex items-center gap-0.5 text-[9px] text-bone/80">
                <Icon className="size-3 text-gold" />
                {!sm && KW_LABEL[k]}
              </span>
            );
          })}
          {def.active && <Sparkles className="size-3 text-rune" aria-label="Active ability" />}
        </div>
      </div>
      <div className="flex justify-between px-1.5 pb-1">
        <span className={cn("font-bold text-atk", sm ? "text-sm" : "text-base")} data-testid={`${p.testId}-attack`}>
          ⚔{atk}
        </span>
        <span className={cn("font-bold", damaged ? "text-hearth" : "text-hp", sm ? "text-sm" : "text-base")} data-testid={`${p.testId}-health`}>
          ♥{hp}
        </span>
      </div>
    </button>
  );
}
