import { NextResponse } from "next/server";
import { getSkillById, getSkillContent } from "@/lib/skills-scanner";
import { getAiCache } from "@/lib/config";
import { updateSkillContent, deleteSkill } from "@/lib/skill-writer";
import fs from "fs/promises";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const skill = await getSkillById(id);
  if (!skill) return NextResponse.json({ error: "not found" }, { status: 404 });
  const raw = await getSkillContent(skill.filePath);
  let howToUse: string | undefined;
  try {
    const cache = await getAiCache();
    if (cache[id]) { skill.domains = cache[id].domains; howToUse = cache[id].howToUse; }
  } catch { /* cache optional */ }
  return NextResponse.json({ ...skill, raw, howToUse });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const skill = await getSkillById(id);
  if (!skill) return NextResponse.json({ error: "not found" }, { status: 404 });
  let content: string;
  try {
    ({ content } = await req.json());
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }
  if (typeof content !== "string") return NextResponse.json({ error: "content required" }, { status: 400 });
  await updateSkillContent(skill.filePath, content);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const skill = await getSkillById(id);
  if (!skill) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (skill.kind === "config") await fs.unlink(skill.filePath);
  else await deleteSkill(skill.dirPath);
  return NextResponse.json({ ok: true });
}
