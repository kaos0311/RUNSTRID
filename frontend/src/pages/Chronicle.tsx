import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Download, Upload, RotateCcw, Trash2 } from "lucide-react";
import { AppShell, NeedsSave } from "@/components/game/AppShell";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { apiDelete, apiGet, apiPost } from "@/lib/api";
import { errorText, profileSlot, SAVE_KEY, setProfileSlot, slotted, useSave } from "@/lib/save";
import { Input } from "@/components/ui/input";
import { SAVE_VERSION } from "@/game/data/config";
import type { BackupInfo, GameSave } from "@/game/types";

const BACKUPS_KEY = ["save", "backups"] as const;

export default function Chronicle() {
  const save = useSave();
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [keyInput, setKeyInput] = useState("");
  const switchProfile = () => {
    if (!setProfileSlot(keyInput.trim())) return toast.error("Profile keys use lowercase letters, digits, - or _ (max 32).");
    setKeyInput("");
    qc.invalidateQueries();
    toast.success("Switched profile on this browser.");
  };
  const backups = useQuery({ queryKey: BACKUPS_KEY, queryFn: () => apiGet<BackupInfo[]>(slotted("/save/backups")) });

  const done = (msg: string) => (s: GameSave | void) => {
    qc.setQueryData(SAVE_KEY, s ?? null);
    qc.invalidateQueries({ queryKey: BACKUPS_KEY });
    toast.success(msg);
  };
  const importM = useMutation({ mutationFn: (s: unknown) => apiPost<GameSave>(slotted("/save/import"), s), onSuccess: done("Save imported. Previous save backed up."), onError: (e) => toast.error(`Import rejected: ${errorText(e)}`) });
  const restoreM = useMutation({ mutationFn: (id: string) => apiPost<GameSave>(slotted(`/save/backups/${id}/restore`)), onSuccess: done("Backup restored."), onError: (e) => toast.error(errorText(e)) });
  const resetM = useMutation({ mutationFn: () => apiDelete<void>(slotted("/save")), onSuccess: done("Saga reset. A backup was kept."), onError: (e) => toast.error(errorText(e)) });

  const exportSave = () => {
    if (!save.data) return;
    const blob = new Blob([JSON.stringify(save.data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `runstrid-save-r${save.data.revision}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    try {
      const parsed = JSON.parse(await f.text());
      if (parsed?.save_version !== SAVE_VERSION) return toast.error(`Unsupported save version (expected ${SAVE_VERSION}).`);
      importM.mutate(parsed);
    } catch {
      toast.error("That file is not a valid RÚNSTRÍÐ save.");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <AppShell>
      <div className="rune-label">Runic chronicle vault</div>
      <h1 className="text-4xl text-bone mb-6">Chronicle</h1>
      <div className="grid md:grid-cols-[1fr_1.4fr] gap-6">
        <section className="carved p-5 space-y-4" data-testid="chronicle-actions">
          {save.data ? (
            <div className="text-sm text-ash" data-testid="chronicle-save-info">
              Profile <span className="text-bone">{save.data.profile.name}</span> · save v{save.data.save_version} · revision {save.data.revision} · {save.data.cards.length} copies · {save.data.decks.length} deck(s)
              <div className="text-[11px] mt-1">Last saved {new Date(save.data.updated_at).toLocaleString()}</div>
            </div>
          ) : (
            !save.isPending && <NeedsSave error={save.isError} />
          )}
          <div className="flex flex-wrap gap-2">
            <Button onClick={exportSave} disabled={!save.data} data-testid="export-save-button"><Download className="size-4" /> Export JSON</Button>
            <Button variant="outline" onClick={() => fileRef.current?.click()} disabled={importM.isPending} data-testid="import-save-button"><Upload className="size-4" /> Import JSON</Button>
            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} data-testid="import-save-file-input" />
          </div>
          <p className="text-[11px] text-ash">Imports are validated by the server (version, unique copy identities, deck references). Your current save is backed up before any import, restore or reset.</p>
          <div className="knot-divider" />
          <div className="space-y-2" data-testid="profile-key-panel">
            <div className="rune-label">This browser's profile key</div>
            <code className="block text-xs text-gold break-all" data-testid="profile-key-value">{profileSlot()}</code>
            <p className="text-[11px] text-ash">Each browser has its own profile. This key is not a password — keep an export as your real backup.</p>
            <div className="flex gap-2">
              <Input className="h-8" placeholder="Use another profile key" value={keyInput} onChange={(e) => setKeyInput(e.target.value)} data-testid="profile-key-input" />
              <Button size="sm" variant="outline" onClick={switchProfile} disabled={!keyInput.trim()} data-testid="profile-key-switch-button">Switch</Button>
            </div>
          </div>
          <div className="knot-divider" />
          <Button variant="destructive" onClick={() => setConfirmReset(true)} disabled={!save.data} data-testid="reset-save-button"><Trash2 className="size-4" /> Reset saga</Button>
        </section>

        <section className="carved p-5" data-testid="backup-list">
          <div className="rune-label mb-3">Automatic backups (latest 10)</div>
          {backups.isError && <p className="text-ash text-sm">Backups unavailable right now.</p>}
          {backups.data && !backups.data.length && <p className="text-ash text-sm" data-testid="backup-empty">No backups yet — one is made every time progress is saved.</p>}
          {!!backups.data?.length && (
            <Table>
              <TableHeader>
                <TableRow><TableHead>When</TableHead><TableHead>Rev</TableHead><TableHead>Reason</TableHead><TableHead>Copies</TableHead><TableHead /></TableRow>
              </TableHeader>
              <TableBody>
                {backups.data.map((b) => (
                  <TableRow key={b.id} data-testid={`backup-row-${b.id}`}>
                    <TableCell className="text-xs">{new Date(b.created_at).toLocaleString()}</TableCell>
                    <TableCell>{b.revision}</TableCell>
                    <TableCell className="text-xs">{b.reason}</TableCell>
                    <TableCell>{b.card_count}</TableCell>
                    <TableCell><Button size="xs" variant="outline" onClick={() => restoreM.mutate(b.id)} disabled={restoreM.isPending} data-testid={`backup-restore-${b.id}`}><RotateCcw className="size-3" /> Restore</Button></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </section>
      </div>

      <Dialog open={confirmReset} onOpenChange={setConfirmReset}>
        <DialogContent data-testid="reset-confirm-dialog">
          <DialogHeader>
            <DialogTitle>Reset your saga?</DialogTitle>
            <DialogDescription>Your profile will be cleared so a new starter warband can be created. A backup is kept and can be restored here.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmReset(false)} data-testid="reset-cancel-button">Keep my saga</Button>
            <Button variant="destructive" onClick={() => { setConfirmReset(false); resetM.mutate(); }} data-testid="reset-confirm-button">Reset</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
