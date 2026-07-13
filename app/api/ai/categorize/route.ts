import { NextResponse } from "next/server";
import { getKeyOrThrow, getSettings, getAiCache, setAiTags, hashSkill } from "@/lib/config";
import { scanAllSkills, getSkillContent } from "@/lib/skills-scanner";
import { chatJSON } from "@/lib/nvidia";
import type { Skill } from "@/lib/types";

const DOMAINS = [
  "Development", "Frontend/UI", "Design", "Marketing", "Copywriting", "SEO",
  "Video/Media", "Data/Analytics", "DevOps/CI", "Security", "Testing/QA",
  "Docs/Writing", "Productivity", "Research", "Automation", "Product/PM", "Other",
];

const SYSTEM = `You classify developer/AI "skills" into domains. Allowed domains (use ONLY these): ${DOMAINS.join(", ")}.
Assign 1-3 domains that best fit. Also write a single concise sentence "howToUse" describing when to use the skill.
Return JSON: {"domains": string[], "howToUse": string}`;

async function mapLimit<T, R>(items: T[], limit: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      out[idx] = await fn(items[idx]);
    }
  });
  await Promise.all(workers);
  return out;
}

export async function POST(req: Request) {
  let key: string;
  try {
    key = await getKeyOrThrow();
  } catch {
    return NextResponse.json({ error: "No NVIDIA API key set. Add one in Settings." }, { status: 409 });
  }

  let skillIds: string[] | undefined;
  try {
    ({ skillIds } = await req.json());
  } catch { /* body optional */ }

  const { model } = await getSettings();
  const cache = await getAiCache();
  const all = await scanAllSkills();

  // determine targets
  const targets: Skill[] = [];
  for (const s of all) {
    if (skillIds && !skillIds.includes(s.id)) continue;
    const content = await getSkillContent(s.filePath);
    const h = hashSkill(s.name, s.description, content);
    if (!skillIds && cache[s.id] && cache[s.id].hash === h) continue; // unchanged, skip
    (s as Skill & { _content?: string; _hash?: string })._content = content;
    (s as Skill & { _content?: string; _hash?: string })._hash = h;
    targets.push(s);
  }

  let tagged = 0, failed = 0;
  const skipped = all.length - targets.length;

  await mapLimit(targets, 4, async (s) => {
    const withExtra = s as Skill & { _content?: string; _hash?: string };
    try {
      const res = await chatJSON<{ domains: string[]; howToUse?: string }>({
        key, model,
        system: SYSTEM,
        user: `Name: ${s.name}\nDescription: ${s.description}\nContent:\n${(withExtra._content ?? "").slice(0, 1500)}`,
        maxTokens: 400,
      });
      let domains = (res.domains ?? []).filter((d) => DOMAINS.includes(d));
      if (domains.length === 0) domains = ["Other"];
      domains = domains.slice(0, 3);
      await setAiTags(s.id, { domains, howToUse: res.howToUse, hash: withExtra._hash ?? "", at: new Date().toISOString() });
      tagged++;
    } catch {
      failed++;
    }
  });

  return NextResponse.json({ tagged, skipped, failed });
}
