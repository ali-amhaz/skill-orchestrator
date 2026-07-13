import fs from "fs/promises";
import path from "path";
import os from "os";
import { getSavedProjects } from "./projects";
import { appSupport } from "./platform-paths";
import { getSettings } from "./config";
import type { McpServer, ToolType } from "./types";

const b64 = (s: string) => Buffer.from(s).toString("base64url");

export function parseMcpConfig(
  json: unknown, configPath: string, tool: ToolType, scope: "global" | "project"
): McpServer[] {
  const obj = json as Record<string, unknown>;
  const map = (obj?.mcpServers ?? obj?.mcp ?? obj?.servers ?? {}) as Record<string, Record<string, unknown>>;
  const out: McpServer[] = [];
  for (const [name, v] of Object.entries(map)) {
    const url = v?.url as string | undefined;
    const command = v?.command as string | undefined;
    const t = String(v?.type ?? v?.transport ?? "").toLowerCase();
    const transport: McpServer["transport"] =
      t === "sse" ? "sse" : url ? "http" : command ? "stdio" : "unknown";
    const enabled = !(v?.enabled === false || v?.disabled === true);
    out.push({
      id: b64(`${configPath}#${name}`),
      name, tool, scope, configPath, transport,
      command, args: v?.args as string[] | undefined, url, enabled, raw: v ?? {},
    });
  }
  return out;
}

const HOME = os.homedir();
function globalMcpFiles(): [string, ToolType][] {
  return [
    [path.join(HOME, ".cursor", "mcp.json"), "cursor"],
    [path.join(HOME, ".claude.json"), "claude"],
    [appSupport("Claude", "claude_desktop_config.json"), "claude"],
    [path.join(HOME, ".codeium", "windsurf", "mcp_config.json"), "windsurf"],
    [appSupport("Code", "User", "globalStorage", "saoudrizwan.claude-dev", "settings", "cline_mcp_settings.json"), "cline"],
    [path.join(HOME, ".config", "opencode", "opencode.json"), "opencode"],
    [path.join(HOME, ".continue", "config.json"), "continue"],
  ];
}

async function readJson(p: string): Promise<unknown | null> {
  try { return JSON.parse(await fs.readFile(p, "utf-8")); } catch { return null; }
}

export async function scanAllMcps(): Promise<McpServer[]> {
  const out: McpServer[] = [];
  for (const [p, tool] of globalMcpFiles()) {
    const j = await readJson(p);
    if (j) out.push(...parseMcpConfig(j, p, tool, "global"));
  }
  const { customMcpFiles } = await getSettings();
  for (const p of customMcpFiles) {
    const j = await readJson(p);
    if (j) out.push(...parseMcpConfig(j, p, "cursor", "global"));
  }
  for (const proj of await getSavedProjects()) {
    for (const [rel, tool] of [[".cursor/mcp.json", "cursor"], [".mcp.json", "cursor"], [".vscode/mcp.json", "cursor"]] as [string, ToolType][]) {
      const p = path.join(proj.path, rel);
      const j = await readJson(p);
      if (j) out.push(...parseMcpConfig(j, p, tool, "project"));
    }
  }
  // dedupe by id
  return [...new Map(out.map((m) => [m.id, m])).values()];
}
