"use client";
import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Trash2, Copy as CopyIcon, ToggleLeft, ToggleRight } from "lucide-react";
import type { Skill } from "@/lib/types";
import { ToolBadge } from "@/components/ToolBadge";
import { DomainBadges } from "@/components/DomainBadges";
import { SkillEditor } from "@/components/SkillEditor";
import { Spinner } from "@/components/Spinner";
import { EmptyState } from "@/components/EmptyState";
import { Toast, useToast } from "@/components/Toast";

type FullSkill = Skill & { content: string; raw: string; howToUse?: string };

export default function SkillDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { message, show } = useToast();
  const [skill, setSkill] = useState<FullSkill | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();

  const load = useCallback(async () => {
    setLoading(true);
    setError(undefined);
    try {
      const r = await fetch(`/api/skills/${id}`);
      if (r.status === 404) throw new Error("Skill not found");
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      setSkill(await r.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { void load(); }, [load]);

  const save = async (raw: string) => {
    const r = await fetch(`/api/skills/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: raw }),
    });
    if (!r.ok) throw new Error("save failed");
    show("Saved to disk");
    await load();
  };

  const toggle = async () => {
    if (!skill) return;
    const r = await fetch(`/api/skills/${id}/toggle`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled: !skill.enabled }),
    });
    if (!r.ok) { show("Toggle failed"); return; }
    show(skill.enabled ? "Disabled" : "Enabled");
    await load();
  };

  const del = async () => {
    if (!skill) return;
    if (!confirm(`Delete "${skill.name}"? This removes it from disk and cannot be undone.`)) return;
    const r = await fetch(`/api/skills/${id}`, { method: "DELETE" });
    if (!r.ok) { show("Delete failed"); return; }
    router.push("/");
  };

  if (loading) return <Spinner label="Loading skill…" />;
  if (error || !skill)
    return <EmptyState icon="TriangleAlert" title="Couldn't load skill" message={error} action={{ label: "Back to dashboard", href: "/" }} />;

  return (
    <div className="flex flex-col gap-4">
      <Link href="/" className="inline-flex w-fit items-center gap-1 text-sm text-[color:var(--color-muted-fg)] hover:text-foreground cursor-pointer">
        <ArrowLeft className="h-4 w-4" /> Dashboard
      </Link>

      <div className="flex flex-col gap-3 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-primary)] p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-mono text-xl font-700 text-foreground">{skill.name}</h2>
              <ToolBadge tool={skill.tool} />
              <span className="text-xs uppercase tracking-wide text-[color:var(--color-muted-fg)]">{skill.scope} · {skill.kind}</span>
            </div>
            {skill.description && <p className="text-sm text-[color:var(--color-muted-fg)]">{skill.description}</p>}
            <DomainBadges domains={skill.domains} />
            <code className="max-w-full truncate font-mono text-[11px] text-[color:var(--color-muted-fg)]" title={skill.filePath}>{skill.filePath}</code>
            {skill.howToUse && (
              <p className="rounded-md border border-accent/40 bg-accent/10 p-2 text-xs text-foreground">
                <span className="font-600 text-accent">How to use: </span>{skill.howToUse}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {skill.kind === "skill" && (
              <button onClick={toggle} className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-[color:var(--color-border)] px-3 text-sm text-foreground hover:bg-[color:var(--color-muted)] active:scale-[0.98] cursor-pointer">
                {skill.enabled ? <ToggleRight className="h-4 w-4 text-accent" /> : <ToggleLeft className="h-4 w-4" />}
                {skill.enabled ? "Enabled" : "Disabled"}
              </button>
            )}
            <Link href={`/install?copy=${skill.id}`} className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-[color:var(--color-border)] px-3 text-sm text-foreground hover:bg-[color:var(--color-muted)] active:scale-[0.98] cursor-pointer">
              <CopyIcon className="h-4 w-4" /> Install elsewhere
            </Link>
            <button onClick={del} className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-[color:var(--color-destructive)] px-3 text-sm text-[color:var(--color-destructive)] hover:bg-[color:var(--color-destructive)]/10 active:scale-[0.98] cursor-pointer">
              <Trash2 className="h-4 w-4" /> Delete
            </button>
          </div>
        </div>
      </div>

      <SkillEditor raw={skill.raw} body={skill.content} onSave={save} />
      <Toast message={message} />
    </div>
  );
}
