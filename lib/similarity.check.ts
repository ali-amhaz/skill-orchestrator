import assert from "node:assert";
import { jaccard, tokenize, similarity, rankByGoal } from "./similarity";
import type { Skill } from "./types";

assert.equal(jaccard(tokenize("alpha beta gamma"), tokenize("alpha beta gamma")), 1);
assert.equal(jaccard(tokenize("alpha beta"), tokenize("delta echo")), 0);

const mk = (id: string, name: string, desc: string): Skill =>
  ({ id, name, description: desc, content: desc, domains: [] } as unknown as Skill);

assert.ok(similarity(mk("1", "deploy app", "deploy the app to prod"), mk("2", "deploy application", "deploy the app to production")) > 0.35);
assert.ok(similarity(mk("1", "deploy", "ship code"), mk("2", "poem", "write a haiku")) < 0.35);

// rankByGoal puts the obvious match first
const skills = [
  mk("x", "haiku writer", "write poetry and haiku"),
  mk("y", "deploy kubernetes", "deploy containers to kubernetes cluster in production"),
];
assert.equal(rankByGoal(skills, "deploy my app to kubernetes production")[0].id, "y");

console.log("OK similarity");
