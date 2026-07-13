import type { Skill, DuplicatePair } from "./types";
import { DOMAIN_COLORS, TOOL_META } from "./constants";
import type { ToolType } from "./types";

export type GNodeKind = "skill" | "tool" | "domain";
export type GLinkKind = "tool" | "domain" | "duplicate";

export interface GNode {
  id: string;
  name: string;
  tool: string;
  domains: string[];
  color: string;
  val: number;
  kind: GNodeKind;
}

export interface GLink {
  source: string;
  target: string;
  kind: GLinkKind;
  strength: number;
}

export function toolNodeId(tool: string) {
  return `tool:${tool}`;
}
export function domainNodeId(domain: string) {
  return `domain:${domain}`;
}

/** Build a distribution graph: tool hubs + domain hubs + skill leaves. */
export function buildGraph(
  skills: Skill[],
  pairs: DuplicatePair[],
  colorBy: "tool" | "domain" = "tool",
): { nodes: GNode[]; links: GLink[] } {
  const nodes: GNode[] = [];
  const links: GLink[] = [];
  const skillIds = new Set(skills.map((s) => s.id));

  const tools = [...new Set(skills.map((s) => s.tool))];
  for (const t of tools) {
    const meta = TOOL_META[t as ToolType];
    const count = skills.filter((s) => s.tool === t).length;
    nodes.push({
      id: toolNodeId(t),
      name: meta?.label ?? t,
      tool: t,
      domains: [],
      color: meta?.color ?? "#94A3B8",
      val: 4 + Math.min(count, 20),
      kind: "tool",
    });
  }

  const domains = [...new Set(skills.flatMap((s) => (s.domains?.length ? s.domains : ["Other"])))];
  for (const d of domains) {
    const count = skills.filter((s) => (s.domains?.length ? s.domains : ["Other"]).includes(d)).length;
    nodes.push({
      id: domainNodeId(d),
      name: d,
      tool: "",
      domains: [d],
      color: DOMAIN_COLORS[d] ?? DOMAIN_COLORS.Other,
      val: 3 + Math.min(count, 16),
      kind: "domain",
    });
  }

  for (const s of skills) {
    const ds = s.domains?.length ? s.domains : ["Other"];
    const color =
      colorBy === "tool"
        ? (TOOL_META[s.tool as ToolType]?.color ?? "#94A3B8")
        : (DOMAIN_COLORS[ds[0]] ?? DOMAIN_COLORS.Other);
    nodes.push({
      id: s.id,
      name: s.name,
      tool: s.tool,
      domains: ds,
      color,
      val: 1 + Math.min(ds.length, 4),
      kind: "skill",
    });

    links.push({ source: s.id, target: toolNodeId(s.tool), kind: "tool", strength: 0.55 });
    for (const d of ds) {
      links.push({ source: s.id, target: domainNodeId(d), kind: "domain", strength: 0.25 });
    }
  }

  for (const p of pairs) {
    if (skillIds.has(p.aId) && skillIds.has(p.bId)) {
      links.push({ source: p.aId, target: p.bId, kind: "duplicate", strength: p.similarity });
    }
  }

  return { nodes, links };
}
