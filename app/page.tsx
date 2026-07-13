"use client";
import { useEffect, useMemo, useState } from "react";
import { LayoutGrid, Table2, Sparkles, ChevronDown, ChevronRight } from "lucide-react";
import { useSkills, useMcps } from "@/lib/hooks";
import { TOOL_META, DOMAIN_COLORS } from "@/lib/constants";
import type { Skill, ToolType } from "@/lib/types";
import { StatsCards } from "@/components/StatsCards";
import { SearchBar } from "@/components/SearchBar";
import { FilterBar, emptyFilters, type Filters } from "@/components/FilterBar";
import { SkillCard } from "@/components/SkillCard";
import { SkillTable } from "@/components/SkillTable";
import { McpCard } from "@/components/McpCard";
import { BulkActionBar } from "@/components/BulkActionBar";
import { Spinner } from "@/components/Spinner";
import { ProgressBar } from "@/components/ProgressBar";
import { EmptyState } from "@/components/EmptyState";
import { Toast, useToast } from "@/components/Toast";
import { Icon } from "@/components/Icon";
import { HelpTip } from "@/components/HelpTip";

type View = "grid" | "table";
type GroupBy = "tool" | "domain";

function applyFilters(skills: Skill[], search: string, f: Filters): Skill[] {
  const q = search.trim().toLowerCase();
  return skills.filter((s) => {
    if (q && !(s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q))) return false;
    if (f.tools.length && !f.tools.includes(s.tool)) return false;
    if (f.scopes.length && !f.scopes.includes(s.scope)) return false;
    if (f.kinds.length && !f.kinds.includes(s.kind)) return false;
    if (f.domains.length && !f.domains.some((d) => (s.domains ?? []).includes(d))) return false;
    if (f.enabled === "enabled" && !s.enabled) return false;
    if (f.enabled === "disabled" && s.enabled) return false;
    return true;
  });
}

