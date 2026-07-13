"use client";
import { useEffect, useState } from "react";
import { INSTALL_TARGETS } from "@/lib/constants";

export interface TargetSelection {
  targetId: string;
  projectPath?: string;
}

export function TargetPicker({
  value,
  onChange,
  label = "Target",
}: {
  value: TargetSelection;
  onChange: (v: TargetSelection) => void;
  label?: string;
}) {
  const [projects, setProjects] = useState<{ path: string; name: string }[]>([]);
  const target = INSTALL_TARGETS.find((t) => t.id === value.targetId);
  const needsProject = target?.scope === "project";

  useEffect(() => {
    fetch("/api/projects")
      .then((r) => r.json())
      .then((d) => setProjects(d.saved ?? []))
      .catch(() => setProjects([]));
  }, []);

  return (
    <div className="flex flex-col gap-2">
      <label className="text-xs font-500 text-[color:var(--color-muted-fg)]">
        {label}
        <select
          value={value.targetId}
          onChange={(e) => onChange({ ...value, targetId: e.target.value })}
          className="mt-1 min-h-10 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-primary)] px-2 text-sm text-foreground cursor-pointer focus:border-accent"
        >
          <option value="">Select a target…</option>
          <optgroup label="Global">
            {INSTALL_TARGETS.filter((t) => t.scope === "global").map((t) => (
              <option key={t.id} value={t.id}>{t.label}</option>
            ))}
          </optgroup>
          <optgroup label="Project">
            {INSTALL_TARGETS.filter((t) => t.scope === "project").map((t) => (
              <option key={t.id} value={t.id}>{t.label}</option>
            ))}
          </optgroup>
        </select>
      </label>

      {needsProject && (
        <label className="text-xs font-500 text-[color:var(--color-muted-fg)]">
          Project
          {projects.length > 0 ? (
            <select
              value={value.projectPath ?? ""}
              onChange={(e) => onChange({ ...value, projectPath: e.target.value })}
              className="mt-1 min-h-10 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-primary)] px-2 text-sm text-foreground cursor-pointer focus:border-accent"
            >
              <option value="">Select a project…</option>
              {projects.map((p) => (
                <option key={p.path} value={p.path}>{p.name} — {p.path}</option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              value={value.projectPath ?? ""}
              onChange={(e) => onChange({ ...value, projectPath: e.target.value })}
              placeholder="/absolute/path/to/project"
              className="mt-1 min-h-10 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-primary)] px-2 text-sm text-foreground focus:border-accent"
            />
          )}
        </label>
      )}
    </div>
  );
}
