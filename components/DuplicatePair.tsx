"use client";
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { GitCompare, GitMerge } from "lucide-react";
import type { DuplicatePair as Pair, Skill } from "@/lib/types";
import { ToolBadge } from "./ToolBadge";

export function DuplicatePair({
  pair, a, b, onMerge,
}: { pair: Pair; a?: Skill; b?: Skill; onMerge: () => void }) {
  const [compare, setCompare] = useState(false);
  const [content, setContent] = useState<{ a?: string; b?: string }>({});

  const verdictColor = pair.aiVerdict === "duplicate" ? "var(--color-destructive)" : "#F59E0B";

  const loadCompare = async () => {
    if (!compare && (!content.a || !content.b)) {
      const [ra, rb] = await Promise.all([
        fetch(`/api/skills/${pair.aId}`).then((r) => r.json()),
        fetch(`/api/skills/${pair.bId}`).then((r) => r.json()),
      ]);
      setContent({ a: ra.content, b: rb.content });
    }
    setCompare(!compare);
  };

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-primary)] p-4">
      <div className="flex items-center gap-2">
        {pair.aiVerdict && (
          <span className="rounded-full px-2 py-0.5 text-xs font-600" style={{ color: verdictColor, backgroundColor: `${verdictColor}22` }}>
            {pair.aiVerdict}
          </span>
        )}
        <span className="text-xs tabular-nums text-[color:var(--color-muted-fg)]">{Math.round(pair.similarity * 100)}% similar</span>
      </div>

      {pair.reason && <p className="text-sm text-[color:var(--color-muted-fg)]">{pair.reason}</p>}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {[a, b].map((s, i) => (
          <div key={i} className="rounded-md border border-[color:var(--color-border)] p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-mono text-sm font-600 text-foreground">{s?.name ?? "(missing)"}</span>
              {s && <ToolBadge tool={s.tool} />}
            </div>
            <p className="mt-1 line-clamp-3 text-xs text-[color:var(--color-muted-fg)]">{s?.description}</p>
          </div>
        ))}
      </div>

      {compare && (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {[content.a, content.b].map((c, i) => (
            <div key={i} className="max-h-80 overflow-y-auto rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-muted)] p-3 text-xs [&_h1]:font-mono [&_h2]:font-mono [&_pre]:overflow-x-auto">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{c || "*no content*"}</ReactMarkdown>
            </div>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        <button onClick={loadCompare} className="inline-flex items-center gap-1.5 rounded-md border border-[color:var(--color-border)] px-3 py-1.5 text-sm hover:bg-[color:var(--color-muted)] active:scale-[0.98] cursor-pointer">
          <GitCompare className="h-4 w-4" /> {compare ? "Hide" : "Compare"} content
        </button>
        <button onClick={onMerge} className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-500 text-[color:var(--color-primary)] active:scale-[0.98] cursor-pointer">
          <GitMerge className="h-4 w-4" /> Merge
        </button>
      </div>
    </div>
  );
}
