import assert from "node:assert";
import { resolveTargetBase, cloneAndDiscover } from "./install";

// unknown target throws
assert.throws(() => resolveTargetBase("does-not-exist"), /Unknown target/);
// project target without path throws
assert.throws(() => resolveTargetBase("cursor-project"), /projectPath required/);
// global target resolves
assert.ok(resolveTargetBase("cursor-global").basePath.length > 0);
// URL validator rejects junk
await assert.rejects(cloneAndDiscover("; rm -rf /"), /Invalid repo URL/);
await assert.rejects(cloneAndDiscover("not a url"), /Invalid repo URL/);
console.log("OK install");
