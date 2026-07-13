import assert from "node:assert";
import { buildGraph, toolNodeId, domainNodeId } from "./graph";
import type { Skill, DuplicatePair } from "./types";

const mk = (id: string, tool: string, domains: string[]): Skill =>
  ({ id, name: id, tool, domains } as unknown as Skill);

const skills = [
  mk("a", "cursor", ["Design"]),
  mk("b", "cursor", ["Design"]),
  mk("c", "claude", ["Security"]),
];
const pairs: DuplicatePair[] = [{ aId: "a", bId: "c", similarity: 0.5 }];

const g = buildGraph(skills, pairs, "tool");
assert.ok(g.nodes.some((n) => n.id === toolNodeId("cursor") && n.kind === "tool"), "cursor tool hub");
assert.ok(g.nodes.some((n) => n.id === toolNodeId("claude") && n.kind === "tool"), "claude tool hub");
assert.ok(g.nodes.some((n) => n.id === domainNodeId("Design") && n.kind === "domain"), "Design domain hub");
assert.ok(g.nodes.some((n) => n.id === domainNodeId("Security") && n.kind === "domain"), "Security domain hub");
assert.equal(g.nodes.filter((n) => n.kind === "skill").length, 3, "3 skill nodes");
assert.ok(g.links.some((l) => l.kind === "tool" && l.source === "a"), "a→tool link");
assert.ok(g.links.some((l) => l.kind === "domain" && l.source === "a"), "a→domain link");
assert.ok(g.links.some((l) => l.kind === "duplicate"), "duplicate link");

const byDomain = buildGraph(skills, [], "domain");
assert.equal(byDomain.nodes.find((n) => n.id === "a")?.color, "#C084FC", "domain coloring");

console.log("OK graph");
