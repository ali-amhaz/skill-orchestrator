import { NextResponse } from "next/server";
import type { InstallRequest } from "@/lib/types";
import { resolveTargetBase, cloneAndDiscover, installFromClone } from "@/lib/install";
import { getSkillById } from "@/lib/skills-scanner";
import { copySkill, createSkill } from "@/lib/skill-writer";

export async function POST(req: Request) {
  let body: InstallRequest;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  try {
    if (body.source === "git") {
      if (!body.repoUrl) return NextResponse.json({ error: "repoUrl required" }, { status: 400 });
      if (!body.selectedSkillDirs || body.selectedSkillDirs.length === 0) {
        // First call: clone + discover, return skills + token
        const { tmpDir, skillDirs } = await cloneAndDiscover(body.repoUrl);
        return NextResponse.json({ skillDirs, cloneToken: tmpDir });
      }
      if (!body.cloneToken) return NextResponse.json({ error: "cloneToken required to install" }, { status: 400 });
      const { basePath } = resolveTargetBase(body.targetId, body.projectPath);
      const installed = await installFromClone(body.cloneToken, body.selectedSkillDirs, basePath);
      return NextResponse.json({ ok: true, installed });
    }

    if (body.source === "copy") {
      if (!body.sourceSkillId) return NextResponse.json({ error: "sourceSkillId required" }, { status: 400 });
      const skill = await getSkillById(body.sourceSkillId);
      if (!skill) return NextResponse.json({ error: "source skill not found" }, { status: 404 });
      const { basePath } = resolveTargetBase(body.targetId, body.projectPath);
      await copySkill(skill.dirPath, basePath, skill.name);
      return NextResponse.json({ ok: true, installed: [skill.name] });
    }

    if (body.source === "create") {
      if (!body.skillName) return NextResponse.json({ error: "skillName required" }, { status: 400 });
      const { basePath } = resolveTargetBase(body.targetId, body.projectPath);
      await createSkill(basePath, body.skillName, body.content ?? "");
      return NextResponse.json({ ok: true, installed: [body.skillName] });
    }

    return NextResponse.json({ error: "unknown source" }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "install failed" }, { status: 400 });
  }
}
