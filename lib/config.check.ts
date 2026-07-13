import assert from "node:assert";
import { hashSkill, getSettings } from "./config";

// hashSkill is deterministic and content-sensitive
const a = hashSkill("name", "desc", "content body");
const b = hashSkill("name", "desc", "content body");
const c = hashSkill("name", "desc", "different body");
assert.equal(a, b, "same input -> same hash");
assert.notEqual(a, c, "different input -> different hash");
assert.equal(a.length, 16, "16-char hash");

// getSettings returns a default model even with no file
const s = await getSettings();
assert.ok(typeof s.model === "string" && s.model.length > 0, "has default model");
assert.ok(Array.isArray(s.customSkillDirs), "customSkillDirs array");
assert.ok(Array.isArray(s.customMcpFiles), "customMcpFiles array");

console.log("OK config");
