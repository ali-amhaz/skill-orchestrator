import { NextResponse } from "next/server";
import { getKeyOrThrow, getSettings } from "@/lib/config";
import { getSkillById } from "@/lib/skills-scanner";
import { chatJSON } from "@/lib/nvidia";

const SYSTEM = `You merge two overlapping developer/AI "skills" into ONE superior SKILL.md.
Combine the best of both, remove duplication, keep it coherent, and include valid YAML frontmatter with name + description.
Return JSON: {"name":string,"description":string,"content":string} where content is the full SKILL.md markdown (including frontmatter).`;

export async function POST(req: Request) {
  let key: string;
  try {
    key = await getKeyOrThrow();
  } catch {
    return NextResponse.json({ error: "No NVIDIA API key set. Add one in Settings." }, { status: 409 });
  }

  let aId: string, bId: string;
  try {
    ({ aId, bId } = await req.json());
  } catch {
    return NextResponse.json({ error: "aId and bId required" }, { status: 400 });
  }

  const [a, b] = await Promise.all([getSkillById(aId), getSkillById(bId)]);
  if (!a || !b) return NextResponse.json({ error: "one or both skills not found" }, { status: 404 });

  const { model } = await getSettings();
  try {
    const res = await chatJSON<{ name: string; description: string; content: string }>({
      key, model,
      system: SYSTEM,
      user: `SKILL A (${a.name}):\n${(a.content ?? "").slice(0, 6000)}\n\n---\n\nSKILL B (${b.name}):\n${(b.content ?? "").slice(0, 6000)}`,
      maxTokens: 2000,
    });
    return NextResponse.json(res);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "upstream error" }, { status: 502 });
  }
}
