import fs from "fs/promises";
import path from "path";
import type { ToolType } from "./types";
import { CONFIG_DIR, ensureConfigDir } from "./paths";
import { discoveryRoots } from "./platform-paths";

const PROJECTS_FILE = path.join(CONFIG_DIR, "projects.json");
const DISCOVERED_CACHE_FILE = path.join(CONFIG_DIR, "discovered-cache.json");

const SKILL_SUBDIRS: { subdir: string; tool: ToolType }[] = [
  { subdir: ".agents/skills", tool: "agents" },
  { subdir: ".cursor/skills", tool: "cursor" },
  { subdir: ".claude/skills", tool: "claude" },
  { subdir: ".windsurf/rules", tool: "windsurf" },
  { subdir: ".cline/rules", tool: "cline" },
  { subdir: ".clinerules", tool: "cline" },
  { subdir: ".continue/rules", tool: "continue" },
  { subdir: ".roo/rules", tool: "roo" },
  { subdir: ".opencode/skill", tool: "opencode" },
  { subdir: ".antigravity/skills", tool: "antigravity" },
];

export interface SavedProject {
  path: string;
  name: string;
  addedAt: string;
}

interface DiscoveryCache {
  discovered: string[];
  scannedAt: string;
  scanDurationMs: number;
}

interface ScanStatus {
  running: boolean;
  found: number;
  currentDir: string;
  startedAt: number;
  rootsTotal: number;
  rootsDone: number;
  stopped: boolean;
  progress: number;
}

let scanStatus: ScanStatus = {
  running: false, found: 0, currentDir: "", startedAt: 0,
  rootsTotal: 0, rootsDone: 0, stopped: false, progress: 0,
};
let abortScan = false;
let latestDiscovered: string[] = [];

export async function getSavedProjects(): Promise<SavedProject[]> {
  try {
    const raw = await fs.readFile(PROJECTS_FILE, "utf-8");
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export async function addProject(projectPath: string): Promise<SavedProject> {
  await ensureConfigDir();
  const projects = await getSavedProjects();

  const normalized = path.resolve(projectPath);
  if (projects.some((p) => p.path === normalized)) {
    return projects.find((p) => p.path === normalized)!;
  }

  const project: SavedProject = {
    path: normalized,
    name: path.basename(normalized),
    addedAt: new Date().toISOString(),
  };

  projects.push(project);
  await fs.writeFile(PROJECTS_FILE, JSON.stringify(projects, null, 2));
  return project;
}

export async function removeProject(projectPath: string): Promise<void> {
  const projects = await getSavedProjects();
  const filtered = projects.filter((p) => p.path !== projectPath);
  await ensureConfigDir();
  await fs.writeFile(PROJECTS_FILE, JSON.stringify(filtered, null, 2));
}

// --- Discovery engine ---

const SKIP_DIRS = new Set([
  "node_modules", ".git", ".svn", ".hg", "vendor", "Pods",
  "build", "dist", "DerivedData", ".build", ".swiftpm",
  ".Trash", ".npm", ".nvm", ".cargo", ".rustup",
  ".local", ".cache", ".docker", ".vscode", ".cursor",
  "go", "pkg", "libexec", "share", "include", "lib",
  "sbin", "bin", "etc", "man", "info",
  "Library", "Applications", "Pictures", "Music", "Movies",
  "Public", "Photos",
  "Windows", "Program Files", "Program Files (x86)", "ProgramData",
  "$Recycle.Bin", "System Volume Information", "AppData",
]);

const MAX_DEPTH = 5;

async function hasSkillDir(dirPath: string): Promise<boolean> {
  for (const { subdir } of SKILL_SUBDIRS) {
    try {
      await fs.access(path.join(dirPath, subdir));
      return true;
    } catch { /* */ }
  }
  return false;
}

async function walkForProjects(
  dirPath: string,
  depth: number,
  results: string[],
  visited: Set<string>
): Promise<void> {
  if (abortScan || depth > MAX_DEPTH) return;

  let realPath: string;
  try {
    realPath = await fs.realpath(dirPath);
  } catch {
    return;
  }
  if (visited.has(realPath)) return;
  visited.add(realPath);

  scanStatus.currentDir = dirPath;

  try {
    const entries = await fs.readdir(dirPath, { withFileTypes: true });

    const dirs = entries.filter((e) => {
      if (!e.isDirectory()) return false;
      if (e.name.startsWith(".") && depth > 0) return false;
      if (SKIP_DIRS.has(e.name)) return false;
      return true;
    });

    const batchSize = 10;
    for (let i = 0; i < dirs.length; i += batchSize) {
      if (abortScan) return;
      const batch = dirs.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async (entry) => {
          if (abortScan) return;
          const fullPath = path.join(dirPath, entry.name);
          if (await hasSkillDir(fullPath)) {
            results.push(fullPath);
            scanStatus.found = results.length;
          }
          await walkForProjects(fullPath, depth + 1, results, visited);
        })
      );
    }
  } catch {
    // permission denied
  }
}

