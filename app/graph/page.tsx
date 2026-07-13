"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { useSkills } from "@/lib/hooks";
import { candidatePairs } from "@/lib/similarity";
import { buildGraph } from "@/lib/graph";
import { DOMAIN_COLORS, TOOL_META } from "@/lib/constants";
import type { ToolType } from "@/lib/types";
import { BubbleGraph } from "@/components/BubbleGraph";
import { Spinner } from "@/components/Spinner";
import { EmptyState } from "@/components/EmptyState";
import { ToolBadge } from "@/components/ToolBadge";
import { DomainBadges } from "@/components/DomainBadges";
import { HelpTip } from "@/components/HelpTip";

export default function GraphPage() {
  const { skills, loading, error, refresh } = useSkills();
  const [toolFilter, setToolFilter] = useState<string[]>([]);
  const [domainFilter, setDomainFilter] = useState<string[]>([]);
  const [colorBy, setColorBy] = useState<"tool" | "domain">("tool");
  const [showToolLinks, setShowToolLinks] = useState(true);
  const [showDomainLinks, setShowDomainLinks] = useState(true);
  const [showOverlap, setShowOverlap] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string>();

  // ponytail: local similarity only when overlap links are on.
  const pairs = useMemo(
    () => (showOverlap ? candidatePairs(skills, 0.55) : []),
    [skills, showOverlap],
  );
  const graph = useMemo(() => buildGraph(skills, pairs, colorBy), [skills, pairs, colorBy]);
  const skillMap = useMemo(() => new Map(skills.map((s) => [s.id, s])), [skills]);

  const links = useMemo(
    () =>
      graph.links.filter((l) => {
        if (l.kind === "tool") return showToolLinks;
        if (l.kind === "domain") return showDomainLinks;
        if (l.kind === "duplicate") return showOverlap;
        return false;
      }),
    [graph.links, showToolLinks, showDomainLinks, showOverlap],
  );

  const presentDomains = [...new Set(skills.flatMap((s) => s.domains ?? []))].sort();
  const presentTools = [...new Set(skills.map((s) => s.tool))].sort();

  const dimmed = (id: string) => {
    if (id.startsWith("tool:")) {
      const t = id.slice(5);
      if (toolFilter.length && !toolFilter.includes(t)) return true;
      if (domainFilter.length) {
        // keep tool hub if any matching skill under it
        const has = skills.some(
          (s) => s.tool === t && domainFilter.some((d) => (s.domains ?? []).includes(d)),
        );
        return !has;
      }
      return false;
    }
    if (id.startsWith("domain:")) {
      const d = id.slice(7);
      if (domainFilter.length && !domainFilter.includes(d)) return true;
      if (toolFilter.length) {
        const has = skills.some(
          (s) => toolFilter.includes(s.tool) && (s.domains ?? []).includes(d),
        );
        return !has;
      }
      return false;
    }
    const s = skillMap.get(id);
    if (!s) return true;
    if (toolFilter.length && !toolFilter.includes(s.tool)) return true;
    if (domainFilter.length && !domainFilter.some((d) => (s.domains ?? []).includes(d))) return true;
    if (search.trim() && !s.name.toLowerCase().includes(search.trim().toLowerCase())) return true;
    return false;
  };

  const toggle = (arr: string[], v: string, set: (a: string[]) => void) =>
    set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  const selected = selectedId ? skillMap.get(selectedId) : undefined;

  if (loading) return <Spinner label="Building graph…" />;
  if (error) return <EmptyState icon="TriangleAlert" title="Couldn't load skills" message={error} action={{ label: "Retry", onClick: refresh }} />;
  if (skills.length === 0) return <EmptyState icon="Share2" title="No skills to graph" message="Scan for skills first." action={{ label: "Go to Dashboard", href: "/" }} />;

  return (
    <div className="relative">
      <div className="mb-3 flex flex-col gap-2 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-primary)] p-3">
        <div className="flex flex-wrap items-center gap-2">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Highlight by name…" className="input max-w-xs" />
          <HelpTip
            text="Square hubs = tools. Ring hubs = domains. Skills link to both so you can see distribution. Color by tool or domain; toggle which link types to show."
            label="Graph help"
          />
          <div className="flex overflow-hidden rounded-md border border-[color:var(--color-border)]">
            <Seg active={colorBy === "tool"} onClick={() => setColorBy("tool")}>Color: tool</Seg>
            <Seg active={colorBy === "domain"} onClick={() => setColorBy("domain")}>Color: domain</Seg>
          </div>
          <label className="flex items-center gap-1.5 text-xs text-[color:var(--color-muted-fg)] cursor-pointer">
            <input type="checkbox" checked={showToolLinks} onChange={(e) => setShowToolLinks(e.target.checked)} className="h-4 w-4 accent-[color:var(--color-accent)]" />
            Tool links
          </label>
          <label className="flex items-center gap-1.5 text-xs text-[color:var(--color-muted-fg)] cursor-pointer">
            <input type="checkbox" checked={showDomainLinks} onChange={(e) => setShowDomainLinks(e.target.checked)} className="h-4 w-4 accent-[color:var(--color-accent)]" />
            Domain links
          </label>
          <label className="flex items-center gap-1.5 text-xs text-[color:var(--color-muted-fg)] cursor-pointer">
            <input type="checkbox" checked={showOverlap} onChange={(e) => setShowOverlap(e.target.checked)} className="h-4 w-4 accent-[color:var(--color-accent)]" />
            Overlap
          </label>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <span className="text-xs font-500 text-[color:var(--color-muted-fg)]">Tool:</span>
          {presentTools.map((t) => (
            <button
              key={t}
              onClick={() => toggle(toolFilter, t, setToolFilter)}
              aria-pressed={toolFilter.includes(t)}
              className="rounded-full border px-2.5 py-1 text-xs cursor-pointer transition-colors duration-150"
              style={
                toolFilter.includes(t)
                  ? { backgroundColor: TOOL_META[t as ToolType]?.color, borderColor: TOOL_META[t as ToolType]?.color, color: "#fff" }
                  : { borderColor: "var(--color-border)", color: "var(--color-muted-fg)" }
              }
            >
              {TOOL_META[t as ToolType]?.label ?? t}
            </button>
          ))}
        </div>
        {presentDomains.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            <span className="text-xs font-500 text-[color:var(--color-muted-fg)]">Domain:</span>
            {presentDomains.map((d) => (
              <button
                key={d}
                onClick={() => toggle(domainFilter, d, setDomainFilter)}
                aria-pressed={domainFilter.includes(d)}
                className="rounded-full border px-2.5 py-1 text-xs cursor-pointer transition-colors duration-150"
                style={
                  domainFilter.includes(d)
                    ? { backgroundColor: DOMAIN_COLORS[d], borderColor: DOMAIN_COLORS[d], color: "#fff" }
                    : { borderColor: DOMAIN_COLORS[d] ?? "var(--color-border)", color: DOMAIN_COLORS[d] ?? "var(--color-muted-fg)" }
                }
              >
                {d}
              </button>
            ))}
          </div>
        )}
      </div>

      <BubbleGraph nodes={graph.nodes} links={links} onSelect={setSelectedId} dimmed={dimmed} skillCount={skills.length} />

      {selected && (
        <aside className="absolute right-3 top-16 z-10 w-72 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-primary)] p-4 shadow-xl">
          <div className="flex items-start justify-between gap-2">
            <span className="font-mono text-sm font-600 text-foreground">{selected.name}</span>
            <button onClick={() => setSelectedId(undefined)} aria-label="Close" className="text-[color:var(--color-muted-fg)] hover:text-foreground cursor-pointer">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-2"><ToolBadge tool={selected.tool} /></div>
          <p className="mt-2 line-clamp-4 text-xs text-[color:var(--color-muted-fg)]">{selected.description}</p>
          <div className="mt-2"><DomainBadges domains={selected.domains} /></div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className="rounded-md border border-[color:var(--color-border)] px-2 py-1 text-xs hover:bg-[color:var(--color-muted)] cursor-pointer"
              onClick={() => setToolFilter([selected.tool])}
            >
              Focus tool
            </button>
            {(selected.domains ?? []).slice(0, 2).map((d) => (
              <button
                key={d}
                type="button"
                className="rounded-md border border-[color:var(--color-border)] px-2 py-1 text-xs hover:bg-[color:var(--color-muted)] cursor-pointer"
                onClick={() => setDomainFilter([d])}
              >
                Focus {d}
              </button>
            ))}
          </div>
          <Link href={`/skills/${selected.id}`} className="mt-3 inline-block btn-primary">Open detail</Link>
        </aside>
      )}
    </div>
  );
}

function Seg({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex min-h-9 items-center px-3 text-xs font-500 transition-colors duration-150 cursor-pointer ${
        active ? "bg-accent text-white" : "text-[color:var(--color-muted-fg)] hover:bg-[color:var(--color-muted)]"
      }`}
    >
      {children}
    </button>
  );
}
