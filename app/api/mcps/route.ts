import { NextResponse } from "next/server";
import { scanAllMcps } from "@/lib/mcp-scanner";

export async function GET() {
  const mcps = await scanAllMcps();
  return NextResponse.json(mcps);
}
