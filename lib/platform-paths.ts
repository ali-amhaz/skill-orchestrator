import fs from "fs/promises";
import os from "os";
import path from "path";

type Platform = "darwin" | "win32" | "linux" | string;

/** Pure helper for checks — pass platform/env explicitly. */
export function appSupportFor(
  platform: Platform,
  home: string,
  appData: string | undefined,
  ...parts: string[]
): string {
  if (platform === "win32") {
    const base = appData || path.join(home, "AppData", "Roaming");
    return path.join(base, ...parts);
  }
  if (platform === "darwin") {
    return path.join(home, "Library", "Application Support", ...parts);
  }
  // linux / other: XDG-ish
  return path.join(home, ".config", ...parts);
}

export function appSupport(...parts: string[]): string {
  return appSupportFor(process.platform, os.homedir(), process.env.APPDATA, ...parts);
}

const DARWIN_SKIP_ROOT = new Set([
  "System", "Library", "cores", "private", "sbin", "bin", "usr", "etc", "tmp", "dev",
  "Users", "Volumes",
]);

const WIN_SKIP = new Set([
  "Windows", "Program Files", "Program Files (x86)", "ProgramData",
  "$Recycle.Bin", "System Volume Information", "Recovery", "PerfLogs",
]);

async function existingDirs(candidates: string[]): Promise<string[]> {
  const out: string[] = [];
  for (const p of candidates) {
    try {
      await fs.access(p);
      out.push(p);
    } catch { /* */ }
  }
  return out;
}

async function childrenOf(parent: string, skip?: Set<string>): Promise<string[]> {
  try {
    const entries = await fs.readdir(parent, { withFileTypes: true });
    return entries
      .filter((e) => e.isDirectory() && !e.name.startsWith(".") && !(skip?.has(e.name)))
      .map((e) => path.join(parent, e.name));
  } catch {
    return [];
  }
}

export async function discoveryRoots(
  platform: Platform = process.platform
): Promise<string[]> {
  const roots: string[] = [];

  if (platform === "win32") {
    const users = path.join("C:\\", "Users");
    roots.push(...(await childrenOf(users, new Set(["Public", "Default", "Default User", "All Users"]))));
    // ponytail: probe A–Z; only existing drives matter
    for (let c = 65; c <= 90; c++) {
      const letter = String.fromCharCode(c);
      const drive = `${letter}:\\`;
      try {
        await fs.access(drive);
        if (letter !== "C") roots.push(drive);
        else {
          for (const child of await childrenOf(drive, WIN_SKIP)) {
            if (!roots.includes(child) && !child.startsWith(users)) roots.push(child);
          }
        }
      } catch { /* */ }
    }
    return roots;
  }

  if (platform === "darwin") {
    roots.push(...(await childrenOf("/Users", new Set(["Shared"]))));
    for (const d of ["/opt", "/var/www", "/srv"]) roots.push(d);
    for (const v of await childrenOf("/Volumes", new Set(["Macintosh HD"]))) roots.push(v);
    try {
      const top = await fs.readdir("/", { withFileTypes: true });
      for (const e of top) {
        if (!e.isDirectory() || e.name.startsWith(".") || DARWIN_SKIP_ROOT.has(e.name)) continue;
        const p = path.join("/", e.name);
        if (!roots.includes(p)) roots.push(p);
      }
    } catch { /* */ }
    return existingDirs(roots);
  }

  // linux
  roots.push(...(await childrenOf("/home")));
  for (const d of ["/opt", "/var/www", "/srv"]) roots.push(d);
  roots.push(...(await childrenOf("/mnt")));
  roots.push(...(await childrenOf("/media")));
  return existingDirs(roots);
}
