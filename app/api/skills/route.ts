import { NextResponse } from "next/server";
import { scanAllSkills, getSkillById } from "@/lib/skills-scanner";
import { getAiCache } from "@/lib/config";
import type { BulkAction } from "@/lib/types";
import { copySkill, moveSkill, deleteSkill, toggleSkill } from "@/lib/skill-writer";
import { resolveTargetBase } from "@/lib/install";
import fs from "fs/promises";

export async function GET() {
  const skills = await scanAllSkills();
  let cache: Record<string, { domains: string[]; howToUse?: string }> = {};
  try { cache = await getAiCache(); } catch { /* cache optional */ }
  for (const s of skills) if (cache[s.id]) s.domains = cache[s.id].domains;
  return NextResponse.json(skills);
}

// Bulk actions (Phase 2)
export async function POST(req: Request) {
  let body: BulkAction;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { action, skillIds, targetId, projectPath } = body ?? {};
  if (!action || !Array.isArray(skillIds) || skillIds.length === 0) {
    return NextResponse.json({ error: "action and skillIds required" }, { status: 400 });
  }

  const results: { id: string; ok: boolean; error?: string }[] = [];

  for (const id of skillIds) {
    try {
      const skill = await getSkillById(id);
      if (!skill) throw new Error("skill not found");

      if (action === "copy" || action === "move") {
        if (!targetId) throw new Error("targetId required");
        const { basePath } = resolveTargetBase(targetId, projectPath);
        if (action === "copy") await copySkill(skill.dirPath, basePath, skill.name);
        else await moveSkill(skill.dirPath, basePath, skill.name);
      } else if (action === "delete") {
        if (skill.kind === "config") await fs.unlink(skill.filePath);
        else await deleteSkill(skill.dirPath);
      } else if (action === "toggle") {
        if (skill.kind !== "skill") throw new Error("toggle only supported for skills");
        await toggleSkill(skill.filePath, !skill.enabled);
      } else {
        throw new Error(`unknown action ${action}`);
      }
      results.push({ id, ok: true });
    } catch (e) {
      results.push({ id, ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  }

  return NextResponse.json({ ok: true, results });
}
