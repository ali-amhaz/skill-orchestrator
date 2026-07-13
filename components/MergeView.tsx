"use client";
import { useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";
import { TargetPicker, type TargetSelection } from "./TargetPicker";

export function MergeView({
  aId, bId, aName, bName, onClose, onDone,
}: { aId: string; bId: string; aName?: string; bName?: string; onClose: () => void; onDone: (m: string) => void }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [content, setContent] = useState("");
  const [target, setTarget] = useState<TargetSelection>({ targetId: "" });
  const [delA, setDelA] = useState(false);
  const [delB, setDelB] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const r = await fetch("/api/ai/merge", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ aId, bId }) });
        const d = await r.json();
        if (r.status === 409) { setError("No API key. Add one in Settings."); return; }
        if (!r.ok) throw new Error(d.error ?? "merge failed");
        setName(d.name ?? ""); setDescription(d.description ?? ""); setContent(d.content ?? "");
      } catch (e) {
        setError(e instanceof Error ? e.message : "merge failed");
      } finally {
        setLoading(false);
      }
    })();
  }, [aId, bId]);

  const save = async () => {
    if ((delA || delB) && !confirm("Save merged skill and permanently delete the selected original(s)?")) return;
    setSaving(true);
    try {
      const r = await fetch("/api/install", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ source: "create", skillName: name, content, targetId: target.targetId, projectPath: target.projectPath }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "save failed");
      if (delA) await fetch(`/api/skills/${aId}`, { method: "DELETE" });
      if (delB) await fetch(`/api/skills/${bId}`, { method: "DELETE" });
      onDone(`Saved merged skill "${name}"${delA || delB ? " and removed originals" : ""}`);
      onClose();
    } catch (e) {
      onDone(e instanceof Error ? e.message : "save failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-black/60 p-4" role="dialog" aria-modal="true" aria-label="Merge skills">
      <div className="my-8 flex w-full max-w-2xl flex-col gap-3 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-primary)] p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-mono text-sm font-600 text-foreground">Merge into one skill</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-md p-1 text-[color:var(--color-muted-fg)] hover:text-foreground cursor-pointer"><X className="h-4 w-4" /></button>
        </div>

        {loading && <div className="flex items-center gap-2 py-8 text-sm text-[color:var(--color-muted-fg)]"><Loader2 className="h-4 w-4 animate-spin" /> Merging with AI…</div>}
        {error && <p className="text-sm text-[color:var(--color-destructive)]">{error}</p>}

        {!loading && !error && (
          <>
            <label className="flex flex-col gap-1 text-xs font-500 text-[color:var(--color-muted-fg)]">Name<input value={name} onChange={(e) => setName(e.target.value)} className="input" /></label>
            <label className="flex flex-col gap-1 text-xs font-500 text-[color:var(--color-muted-fg)]">Description<input value={description} onChange={(e) => setDescription(e.target.value)} className="input" /></label>
            <label className="flex flex-col gap-1 text-xs font-500 text-[color:var(--color-muted-fg)]">Content<textarea value={content} onChange={(e) => setContent(e.target.value)} rows={14} className="input font-mono min-h-64" /></label>
            <TargetPicker value={target} onChange={setTarget} />
            <div className="flex flex-col gap-1 text-xs text-[color:var(--color-muted-fg)]">
              <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={delA} onChange={(e) => setDelA(e.target.checked)} className="h-4 w-4 accent-[color:var(--color-accent)]" /> Delete original A ({aName})</label>
              <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={delB} onChange={(e) => setDelB(e.target.checked)} className="h-4 w-4 accent-[color:var(--color-accent)]" /> Delete original B ({bName})</label>
            </div>
            <button onClick={save} disabled={saving || !name || !target.targetId} className="btn-primary w-fit">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Save merged skill
            </button>
          </>
        )}
      </div>
    </div>
  );
}
