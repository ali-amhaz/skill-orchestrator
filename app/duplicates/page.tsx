"use client";
import { useState } from "react";
import { Copy, Loader2 } from "lucide-react";
import type { DuplicatePair as Pair, Skill } from "@/lib/types";
import { DuplicatePair } from "@/components/DuplicatePair";
import { MergeView } from "@/components/MergeView";
import { EmptyState } from "@/components/EmptyState";
import { Toast, useToast } from "@/components/Toast";
import { HelpTip } from "@/components/HelpTip";

export default function DuplicatesPage() {
  const { message, show } = useToast();
  const [pairs, setPairs] = useState<Pair[]>();
  const [skillMap, setSkillMap] = useState<Map<string, Skill>>(new Map());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const [merge, setMerge] = useState<{ aId: string; bId: string } | null>(null);

  const find = async () => {
    setLoading(true);
    setError(undefined);
    try {
      const [skills, dupRes] = await Promise.all([
        fetch("/api/skills").then((r) => r.json()) as Promise<Skill[]>,
        fetch("/api/ai/duplicates", { method: "POST" }),
      ]);
      setSkillMap(new Map(skills.map((s) => [s.id, s])));
      if (dupRes.status === 409) { setError("No NVIDIA API key set. Add one in Settings."); return; }
      const d = await dupRes.json();
      if (!dupRes.ok) throw new Error(d.error ?? "failed");
      setPairs(d.pairs);
    } catch (e) {
      setError(e instanceof Error ? e.message : "failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={find} disabled={loading} className="btn-primary">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Copy className="h-4 w-4" />} Find duplicates
        </button>
        <HelpTip text="Compares skill text locally, then asks AI to confirm real overlap. Merge keeps the best parts of both." label="Duplicates help" />
        <p className="text-xs text-[color:var(--color-muted-fg)]">Text-similarity pre-filter → AI confirms overlap. This can take a moment.</p>
      </div>

      {error && (
        <EmptyState
          icon="TriangleAlert"
          title="Couldn't find duplicates"
          message={error}
          action={error.includes("key") ? { label: "Open Settings", href: "/settings" } : { label: "Retry", onClick: find }}
        />
      )}

      {loading && (
        <div className="flex items-center gap-2 py-12 text-sm text-[color:var(--color-muted-fg)]">
          <Loader2 className="h-4 w-4 animate-spin" /> Comparing skills…
        </div>
      )}

      {!loading && pairs && pairs.length === 0 && (
        <EmptyState icon="CheckCheck" title="No duplicates found" message="Your skills look distinct." />
      )}

      {!loading && pairs && pairs.length > 0 && (
        <div className="flex flex-col gap-3">
          {pairs.map((p) => (
            <DuplicatePair
              key={`${p.aId}|${p.bId}`}
              pair={p}
              a={skillMap.get(p.aId)}
              b={skillMap.get(p.bId)}
              onMerge={() => setMerge({ aId: p.aId, bId: p.bId })}
            />
          ))}
        </div>
      )}

      {!loading && !pairs && !error && (
        <EmptyState icon="Copy" title="Find overlapping skills" message="Run a scan to spot skills that do the same work, then merge them into one." action={{ label: "Find duplicates", onClick: find }} />
      )}

      {merge && (
        <MergeView
          aId={merge.aId}
          bId={merge.bId}
          aName={skillMap.get(merge.aId)?.name}
          bName={skillMap.get(merge.bId)?.name}
          onClose={() => setMerge(null)}
          onDone={show}
        />
      )}
      <Toast message={message} />
    </div>
  );
}
