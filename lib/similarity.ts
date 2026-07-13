import type { Skill, DuplicatePair } from "./types";

export function tokenize(s: string): Set<string> {
  return new Set((s.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((w) => w.length >= 3));
}

export function jaccard(a: Set<string>, b: Set<string>): number {
  if (!a.size && !b.size) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

export function similarity(a: Skill, b: Skill): number {
  const nameDesc = (s: Skill) => tokenize(s.name + " " + s.description);
  const body = (s: Skill) => tokenize((s.content ?? "") + " " + s.description);
  return 0.6 * jaccard(nameDesc(a), nameDesc(b)) + 0.4 * jaccard(body(a), body(b));
}

// ponytail: O(n^2) over pairs. Fine for hundreds of skills; shard by shared
// token buckets if the catalog grows into thousands.
export function candidatePairs(skills: Skill[], threshold = 0.35): DuplicatePair[] {
  const out: DuplicatePair[] = [];
  for (let i = 0; i < skills.length; i++)
    for (let j = i + 1; j < skills.length; j++) {
      const sim = similarity(skills[i], skills[j]);
      if (sim >= threshold) out.push({ aId: skills[i].id, bId: skills[j].id, similarity: sim });
    }
  return out.sort((x, y) => y.similarity - x.similarity);
}

// ponytail: keyword overlap, not embeddings. Upgrade to embeddings only if recall is poor.
export function rankByGoal(skills: Skill[], goal: string, limit = 150): Skill[] {
  const g = tokenize(goal);
  return skills
    .map((s) => ({ s, score: jaccard(g, tokenize(s.name + " " + s.description + " " + (s.domains ?? []).join(" "))) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.s);
}