async function loadCachedDiscovery(): Promise<DiscoveryCache | null> {
  try {
    const raw = await fs.readFile(DISCOVERED_CACHE_FILE, "utf-8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function saveCachedDiscovery(discovered: string[], durationMs: number): Promise<void> {
  await ensureConfigDir();
  const cache: DiscoveryCache = {
    discovered,
    scannedAt: new Date().toISOString(),
    scanDurationMs: durationMs,
  };
  await fs.writeFile(DISCOVERED_CACHE_FILE, JSON.stringify(cache, null, 2));
}

export function getScanStatus() {
  return {
    ...scanStatus,
    elapsedMs: scanStatus.running ? Date.now() - scanStatus.startedAt : 0,
  };
}

export function stopDiscoveryScan(): void {
  if (scanStatus.running) abortScan = true;
}

export async function getDiscoveredProjects(): Promise<{ discovered: string[]; cached: boolean; scannedAt?: string }> {
  if (latestDiscovered.length > 0) {
    return { discovered: latestDiscovered, cached: true };
  }

  const cache = await loadCachedDiscovery();
  if (cache) {
    latestDiscovered = cache.discovered;
    return { discovered: cache.discovered, cached: true, scannedAt: cache.scannedAt };
  }

  return { discovered: [], cached: false };
}

export async function startDiscoveryScan(): Promise<void> {
  if (scanStatus.running) return;

  abortScan = false;
  const discovered: string[] = [];
  const visited = new Set<string>();
  const scanRoots = await discoveryRoots();

  scanStatus = {
    running: true, found: 0, currentDir: "", startedAt: Date.now(),
    rootsTotal: scanRoots.length, rootsDone: 0, stopped: false, progress: 0,
  };

  for (const scanDir of scanRoots) {
    if (abortScan) break;
    try {
      await fs.access(scanDir);
      await walkForProjects(scanDir, 0, discovered, visited);
    } catch { /* */ }
    scanStatus.rootsDone += 1;
    scanStatus.progress = scanRoots.length
      ? Math.round((scanStatus.rootsDone / scanRoots.length) * 100)
      : 100;
  }

  const unique = [...new Set(discovered)].sort((a, b) => a.localeCompare(b));
  const durationMs = Date.now() - scanStatus.startedAt;
  const wasStopped = abortScan;

  latestDiscovered = unique;
  await saveCachedDiscovery(unique, durationMs);

  scanStatus = {
    running: false, found: unique.length, currentDir: "", startedAt: 0,
    rootsTotal: scanRoots.length, rootsDone: scanRoots.length,
    stopped: wasStopped, progress: 100,
  };
  abortScan = false;
}

export function getProjectSkillDirs(projectPath: string): { path: string; tool: ToolType }[] {
  return SKILL_SUBDIRS.map(({ subdir, tool }) => ({
    path: path.join(projectPath, subdir),
    tool,
  }));
}
