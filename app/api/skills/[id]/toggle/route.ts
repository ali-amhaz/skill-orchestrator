import { NextResponse } from "next/server";
import { getSkillById } from "@/lib/skills-scanner";
import { toggleSkill } from "@/lib/skill-writer";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const skill = await getSkillById(id);
  if (!skill) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (skill.kind !== "skill") {
    return NextResponse.json({ error: "toggle not supported for this kind" }, { status: 400 });
  }
  let enabled: boolean;
  try {
    ({ enabled } = await req.json());
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }
  const newPath = await toggleSkill(skill.filePath, enabled);
  return NextResponse.json({ path: newPath });
}
