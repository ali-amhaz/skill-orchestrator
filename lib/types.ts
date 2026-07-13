export type ToolType =
  | "cursor" | "claude" | "agents" | "windsurf" | "codex" | "copilot"
  | "cline" | "aider" | "continue" | "roo" | "augment"
  | "opencode" | "antigravity" | "plugin";

export interface SkillFrontmatter {
  name: string;
  description: string;
  [key: string]: unknown;
}

export interface Skill {
  id: string;
  name: string;
  description: string;
  category: string;
  domains: string[];
  filePath: string;
  dirPath: string;
  sourceId: string;
  sourceLabel: string;
  scope: "global" | "plugin" | "project";
  tool: ToolType;
  kind: "skill" | "rule" | "config";
  enabled: boolean;
  fileSize: number;
  modifiedAt: string;
  frontmatter: SkillFrontmatter;
  content?: string;
}

export interface McpServer {
  id: string;
  name: string;
  tool: ToolType;
  scope: "global" | "project";
  configPath: string;
  transport: "stdio" | "http" | "sse" | "unknown";
  command?: string;
  args?: string[];
  url?: string;
  enabled: boolean;
  raw: Record<string, unknown>;
}

export interface InstallRequest {
  source: "git" | "copy" | "create";
  targetId: string;
  projectPath?: string;
  repoUrl?: string;
  selectedSkillDirs?: string[];
  cloneToken?: string;
  sourceSkillId?: string;
  skillName?: string;
  content?: string;
}

export interface BulkAction {
  action: "copy" | "move" | "delete" | "toggle";
  skillIds: string[];
  targetId?: string;
  projectPath?: string;
}

export interface AiTagEntry {
  domains: string[];
  howToUse?: string;
  hash: string;
  at: string;
}
export type AiTagCache = Record<string, AiTagEntry>;

export interface DuplicatePair {
  aId: string;
  bId: string;
  similarity: number;
  aiVerdict?: "duplicate" | "overlap" | "distinct";
  reason?: string;
}
