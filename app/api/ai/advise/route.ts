import { NextResponse } from "next/server";
import { getKeyOrThrow, getSettings, getAiCache } from "@/lib/config";
import { scanAllSkills } from "@/lib/skills-scanner";
import { rankByGoal } from "@/lib/similarity";
import { chatStream } from "@/lib/nvidia";

const SYSTEM = `You are an advisor for a developer's personal catalog of AI "skills" (reusable agent instructions).
Given the user's goal and a catalog of their EXISTING skills, recommend the most relevant ones.
For each recommendation: give the skill name and a one-line "why". Group them in a sensible order of use.
If a useful skill exists but isn't installed for the tool they'll likely use, note that.
If nothing fits, say so and suggest what kind of skill to look for. Respond in concise markdown.`;

export async function POST(req: Request) {
  let key: string;
  try {
    key = await getKeyOrThrow();
  } catch {
    return NextResponse.json({ error: "No NVIDIA API key set. Add one in Settings." }, { status: 409 });
  }

  let goal: string;
  try {
    ({ goal } = await req.json());
  } catch {
    return NextResponse.json({ error: "goal required" }, { status: 400 });
  }
  if (!goal || !goal.trim()) return NextResponse.json({ error: "goal required" }, { status: 400 });

  const { model } = await getSettings();
  const skills = await scanAllSkills();
  try {
    const cache = await getAiCache();
    for (const s of skills) if (cache[s.id]) s.domains = cache[s.id].domains;
  } catch { /* cache optional */ }

  const ranked = rankByGoal(skills, goal, 150);
  const tools = [...new Set(skills.map((s) => s.tool))].join(", ");
  const catalog = ranked
    .map((s) => `- [${s.tool}] ${s.name} — ${s.description || "(no description)"}${s.domains?.length ? ` {${s.domains.join(", ")}}` : ""}`)
    .join("\n");

  try {
    const upstream = await chatStream({
      key, model,
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: `My goal: ${goal}\n\nTools I use: ${tools}\n\nMy skill catalog:\n${catalog}` },
      ],
    });
    if (!upstream.ok || !upstream.body) {
      return NextResponse.json({ error: `upstream ${upstream.status}` }, { status: 502 });
    }
    return new Response(upstream.body, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "upstream error" }, { status: 502 });
  }
}
