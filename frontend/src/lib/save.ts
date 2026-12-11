// Persistence boundary: the GameSave TS type mirrors backend/models/save.py (GameSave).
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError, apiGet, apiPut } from "@/lib/api";
import type { GameSave } from "@/game/types";

export const SAVE_KEY = ["save"] as const;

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
        return await apiGet<GameSave>("/save");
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
    mutationFn: (s: GameSave) => apiPut<GameSave>("/save", s),
    onSuccess: (s) => qc.setQueryData(SAVE_KEY, s),
    onError: (e) => {
      toast.error(errorText(e));
      qc.invalidateQueries({ queryKey: SAVE_KEY });
    },
  });
}

export const nowIso = () => new Date().toISOString();