export default function Dashboard() {
  const { skills, loading, error, scanProgress, refresh } = useSkills();
  const { mcps } = useMcps();
  const { message, show } = useToast();

  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [view, setView] = useState<View>("grid");
  const [groupBy, setGroupBy] = useState<GroupBy>("tool");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [categorizing, setCategorizing] = useState(false);

  useEffect(() => {
    const v = localStorage.getItem("csa:view") as View | null;
    const g = localStorage.getItem("csa:group") as GroupBy | null;
    if (v) setView(v);
    if (g) setGroupBy(g);
  }, []);
  useEffect(() => { localStorage.setItem("csa:view", view); }, [view]);
  useEffect(() => { localStorage.setItem("csa:group", groupBy); }, [groupBy]);

  const filtered = useMemo(() => applyFilters(skills, search, filters), [skills, search, filters]);

  const groups = useMemo(() => {
    const map = new Map<string, Skill[]>();
    if (groupBy === "tool") {
      for (const s of filtered) {
        const k = s.tool;
        (map.get(k) ?? map.set(k, []).get(k)!).push(s);
      }
    } else {
      for (const s of filtered) {
        const ds = s.domains?.length ? s.domains : ["Other"];
        for (const d of ds) (map.get(d) ?? map.set(d, []).get(d)!).push(s);
      }
    }
    return [...map.entries()].sort((a, b) => b[1].length - a[1].length);
  }, [filtered, groupBy]);

  const mcpGroups = useMemo(() => {
    const map = new Map<ToolType, typeof mcps>();
    for (const m of mcps) (map.get(m.tool) ?? map.set(m.tool, []).get(m.tool)!).push(m);
    return [...map.entries()];
  }, [mcps]);

  const toggleSelect = (id: string, checked: boolean) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id); else next.delete(id);
      return next;
    });
  };

  const onToggleSkill = async (skill: Skill) => {
    await fetch(`/api/skills/${skill.id}/toggle`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled: !skill.enabled }),
    });
    show(`${skill.name} ${skill.enabled ? "disabled" : "enabled"}`);
    refresh();
  };

  const categorize = async () => {
    setCategorizing(true);
    try {
      const r = await fetch("/api/ai/categorize", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      if (r.status === 409) { window.location.href = "/settings"; return; }
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "failed");
      show(`Categorized ${d.tagged ?? 0} skills`);
      refresh();
    } catch (e) {
      show(e instanceof Error ? e.message : "Categorize failed");
    } finally {
      setCategorizing(false);
    }
  };

  const toggleCollapse = (k: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k); else next.add(k);
      return next;
    });

  return (
    <div className="flex flex-col gap-4 pb-24">
      <StatsCards skills={skills} mcps={mcps} />

      <div className="flex flex-wrap items-center gap-2">
        <SearchBar value={search} onChange={setSearch} />
        <HelpTip text="Search skills by name or description. Use filters below the stats to narrow by tool, scope, domain, or enabled state." label="Dashboard search help" />
        <button
          onClick={categorize}
          disabled={categorizing}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-accent px-3 text-sm font-500 text-accent transition-colors duration-150 hover:bg-accent/10 disabled:opacity-50 active:scale-[0.98] cursor-pointer"
        >
          <Sparkles className="h-4 w-4" /> {categorizing ? "Categorizing…" : "Categorize with AI"}
        </button>
        <div className="flex overflow-hidden rounded-md border border-[color:var(--color-border)]">
          <SegBtn active={groupBy === "tool"} onClick={() => setGroupBy("tool")}>By tool</SegBtn>
          <SegBtn active={groupBy === "domain"} onClick={() => setGroupBy("domain")}>By domain</SegBtn>
        </div>
        <div className="flex overflow-hidden rounded-md border border-[color:var(--color-border)]">
          <SegBtn active={view === "grid"} onClick={() => setView("grid")} aria-label="Grid view"><LayoutGrid className="h-4 w-4" /></SegBtn>
          <SegBtn active={view === "table"} onClick={() => setView("table")} aria-label="Table view"><Table2 className="h-4 w-4" /></SegBtn>
        </div>
      </div>

      <FilterBar skills={skills} filters={filters} setFilters={setFilters} />

      {loading && (
        <div className="glass rounded-lg border border-[color:var(--color-border)] p-4">
          {scanProgress ? (
            <ProgressBar
              progress={scanProgress.progress}
              label={scanProgress.currentLabel || "Scanning skills…"}
              detail={`${scanProgress.found} found · ${scanProgress.sourcesDone}/${scanProgress.sourcesTotal}`}
            />
          ) : (
            <Spinner label="Scanning skills…" />
          )}
        </div>
      )}
      {error && !loading && (
        <EmptyState icon="TriangleAlert" title="Couldn't load skills" message={error} action={{ label: "Retry", onClick: refresh }} />
      )}
      {!loading && !error && filtered.length === 0 && (
        <EmptyState icon="Search" title="No skills match" message="Try clearing filters or search." action={{ label: "Clear filters", onClick: () => { setFilters(emptyFilters); setSearch(""); } }} />
      )}

      {!loading && !error && groups.map(([key, items]) => {
        const isCollapsed = collapsed.has(`s:${key}`);
        const meta = groupBy === "tool" ? TOOL_META[key as ToolType] : undefined;
        const color = groupBy === "tool" ? meta?.color : (DOMAIN_COLORS[key] ?? DOMAIN_COLORS.Other);
        return (
          <section key={key}>
            <button onClick={() => toggleCollapse(`s:${key}`)} className="mb-2 flex w-full items-center gap-2 cursor-pointer">
              {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              {groupBy === "tool" && meta && <Icon name={meta.icon} className="h-4 w-4" style={{ color }} />}
              <span className="font-mono text-sm font-600" style={{ color }}>{groupBy === "tool" ? (meta?.label ?? key) : key}</span>
              <span className="rounded-full bg-[color:var(--color-muted)] px-2 text-xs tabular-nums text-[color:var(--color-muted-fg)]">{items.length}</span>
            </button>
            {!isCollapsed && (view === "grid" ? (
              <div className="grid grid-cols-1 items-stretch gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {items.map((s) => (
                  <SkillCard key={s.id} skill={s} selected={selected.has(s.id)} onSelect={toggleSelect} onToggle={onToggleSkill} />
                ))}
              </div>
            ) : (
              <SkillTable skills={items} selected={selected} onSelect={toggleSelect} />
            ))}
          </section>
        );
      })}

      {mcpGroups.length > 0 && (
        <section>
          <h2 className="mb-2 font-mono text-sm font-600 text-foreground">MCP Servers</h2>
          {mcpGroups.map(([tool, servers]) => (
            <div key={tool} className="mb-3">
              <button onClick={() => toggleCollapse(`m:${tool}`)} className="mb-2 flex items-center gap-2 cursor-pointer">
                {collapsed.has(`m:${tool}`) ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                <span className="font-mono text-xs font-600" style={{ color: TOOL_META[tool]?.color }}>{TOOL_META[tool]?.label ?? tool}</span>
                <span className="rounded-full bg-[color:var(--color-muted)] px-2 text-xs tabular-nums text-[color:var(--color-muted-fg)]">{servers.length}</span>
              </button>
              {!collapsed.has(`m:${tool}`) && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {servers.map((m) => <McpCard key={m.id} mcp={m} />)}
                </div>
              )}
            </div>
          ))}
        </section>
      )}

      <BulkActionBar selectedIds={[...selected]} onClear={() => setSelected(new Set())} onDone={(m) => { show(m); refresh(); }} />
      <Toast message={message} />
    </div>
  );
}

function SegBtn({ active, onClick, children, ...rest }: { active: boolean; onClick: () => void; children: React.ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex min-h-10 items-center gap-1.5 px-3 text-sm transition-colors duration-150 cursor-pointer ${active ? "bg-accent text-[color:var(--color-primary)]" : "text-[color:var(--color-muted-fg)] hover:bg-[color:var(--color-muted)]"}`}
      {...rest}
    >
      {children}
    </button>
  );
}
