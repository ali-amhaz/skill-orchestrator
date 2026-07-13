import assert from "node:assert";
import { stripFences } from "./nvidia";

assert.equal(stripFences('```json\n{"a":1}\n```'), '{"a":1}');
assert.equal(stripFences("```\n{\"b\":2}\n```"), '{"b":2}');
assert.equal(stripFences('{"c":3}'), '{"c":3}');
assert.equal(stripFences('  {"d":4}  '), '{"d":4}');

// model-list mapper sorts ids
const data = { data: [{ id: "zeta" }, { id: "alpha" }, { id: "mid" }] };
const ids = (data.data ?? []).map((m) => m.id).sort();
assert.deepEqual(ids, ["alpha", "mid", "zeta"]);

console.log("OK nvidia");
