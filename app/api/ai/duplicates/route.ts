import { NextResponse } from "next/server";
import { getKeyOrThrow, getSettings } from "@/lib/config";
import { scanAllSkills, getSkillContent } from "@/lib/skills-scanner";
import { candidatePairs } from "@/lib/similarity";
import { chatJSON } from "@/lib/nvidia";
import type { DuplicatePair } from "@/lib/types";

const SYSTEM = `You judge whether pairs of developer/AI "skills" do the same work.
For each pair return a verdict: "duplicate" (same purpose), "overlap" (partial), or "distinct".
Return JSON: {"pairs":[{"aId":string,"bId":string,"verdict":"duplicate|overlap|distinct","reason":string}]}`;

export async function POST() {
  let key: string;
  try {
    key = await getKeyOrThrow();
  } catch {
    return NextResponse.json({ error: "No NVIDIA API key set. Add one in Settings." }, { status: 409 });
  }

  const { model } = await getSettings();
  const skills = await scanAllSkills();
  // attach capped content for the similarity body term
  for (const s of skills) s.content = (await getSkillContent(s.filePath)).slice(0, 2000);

  const shortlist = candidatePairs(skills, 0.35).slice(0, 40); // ponytail: cap AI spend at 40 pairs
  if (shortlist.length === 0) return NextResponse.json({ pairs: [] });

  const byId = new Map(skills.map((s) => [s.id, s]));
  const promptPairs = shortlist.map((p) => ({
    aId: p.aId, bId: p.bId,
    a: { name: byId.get(p.aId)?.name, description: byId.get(p.aId)?.description },
    b: { name: byId.get(p.bId)?.name, description: byId.get(p.bId)?.description },
  }));

  try {
    const res = await chatJSON<{ pairs: { aId: string; bId: string; verdict: DuplicatePair["aiVerdict"]; reason: string }[] }>({
      key, model,
      system: SYSTEM,
      user: JSON.stringify(promptPairs),
      maxTokens: 1200,
    });

    const verdicts = new Map(res.pairs.map((p) => [`${p.aId}|${p.bId}`, p]));
    const merged: DuplicatePair[] = shortlist.map((p) => {
      const v = verdicts.get(`${p.aId}|${p.bId}`);
      return { ...p, aiVerdict: v?.verdict, reason: v?.reason };
    }).filter((p) => p.aiVerdict !== "distinct");

    const rank = { duplicate: 0, overlap: 1 } as Record<string, number>;
    merged.sort((a, b) => (rank[a.aiVerdict ?? "overlap"] - rank[b.aiVerdict ?? "overlap"]) || b.similarity - a.similarity);

    return NextResponse.json({ pairs: merged });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "upstream error" }, { status: 502 });
  }
}
