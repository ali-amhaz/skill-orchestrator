import type { Skill, McpServer } from "@/lib/types";

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-primary)] px-4 py-3">
      <div className="font-mono text-2xl font-700 tabular-nums text-foreground">{value}</div>
      <div className="text-xs text-[color:var(--color-muted-fg)]">{label}</div>
    </div>
  );
}

export function StatsCards({ skills, mcps }: { skills: Skill[]; mcps: McpServer[] }) {
  const enabled = skills.filter((s) => s.enabled).length;
  const tools = new Set(skills.map((s) => s.tool)).size;
  const domains = new Set(skills.flatMap((s) => s.domains ?? [])).size;
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      <Stat label="Total skills" value={skills.length} />
      <Stat label="Enabled" value={enabled} />
      <Stat label="Tools" value={tools} />
      <Stat label="MCPs" value={mcps.length} />
      <Stat label="Domains" value={domains} />
    </div>
  );
}
