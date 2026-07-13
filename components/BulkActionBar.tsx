"use client";
import { useState } from "react";
import { Copy, FolderInput, ToggleLeft, Trash2, X } from "lucide-react";
import { TargetPicker, type TargetSelection } from "./TargetPicker";
import type { BulkAction } from "@/lib/types";

export function BulkActionBar({
  selectedIds,
  onClear,
  onDone,
}: {
  selectedIds: string[];
  onClear: () => void;
  onDone: (msg: string) => void;
}) {
  const [mode, setMode] = useState<"copy" | "move" | null>(null);
  const [target, setTarget] = useState<TargetSelection>({ targetId: "" });
  const [busy, setBusy] = useState(false);

  if (selectedIds.length === 0) return null;

  const run = async (action: BulkAction["action"], extra?: Partial<BulkAction>) => {
    setBusy(true);
    try {
      const r = await fetch("/api/skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, skillIds: selectedIds, ...extra }),
      });
      const d = await r.json();
      const ok = (d.results ?? []).filter((x: { ok: boolean }) => x.ok).length;
      const fail = (d.results ?? []).length - ok;
      onDone(`${action}: ${ok} ok${fail ? `, ${fail} failed` : ""}`);
      onClear();
      setMode(null);
    } catch {
      onDone(`${action} failed`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[color:var(--color-border)] bg-[color:var(--color-primary)]/95 p-3 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-sm font-600 text-foreground">{selectedIds.length} selected</span>
          <div className="flex-1" />
          <BarBtn icon={Copy} label="Copy" onClick={() => setMode(mode === "copy" ? null : "copy")} disabled={busy} />
          <BarBtn icon={FolderInput} label="Move" onClick={() => setMode(mode === "move" ? null : "move")} disabled={busy} />
          <BarBtn icon={ToggleLeft} label="Toggle" onClick={() => run("toggle")} disabled={busy} />
          <BarBtn
            icon={Trash2}
            label="Delete"
            danger
            onClick={() => { if (confirm(`Delete ${selectedIds.length} skill(s)? This cannot be undone.`)) run("delete"); }}
            disabled={busy}
          />
          <button onClick={onClear} aria-label="Clear selection" className="ml-1 rounded-md p-2 text-[color:var(--color-muted-fg)] hover:text-foreground cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>

        {mode && (
          <div className="flex flex-col gap-2 rounded-md border border-[color:var(--color-border)] p-3 sm:flex-row sm:items-end">
            <div className="flex-1"><TargetPicker value={target} onChange={setTarget} /></div>
            <button
              disabled={busy || !target.targetId}
              onClick={() => run(mode, { targetId: target.targetId, projectPath: target.projectPath })}
              className="min-h-10 rounded-md bg-accent px-4 text-sm font-500 text-[color:var(--color-primary)] disabled:opacity-50 active:scale-[0.98] cursor-pointer"
            >
              {mode === "copy" ? "Copy here" : "Move here"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function BarBtn({
  icon: Icon, label, onClick, danger, disabled,
}: { icon: React.ComponentType<{ className?: string }>; label: string; onClick: () => void; danger?: boolean; disabled?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm transition-colors duration-150 disabled:opacity-50 active:scale-[0.98] cursor-pointer ${
        danger ? "border-[color:var(--color-destructive)] text-[color:var(--color-destructive)] hover:bg-[color:var(--color-destructive)]/10" : "border-[color:var(--color-border)] text-foreground hover:bg-[color:var(--color-muted)]"
      }`}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );
}
