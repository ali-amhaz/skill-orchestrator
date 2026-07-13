"use client";

export function ProgressBar({
  progress,
  label,
  detail,
}: {
  progress: number;
  label?: string;
  detail?: string;
}) {
  const pct = Math.max(0, Math.min(100, progress));
  return (
    <div className="flex flex-col gap-1.5" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      {(label || detail) && (
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-[color:var(--color-muted-fg)]">
          {label && <span className="text-foreground">{label}</span>}
          {detail && <span className="truncate font-mono">{detail}</span>}
        </div>
      )}
      <div className="h-2 overflow-hidden rounded-full bg-[color:var(--color-muted)]">
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-200"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-xs tabular-nums text-[color:var(--color-muted-fg)]">{pct}%</span>
    </div>
  );
}
