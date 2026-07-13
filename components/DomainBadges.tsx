import { DOMAIN_COLORS } from "@/lib/constants";

export function DomainBadges({ domains }: { domains: string[] }) {
  if (!domains || domains.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1">
      {domains.map((d) => {
        const color = DOMAIN_COLORS[d] ?? DOMAIN_COLORS.Other;
        return (
          <span
            key={d}
            className="rounded px-1.5 py-0.5 text-[11px] font-500"
            style={{ color, backgroundColor: `${color}22` }}
          >
            {d}
          </span>
        );
      })}
    </div>
  );
}
