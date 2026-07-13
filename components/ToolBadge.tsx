import { TOOL_META } from "@/lib/constants";
import type { ToolType } from "@/lib/types";
import { Icon } from "./Icon";

export function ToolBadge({ tool, className = "" }: { tool: ToolType; className?: string }) {
  const meta = TOOL_META[tool] ?? TOOL_META.plugin;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-500 ${className}`}
      style={{ color: meta.color, borderColor: meta.color }}
    >
      <Icon name={meta.icon} className="h-3.5 w-3.5" aria-hidden />
      {meta.label}
    </span>
  );
}
