import fs from "fs/promises";
import path from "path";
import os from "os";

/** App config lives here. Migrates once from the old Custom Skills Ali dir. */
export const CONFIG_DIR = path.join(os.homedir(), ".skill-orchestrator");
const LEGACY_DIR = path.join(os.homedir(), ".custom-skills-ali");

let migrateAttempted = false;

export async function ensureConfigDir(): Promise<string> {
  if (!migrateAttempted) {
    migrateAttempted = true;
    try {
      await fs.access(CONFIG_DIR);
    } catch {
      try {
        await fs.access(LEGACY_DIR);
        await fs.rename(LEGACY_DIR, CONFIG_DIR);
      } catch {
        /* no legacy dir */
      }
    }
  }
  await fs.mkdir(CONFIG_DIR, { recursive: true });
  return CONFIG_DIR;
}
