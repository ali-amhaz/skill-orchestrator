import os from "os";
import path from "path";
import type { ToolType } from "./types";

const HOME = os.homedir();

export interface SkillSource {
  id: string;
  label: string;
  path: string;
  scope: "global" | "plugin";
  tool: ToolType;
}

// Single-file tools store config in one file rather than a skills directory
export interface SingleFileSource {
  id: string;
  label: string;
  filePath: string;
  tool: ToolType;
}

export const GLOBAL_SKILL_SOURCES: SkillSource[] = [
  { id: "agents-global", label: "Agents (Global)", path: path.join(HOME, ".agents", "skills"), scope: "global", tool: "agents" },
  { id: "cursor-global", label: "Cursor (Global)", path: path.join(HOME, ".cursor", "skills"), scope: "global", tool: "cursor" },
  { id: "cursor-builtin", label: "Cursor Built-in", path: path.join(HOME, ".cursor", "skills-cursor"), scope: "global", tool: "cursor" },
  { id: "claude-global", label: "Claude (Global)", path: path.join(HOME, ".claude", "skills"), scope: "global", tool: "claude" },
  { id: "windsurf-global", label: "Windsurf (Global)", path: path.join(HOME, ".windsurf", "rules"), scope: "global", tool: "windsurf" },
  { id: "cline-global", label: "Cline (Global)", path: path.join(HOME, ".cline", "rules"), scope: "global", tool: "cline" },
  { id: "cline-global-alt", label: "Cline (Global Alt)", path: path.join(HOME, ".clinerules"), scope: "global", tool: "cline" },
  { id: "continue-global", label: "Continue (Global)", path: path.join(HOME, ".continue", "rules"), scope: "global", tool: "continue" },
  { id: "roo-global", label: "Roo Code (Global)", path: path.join(HOME, ".roo", "rules"), scope: "global", tool: "roo" },
  // added per SPEC §5
  { id: "opencode-global", label: "opencode (Global)", path: path.join(HOME, ".config", "opencode", "skill"), scope: "global", tool: "opencode" },
  { id: "antigravity-global", label: "Antigravity (Global)", path: path.join(HOME, ".antigravity", "skills"), scope: "global", tool: "antigravity" },
];

export const SINGLE_FILE_SOURCES: SingleFileSource[] = [
  { id: "copilot-global", label: "Copilot (Global)", filePath: path.join(HOME, ".github", "copilot-instructions.md"), tool: "copilot" },
  { id: "codex-global", label: "Codex (Global)", filePath: path.join(HOME, ".codex", "AGENTS.md"), tool: "codex" },
  { id: "aider-global", label: "Aider (Global)", filePath: path.join(HOME, ".aider.conf.yml"), tool: "aider" },
  { id: "augment-global", label: "Augment (Global)", filePath: path.join(HOME, "augment-guidelines.md"), tool: "augment" },
];

export const PLUGIN_SKILL_BASE = path.join(HOME, ".cursor", "plugins", "cache");

export interface InstallTarget {
  id: string;
  label: string;
  basePath: string;
  scope: "global" | "project";
  tool: ToolType;
}

export const INSTALL_TARGETS: InstallTarget[] = [
  { id: "agents-global", label: "Agents Global", basePath: path.join(HOME, ".agents", "skills"), scope: "global", tool: "agents" },
  { id: "cursor-global", label: "Cursor Global", basePath: path.join(HOME, ".cursor", "skills"), scope: "global", tool: "cursor" },
  { id: "claude-global", label: "Claude Global", basePath: path.join(HOME, ".claude", "skills"), scope: "global", tool: "claude" },
  { id: "windsurf-global", label: "Windsurf Global", basePath: path.join(HOME, ".windsurf", "rules"), scope: "global", tool: "windsurf" },
  { id: "cline-global", label: "Cline Global", basePath: path.join(HOME, ".cline", "rules"), scope: "global", tool: "cline" },
  { id: "continue-global", label: "Continue Global", basePath: path.join(HOME, ".continue", "rules"), scope: "global", tool: "continue" },
  { id: "roo-global", label: "Roo Code Global", basePath: path.join(HOME, ".roo", "rules"), scope: "global", tool: "roo" },
  { id: "opencode-global", label: "opencode Global", basePath: path.join(HOME, ".config", "opencode", "skill"), scope: "global", tool: "opencode" },
  { id: "antigravity-global", label: "Antigravity Global", basePath: path.join(HOME, ".antigravity", "skills"), scope: "global", tool: "antigravity" },
  { id: "agents-project", label: "Agents (Project)", basePath: ".agents/skills", scope: "project", tool: "agents" },
  { id: "cursor-project", label: "Cursor (Project)", basePath: ".cursor/skills", scope: "project", tool: "cursor" },
  { id: "claude-project", label: "Claude (Project)", basePath: ".claude/skills", scope: "project", tool: "claude" },
  { id: "windsurf-project", label: "Windsurf (Project)", basePath: ".windsurf/rules", scope: "project", tool: "windsurf" },
  { id: "cline-project", label: "Cline (Project)", basePath: ".cline/rules", scope: "project", tool: "cline" },
  { id: "continue-project", label: "Continue (Project)", basePath: ".continue/rules", scope: "project", tool: "continue" },
  { id: "roo-project", label: "Roo Code (Project)", basePath: ".roo/rules", scope: "project", tool: "roo" },
  { id: "opencode-project", label: "opencode (Project)", basePath: ".opencode/skill", scope: "project", tool: "opencode" },
  { id: "antigravity-project", label: "Antigravity (Project)", basePath: ".antigravity/skills", scope: "project", tool: "antigravity" },
];

