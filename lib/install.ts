import path from "path";
import fs from "fs/promises";
import os from "os";
import { execFile } from "child_process";
import { promisify } from "util";
import matter from "gray-matter";
import { INSTALL_TARGETS } from "./constants";
import { copySkill } from "./skill-writer";

const pexec = promisify(execFile);

export function resolveTargetBase(targetId: string, projectPath?: string): { basePath: string; tool: string } {
  const t = INSTALL_TARGETS.find((x) => x.id === targetId);
  if (!t) throw new Error(`Unknown target ${targetId}`);
  if (t.scope === "project") {
    if (!projectPath) throw new Error("projectPath required for project target");
    return { basePath: path.join(projectPath, t.basePath), tool: t.tool };
  }
  return { basePath: t.basePath, tool: t.tool };
}

export interface DiscoveredSkillDir {
  relPath: string;
  name: string;
  description: string;
}

async function walkForSkillDirs(
  root: string,
  dir: string,
  depth: number,
  out: DiscoveredSkillDir[]
): Promise<void> {
  if (depth > 6) return;
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    if (!e.isDirectory()) continue;
    if (e.name === ".git" || e.name === "node_modules") continue;
    const full = path.join(dir, e.name);
    const skillFile = path.join(full, "SKILL.md");
    try {
      const raw = await fs.readFile(skillFile, "utf-8");
      const { data } = matter(raw);
      out.push({
        relPath: path.relative(root, full),
        name: (data.name as string) || e.name,
        description: (data.description as string) || "",
      });
      // a skill dir can still nest others, keep walking
    } catch {
      // no SKILL.md here
    }
    await walkForSkillDirs(root, full, depth + 1, out);
  }
}

export async function cloneAndDiscover(repoUrl: string): Promise<{ tmpDir: string; skillDirs: DiscoveredSkillDir[] }> {
  if (!/^https?:\/\/|^git@/.test(repoUrl)) throw new Error("Invalid repo URL"); // trust boundary
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "csa-clone-"));
  await pexec("git", ["clone", "--depth", "1", repoUrl, tmpDir], { timeout: 60_000 });
  const skillDirs: DiscoveredSkillDir[] = [];
  await walkForSkillDirs(tmpDir, tmpDir, 0, skillDirs);
  return { tmpDir, skillDirs };
}

export async function installFromClone(tmpDir: string, relPaths: string[], basePath: string): Promise<string[]> {
  // trust boundary: only operate inside a real tmp clone dir
  const realTmp = path.resolve(tmpDir);
  if (!realTmp.startsWith(path.resolve(os.tmpdir()))) throw new Error("Invalid clone token");
  const installed: string[] = [];
  try {
    for (const rel of relPaths) {
      const srcDir = path.join(realTmp, rel);
      const name = path.basename(rel);
      await copySkill(srcDir, basePath, name);
      installed.push(name);
    }
  } finally {
    await fs.rm(realTmp, { recursive: true, force: true });
  }
  return installed;
}
