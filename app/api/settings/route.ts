import { NextResponse } from "next/server";
import { getSettings, saveSettings, type AppSettings } from "@/lib/config";

export async function GET() {
  const s = await getSettings();
  return NextResponse.json({
    hasKey: !!s.apiKey,
    model: s.model,
    customSkillDirs: s.customSkillDirs,
    customMcpFiles: s.customMcpFiles,
  });
}

export async function PUT(req: Request) {
  let body: Partial<AppSettings>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }
  await saveSettings(body);
  const s = await getSettings();
  return NextResponse.json({
    ok: true,
    hasKey: !!s.apiKey,
    customSkillDirs: s.customSkillDirs,
    customMcpFiles: s.customMcpFiles,
  });
}