export const CATEGORY_MAP: Record<string, string> = {
  "asc-": "App Store Connect",
  "swiftui-": "SwiftUI",
  "figma-": "Figma",
  "jira-": "JIRA",
  "cloudflare": "Cloudflare",
  "agents-sdk": "Cloudflare",
  "durable-objects": "Cloudflare",
  "workers-": "Cloudflare",
  "wrangler": "Cloudflare",
  "sandbox-sdk": "Cloudflare",
  "web-perf": "Performance",
  "plasmo-": "Chrome Extension",
  "code-connect": "Figma",
  "implement-design": "Figma",
  "design-system": "Design",
  "frontend-design": "Design",
  "animate": "Design",
  "arrange": "Design",
  "colorize": "Design",
  "polish": "Design",
  "distill": "Design",
  "bolder": "Design",
  "quieter": "Design",
  "typeset": "Design",
  "normalize": "Design",
  "adapt": "Design",
  "critique": "Design",
  "harden": "Design",
  "onboard": "Design",
  "optimize": "Performance",
  "delight": "Design",
  "extract": "Design",
  "overdrive": "Design",
  "clarify": "UX Writing",
  "audit": "Quality",
  "build-feature": "iOS Development",
  "add-component": "iOS Development",
  "explore-recipes": "iOS Development",
  "find-skills": "Utility",
  "ios-app-icon": "iOS Development",
  "app-icon": "iOS Development",
  "app-store": "App Store",
  "aso-": "App Store",
  "babysit": "Git/CI",
  "canvas": "Cursor",
  "create-rule": "Cursor",
  "create-skill": "Cursor",
  "create-subagent": "Cursor",
  "cursor-blame": "Cursor",
  "migrate-to-skills": "Cursor",
  "shell": "Cursor",
  "update-cursor": "Cursor",
  "pr-review": "Git/CI",
  "review": "Git/CI",
  "test-case": "Testing",
  "ui-design": "Design",
  "job-descriptor": "Utility",
  "capture-tasks": "JIRA",
  "generate-status": "JIRA",
  "search-company": "JIRA",
  "spec-to-backlog": "JIRA",
  "triage-issue": "JIRA",
  "teach-impeccable": "Design",
};

export function categorizeSkill(name: string): string {
  for (const [prefix, category] of Object.entries(CATEGORY_MAP)) {
    if (name.startsWith(prefix) || name.includes(prefix)) {
      return category;
    }
  }
  return "Other";
}

// Canonical domain vocabulary (SPEC §4). Distinct accessible hues on the dark bg.
export const DOMAIN_COLORS: Record<string, string> = {
  "Development": "#60A5FA",
  "Frontend/UI": "#38BDF8",
  "Design": "#C084FC",
  "Marketing": "#F472B6",
  "Copywriting": "#FB923C",
  "SEO": "#FBBF24",
  "Video/Media": "#F87171",
  "Data/Analytics": "#34D399",
  "DevOps/CI": "#2DD4BF",
  "Security": "#F43F5E",
  "Testing/QA": "#A3E635",
  "Docs/Writing": "#818CF8",
  "Productivity": "#4ADE80",
  "Research": "#22D3EE",
  "Automation": "#E879F9",
  "Product/PM": "#FCD34D",
  "Other": "#64748B",
};

export const TOOL_META: Record<ToolType, { label: string; color: string; icon: string }> = {
  cursor: { label: "Cursor", color: "#60A5FA", icon: "MousePointer2" },
  claude: { label: "Claude", color: "#FB923C", icon: "Bot" },
  agents: { label: "Agents", color: "#34D399", icon: "Users" },
  windsurf: { label: "Windsurf", color: "#22D3EE", icon: "Wind" },
  codex: { label: "Codex", color: "#A3E635", icon: "Code" },
  copilot: { label: "Copilot", color: "#C084FC", icon: "Cpu" },
  cline: { label: "Cline", color: "#2DD4BF", icon: "Terminal" },
  aider: { label: "Aider", color: "#F472B6", icon: "GitBranch" },
  continue: { label: "Continue", color: "#818CF8", icon: "ArrowRightCircle" },
  roo: { label: "Roo Code", color: "#FBBF24", icon: "Bird" },
  augment: { label: "Augment", color: "#F87171", icon: "Blocks" },
  opencode: { label: "opencode", color: "#4ADE80", icon: "SquareCode" },
  antigravity: { label: "Antigravity", color: "#E879F9", icon: "Orbit" },
  plugin: { label: "Plugin", color: "#94A3B8", icon: "Puzzle" },
};
