"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Skill } from "@/lib/types";
import { ToolBadge } from "./ToolBadge";
import { DomainBadges } from "./DomainBadges";

export function SkillCard({
  skill,
  selected,
  onSelect,
  onToggle,
}: {
  skill: Skill;
  selected?: boolean;
  onSelect?: (id: string, checked: boolean) => void;
  onToggle?: (skill: Skill) => void;
}) {
  const router = useRouter();
  return (
    <div
      role="link"
      tabIndex={0}
      onClick={() => router.push(`/skills/${skill.id}`)}
      onKeyDown={(e) => {
        if (e.key === "Enter") router.push(`/skills/${skill.id}`);
      }}
      className={`group relative flex h-full min-h-[9.5rem] flex-col gap-2 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-primary)] p-3 transition-colors duration-150 ease-out hover:border-accent cursor-pointer ${
        skill.enabled ? "" : "opacity-60"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          {onSelect && (
            <input
              type="checkbox"
              checked={!!selected}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => onSelect(skill.id, e.target.checked)}
              aria-label={`Select ${skill.name}`}
              className="h-4 w-4 shrink-0 cursor-pointer accent-[color:var(--color-accent)]"
            />
          )}
          <Link
            href={`/skills/${skill.id}`}
            onClick={(e) => e.stopPropagation()}
            className="truncate font-mono text-sm font-600 text-foreground hover:text-accent"
          >
            {skill.name}
          </Link>
        </div>
        <ToolBadge tool={skill.tool} />
      </div>

      <p className="line-clamp-2 text-xs text-[color:var(--color-muted-fg)]">
        {skill.description || <span className="italic">No description</span>}
      </p>

      <DomainBadges domains={skill.domains} />

      <div className="mt-auto flex items-center justify-between pt-1">
        <span className="text-[11px] uppercase tracking-wide text-[color:var(--color-muted-fg)]">
          {skill.scope} · {skill.kind}
        </span>
        {skill.kind === "skill" && onToggle && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggle(skill);
            }}
            aria-pressed={skill.enabled}
            className={`rounded-full px-2 py-0.5 text-[11px] font-500 transition-colors duration-150 cursor-pointer ${
              skill.enabled ? "bg-accent/20 text-accent" : "bg-[color:var(--color-muted)] text-[color:var(--color-muted-fg)]"
            }`}
          >
            {skill.enabled ? "Enabled" : "Disabled"}
          </button>
        )}
      </div>
    </div>
  );
}
