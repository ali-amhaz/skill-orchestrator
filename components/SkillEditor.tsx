"use client";
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import { Eye, Pencil, Columns2, Save } from "lucide-react";

type Mode = "view" | "edit" | "split";

export function SkillEditor({
  raw,
  body,
  onSave,
}: {
  raw: string;
  body: string;
  onSave: (raw: string) => Promise<void>;
}) {
  const [mode, setMode] = useState<Mode>("view");
  const [draft, setDraft] = useState(raw);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const dirty = draft !== raw;

  const save = async () => {
    setStatus("saving");
    try {
      await onSave(draft);
      setStatus("saved");
      setTimeout(() => setStatus("idle"), 2000);
    } catch {
      setStatus("error");
    }
  };

  const switchMode = (m: Mode) => {
    if (mode !== "view" && m === "view" && dirty && !confirm("Discard unsaved changes?")) return;
    setMode(m);
  };

  const rendered = (
    <div className="prose-invert max-w-none rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-primary)] p-4 text-sm leading-relaxed [&_a]:text-accent [&_code]:font-mono [&_h1]:mt-4 [&_h1]:mb-2 [&_h1]:font-mono [&_h1]:text-xl [&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:font-mono [&_h2]:text-lg [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:bg-[color:var(--color-muted)] [&_pre]:p-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6">
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}>
        {body || "*No content*"}
      </ReactMarkdown>
    </div>
  );

  const editor = (
    <textarea
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      spellCheck={false}
      className="min-h-[60vh] w-full rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-primary)] p-4 font-mono text-sm text-foreground outline-none focus:border-accent"
    />
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <div className="flex overflow-hidden rounded-md border border-[color:var(--color-border)]">
          <Tab active={mode === "view"} onClick={() => switchMode("view")} icon={Eye} label="View" />
          <Tab active={mode === "edit"} onClick={() => switchMode("edit")} icon={Pencil} label="Edit" />
          <Tab active={mode === "split"} onClick={() => switchMode("split")} icon={Columns2} label="Split" />
        </div>
        <div className="flex-1" />
        <span aria-live="polite" className="text-xs text-[color:var(--color-muted-fg)]">
          {status === "saving" && "Saving…"}
          {status === "saved" && "Saved ✓"}
          {status === "error" && <span className="text-[color:var(--color-destructive)]">Save failed</span>}
        </span>
        {mode !== "view" && (
          <button
            onClick={save}
            disabled={!dirty || status === "saving"}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-accent px-3 text-sm font-500 text-[color:var(--color-primary)] disabled:opacity-50 active:scale-[0.98] cursor-pointer"
          >
            <Save className="h-4 w-4" /> Save
          </button>
        )}
      </div>

      {mode === "view" && rendered}
      {mode === "edit" && editor}
      {mode === "split" && (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {editor}
          {rendered}
        </div>
      )}
    </div>
  );
}

function Tab({ active, onClick, icon: Icon, label }: { active: boolean; onClick: () => void; icon: React.ComponentType<{ className?: string }>; label: string }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex min-h-9 items-center gap-1.5 px-3 text-sm transition-colors duration-150 cursor-pointer ${active ? "bg-accent text-[color:var(--color-primary)]" : "text-[color:var(--color-muted-fg)] hover:bg-[color:var(--color-muted)]"}`}
    >
      <Icon className="h-4 w-4" /> {label}
    </button>
  );
}
