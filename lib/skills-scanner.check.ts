import { scanAllSkills } from "./skills-scanner";

const skills = await scanAllSkills();
console.log(`scanned ${skills.length} skills`);
if (!Array.isArray(skills)) throw new Error("expected array");
for (const s of skills) {
  if (!s.id || !s.tool || !("domains" in s) || !("kind" in s)) throw new Error("bad skill shape: " + s.name);
}
console.log("OK: all skills have id/tool/domains/kind");
