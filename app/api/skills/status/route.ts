import { NextResponse } from "next/server";
import { getSkillScanStatus } from "@/lib/skills-scanner";

export async function GET() {
  return NextResponse.json(getSkillScanStatus());
}
