import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useSave } from "@/lib/save";

const NAV = [
  { to: "/", label: "Hall", id: "hall" },
  { to: "/battle", label: "Battle", id: "battle" },
  { to: "/collection", label: "Collection", id: "collection" },
  { to: "/decks", label: "Deck Builder", id: "decks" },
  { to: "/chronicle", label: "Chronicle", id: "chronicle" },
  { to: "/codex", label: "Codex", id: "codex" },
];

export function AppShell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  const save = useSave();
  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-30 border-b border-edge bg-iron/85 backdrop-blur-md">
        <div className={cn("mx-auto flex items-center gap-4 px-4 h-14", wide ? "max-w-[1600px]" : "max-w-7xl")}>
          <NavLink to="/" className="font-heading text-lg text-gold tracking-wide shrink-0" data-testid="nav-logo">
            ᚱ RÚNSTRÍÐ
          </NavLink>
          <nav className="flex gap-1 overflow-x-auto no-scrollbar" data-testid="main-nav">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.to === "/"}
                data-testid={`nav-${n.id}`}
                className={({ isActive }) =>
                  cn(
                    "px-3 py-1.5 text-sm whitespace-nowrap rounded-sm transition-colors duration-200",
                    isActive ? "text-gold bg-secondary" : "text-ash hover:text-bone",
                  )
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto hidden md:block text-xs text-ash" data-testid="header-profile">
            {save.data ? `${save.data.profile.name} · ${save.data.profile.wins}W ${save.data.profile.losses}L` : save.isError ? "Offline" : ""}
          </div>
        </div>
      </header>
      <main className={cn("mx-auto w-full flex-1 px-4 py-6", wide ? "max-w-[1600px]" : "max-w-7xl")}>{children}</main>
    </div>
  );
}

/** Shown on pages that need a save when none exists / backend unavailable. */
export function NeedsSave({ error }: { error: boolean }) {
  return (
    <div className="carved p-8 max-w-xl" data-testid="needs-save">
      <h2 className="text-2xl text-bone mb-2">{error ? "The saga archive is unreachable" : "No saga has begun"}</h2>
      <p className="text-ash text-sm">
        {error ? "Your profile could not be loaded. Try again in a moment." : "Return to the Hall and begin your saga to receive your starter warband of 40 cards."}
      </p>
      <NavLink to="/" className="inline-block mt-4 text-gold underline underline-offset-4" data-testid="needs-save-hall-link">
        Go to the Hall
      </NavLink>
    </div>
  );
}
