// Persistence boundary: the GameSave TS type mirrors backend/models/save.py (GameSave).
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError, apiGet, apiPut } from "@/lib/api";
import type { GameSave } from "@/game/types";

export const SAVE_KEY = ["save"] as const;

// Each browser gets its own profile key (server slot) so preview visitors never share or overwrite
// each other's progress. Not an account: anyone holding the key can load that profile.
const SLOT_STORAGE = "runstrid.profileKey";
const SLOT_RE = /^[a-z0-9_-]{1,32}$/;

export function profileSlot(): string {
  let k = localStorage.getItem(SLOT_STORAGE);
  if (!k || !SLOT_RE.test(k)) {
    k = "p" + crypto.randomUUID().replace(/-/g, "").slice(0, 20);
    localStorage.setItem(SLOT_STORAGE, k);
  }
  return k;
}

export function setProfileSlot(k: string): boolean {
  if (!SLOT_RE.test(k)) return false;
  localStorage.setItem(SLOT_STORAGE, k);
  return true;
}

/** Append this browser's profile slot to a /save… API path. */
export const slotted = (path: string) => `${path}${path.includes("?") ? "&" : "?"}slot=${profileSlot()}`;

export function errorText(e: unknown): string {
  if (e instanceof ApiError) {
    const d = (e.body as { detail?: unknown } | null)?.detail;
    if (Array.isArray(d)) return d.map((x) => (typeof x === "string" ? x : (x as { msg?: string }).msg ?? "")).join(" ");
    if (typeof d === "string") return d;
    return `Request failed (${e.status}).`;
  }
  return e instanceof Error ? e.message : "Something went wrong.";
}

/** null = no saga started yet (404). Errors (backend unreachable) surface via isError. */
export function useSave() {
  return useQuery({
    queryKey: SAVE_KEY,
    queryFn: async () => {
      try {
        return await apiGet<GameSave>(slotted("/save"));
      } catch (e) {
        if (e instanceof ApiError && e.status === 404) return null;
        throw e;
      }
    },
    retry: false,
  });
}

export function useCommitSave() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (s: GameSave) => apiPut<GameSave>(slotted("/save"), s),
    onSuccess: (s) => qc.setQueryData(SAVE_KEY, s),
    onError: (e) => {
      toast.error(errorText(e));
      qc.invalidateQueries({ queryKey: SAVE_KEY });
    },
  });
}

export const nowIso = () => new Date().toISOString();
