import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import type { AiTagCache, AiTagEntry } from "./types";
import { CONFIG_DIR, ensureConfigDir } from "./paths";

const SETTINGS = path.join(CONFIG_DIR, "settings.json");
const AICACHE = path.join(CONFIG_DIR, "ai-cache.json");

export interface AppSettings {
  apiKey: string;
  model: string;
  customSkillDirs: string[];
  customMcpFiles: string[];
}

const DEFAULTS: AppSettings = {
  apiKey: "",
  model: "meta/llama-3.3-70b-instruct",
  customSkillDirs: [],
  customMcpFiles: [],
};

async function readJson<T>(p: string, dflt: T): Promise<T> {
  try { return JSON.parse(await fs.readFile(p, "utf-8")); } catch { return dflt; }
}

export async function getSettings(): Promise<AppSettings> {
  await ensureConfigDir();
  const raw = await readJson<Partial<AppSettings>>(SETTINGS, {});
  return {
    ...DEFAULTS,
    ...raw,
    customSkillDirs: Array.isArray(raw.customSkillDirs) ? raw.customSkillDirs : [],
    customMcpFiles: Array.isArray(raw.customMcpFiles) ? raw.customMcpFiles : [],
  };
}

export async function saveSettings(p: Partial<AppSettings>): Promise<void> {
  await ensureConfigDir();
  const cur = await getSettings();
  const next = { ...cur, ...Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined)) };
  await fs.writeFile(SETTINGS, JSON.stringify(next, null, 2), { mode: 0o600 });
}

export async function getKeyOrThrow(): Promise<string> {
  const { apiKey } = await getSettings();
  if (!apiKey) {
    const e = new Error("No NVIDIA API key set. Add one in Settings.") as Error & { code?: string };
    e.code = "NO_KEY";
    throw e;
  }
  return apiKey;
}

export async function getAiCache(): Promise<AiTagCache> {
  await ensureConfigDir();
  return readJson<AiTagCache>(AICACHE, {});
}

export async function setAiTags(skillId: string, entry: AiTagEntry): Promise<void> {
  await ensureConfigDir();
  const c = await getAiCache();
  c[skillId] = entry;
  await fs.writeFile(AICACHE, JSON.stringify(c, null, 2));
}

export function hashSkill(name: string, description: string, content: string): string {
  return crypto.createHash("sha1").update(name + "\n" + description + "\n" + content.slice(0, 2000)).digest("hex").slice(0, 16);
}
