"use client";
import { X } from "lucide-react";
import { TOOL_META } from "@/lib/constants";
import type { Skill, ToolType } from "@/lib/types";

export interface Filters {
  tools: string[];
  scopes: string[];
  kinds: string[];
  domains: string[];
  enabled: "all" | "enabled" | "disabled";
}

export const emptyFilters: Filters = { tools: [], scopes: [], kinds: [], domains: [], enabled: "all" };

function toggle(arr: string[], v: string): string[] {
  return arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v];
}

function Chip({ active, label, color, onClick }: { active: boolean; label: string; color?: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full border px-2.5 py-1 text-xs font-500 transition-colors duration-150 cursor-pointer ${
        active ? "text-[color:var(--color-primary)]" : "text-[color:var(--color-muted-fg)] hover:text-foreground"
      }`}
      style={active ? { backgroundColor: color ?? "var(--color-accent)", borderColor: color ?? "var(--color-accent)" } : { borderColor: "var(--color-border)" }}
    >
      {label}
    </button>
  );
}

export function FilterBar({
  skills,
  filters,
  setFilters,
}: {
  skills: Skill[];
  filters: Filters;
  setFilters: (f: Filters) => void;
}) {
  const presentTools = [...new Set(skills.map((s) => s.tool))].sort();
  const presentKinds = [...new Set(skills.map((s) => s.kind))].sort();
  const presentScopes = [...new Set(skills.map((s) => s.scope))].sort();
  const presentDomains = [...new Set(skills.flatMap((s) => s.domains ?? []))].sort();

  const anyActive =
    filters.tools.length || filters.scopes.length || filters.kinds.length || filters.domains.length || filters.enabled !== "all";

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-primary)] p-3">
      <Row label="Tool">
        {presentTools.map((t) => (
          <Chip
            key={t}
            active={filters.tools.includes(t)}
            label={TOOL_META[t as ToolType]?.label ?? t}
            color={TOOL_META[t as ToolType]?.color}
            onClick={() => setFilters({ ...filters, tools: toggle(filters.tools, t) })}
          />
        ))}
      </Row>
      <Row label="Scope">
        {presentScopes.map((s) => (
          <Chip key={s} active={filters.scopes.includes(s)} label={s} onClick={() => setFilters({ ...filters, scopes: toggle(filters.scopes, s) })} />
        ))}
      </Row>
      <Row label="Kind">
        {presentKinds.map((k) => (
          <Chip key={k} active={filters.kinds.includes(k)} label={k} onClick={() => setFilters({ ...filters, kinds: toggle(filters.kinds, k) })} />
        ))}
      </Row>
      {presentDomains.length > 0 && (
        <Row label="Domain">
          {presentDomains.map((d) => (
            <Chip key={d} active={filters.domains.includes(d)} label={d} onClick={() => setFilters({ ...filters, domains: toggle(filters.domains, d) })} />
          ))}
        </Row>
      )}
      <Row label="Status">
        {(["all", "enabled", "disabled"] as const).map((e) => (
          <Chip key={e} active={filters.enabled === e} label={e} onClick={() => setFilters({ ...filters, enabled: e })} />
        ))}
      </Row>
      {anyActive ? (
        <button
          onClick={() => setFilters(emptyFilters)}
          className="mt-1 inline-flex w-fit items-center gap-1 text-xs text-[color:var(--color-muted-fg)] hover:text-foreground cursor-pointer"
        >
          <X className="h-3.5 w-3.5" aria-hidden /> Clear all filters
        </button>
      ) : null}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="w-14 shrink-0 text-xs font-500 text-[color:var(--color-muted-fg)]">{label}</span>
      {children}
    </div>
  );
}
