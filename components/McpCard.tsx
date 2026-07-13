"use client";
import { Radio, Globe, Terminal, HelpCircle, Copy, Check } from "lucide-react";
import { useState } from "react";
import type { McpServer } from "@/lib/types";
import { ToolBadge } from "./ToolBadge";

const TRANSPORT_ICON = { stdio: Terminal, http: Globe, sse: Radio, unknown: HelpCircle };

// ponytail: read-only in v1. Editing MCP json configs is out of scope for now.
export function McpCard({ mcp }: { mcp: McpServer }) {
  const [copied, setCopied] = useState(false);
  const TIcon = TRANSPORT_ICON[mcp.transport];
  const detail = mcp.url ?? [mcp.command, ...(mcp.args ?? [])].filter(Boolean).join(" ");

  return (
    <div className={`flex flex-col gap-2 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-primary)] p-3 ${mcp.enabled ? "" : "opacity-60"}`}>
      <div className="flex items-start justify-between gap-2">
        <span className="truncate font-mono text-sm font-600 text-foreground">{mcp.name}</span>
        <ToolBadge tool={mcp.tool} />
      </div>
      <div className="flex items-center gap-1.5 text-xs text-[color:var(--color-muted-fg)]">
        <TIcon className="h-3.5 w-3.5" aria-hidden />
        <span className="uppercase tracking-wide">{mcp.transport}</span>
        <span>·</span>
        <span className={mcp.enabled ? "text-accent" : ""}>{mcp.enabled ? "enabled" : "disabled"}</span>
      </div>
      {detail && (
        <code className="truncate rounded bg-[color:var(--color-muted)] px-2 py-1 font-mono text-[11px] text-foreground" title={detail}>
          {detail}
        </code>
      )}
      <button
        onClick={() => {
          navigator.clipboard.writeText(mcp.configPath);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
        className="inline-flex w-fit items-center gap-1 text-[11px] text-[color:var(--color-muted-fg)] hover:text-foreground cursor-pointer"
        title={mcp.configPath}
      >
        {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
        <span className="max-w-[220px] truncate">{mcp.configPath}</span>
      </button>
    </div>
  );
}
