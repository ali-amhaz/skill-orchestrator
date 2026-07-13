import { NextResponse } from "next/server";
import { getKeyOrThrow } from "@/lib/config";
import { listModels } from "@/lib/nvidia";

export async function GET() {
  let key: string;
  try {
    key = await getKeyOrThrow();
  } catch {
    return NextResponse.json({ error: "No NVIDIA API key set. Add one in Settings." }, { status: 409 });
  }
  try {
    const models = await listModels(key);
    return NextResponse.json(models);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "upstream error" }, { status: 502 });
  }
}
