"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronUp, ChevronDown } from "lucide-react";
import type { Skill } from "@/lib/types";
import { ToolBadge } from "./ToolBadge";

type SortKey = "name" | "tool" | "modifiedAt";

function SortableHeader({
  k, label, sortKey, dir, onSort,
}: { k: SortKey; label: string; sortKey: SortKey; dir: "asc" | "desc"; onSort: (k: SortKey) => void }) {
  const ariaSort = sortKey === k ? (dir === "asc" ? "ascending" : "descending") : "none";
  return (
    <th aria-sort={ariaSort} className="px-3 py-2 text-left font-500">
      <button onClick={() => onSort(k)} className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer">
        {label}
        {sortKey === k && (dir === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />)}
      </button>
    </th>
  );
}

export function SkillTable({
  skills,
  selected,
  onSelect,
}: {
  skills: Skill[];
  selected?: Set<string>;
  onSelect?: (id: string, checked: boolean) => void;
}) {
  const router = useRouter();
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [dir, setDir] = useState<"asc" | "desc">("asc");

  const sorted = [...skills].sort((a, b) => {
    const av = String(a[sortKey] ?? "");
    const bv = String(b[sortKey] ?? "");
    return dir === "asc" ? av.localeCompare(bv) : bv.localeCompare(av);
  });

  const setSort = (k: SortKey) => {
    if (k === sortKey) setDir(dir === "asc" ? "desc" : "asc");
    else { setSortKey(k); setDir("asc"); }
  };

  return (
    <div className="overflow-x-auto rounded-lg border border-[color:var(--color-border)]">
      <table className="w-full text-sm">
        <thead className="bg-[color:var(--color-primary)] text-xs text-[color:var(--color-muted-fg)]">
          <tr>
            {onSelect && <th className="w-8 px-3 py-2" />}
            <SortableHeader k="name" label="Name" sortKey={sortKey} dir={dir} onSort={setSort} />
            <SortableHeader k="tool" label="Tool" sortKey={sortKey} dir={dir} onSort={setSort} />
            <th className="px-3 py-2 text-left font-500">Scope</th>
            <th className="px-3 py-2 text-left font-500">Kind</th>
            <SortableHeader k="modifiedAt" label="Modified" sortKey={sortKey} dir={dir} onSort={setSort} />
          </tr>
        </thead>
        <tbody>
          {sorted.map((s) => (
            <tr
              key={s.id}
              onClick={() => router.push(`/skills/${s.id}`)}
              className={`cursor-pointer border-t border-[color:var(--color-border)] hover:bg-[color:var(--color-muted)] ${s.enabled ? "" : "opacity-60"}`}
            >
              {onSelect && (
                <td className="px-3 py-2" onClick={(e) => e.stopPropagation()}>
                  <input
                    type="checkbox"
                    checked={selected?.has(s.id) ?? false}
                    onChange={(e) => onSelect(s.id, e.target.checked)}
                    aria-label={`Select ${s.name}`}
                    className="h-4 w-4 cursor-pointer accent-[color:var(--color-accent)]"
                  />
                </td>
              )}
              <td className="px-3 py-2 font-mono font-500 text-foreground">{s.name}</td>
              <td className="px-3 py-2"><ToolBadge tool={s.tool} /></td>
              <td className="px-3 py-2 text-[color:var(--color-muted-fg)]">{s.scope}</td>
              <td className="px-3 py-2 text-[color:var(--color-muted-fg)]">{s.kind}</td>
              <td className="px-3 py-2 tabular-nums text-[color:var(--color-muted-fg)]">{s.modifiedAt.slice(0, 10)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
