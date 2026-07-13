import { NextResponse } from "next/server";
import {
  getSavedProjects, getDiscoveredProjects, getScanStatus,
  addProject, removeProject, startDiscoveryScan, stopDiscoveryScan,
} from "@/lib/projects";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  if (searchParams.get("status") === "1") {
    return NextResponse.json(getScanStatus());
  }
  const [saved, discovered] = await Promise.all([getSavedProjects(), getDiscoveredProjects()]);
  return NextResponse.json({ saved, discovered, status: getScanStatus() });
}

export async function POST(req: Request) {
  let body: { path?: string; scan?: boolean; stop?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }
  if (body.stop) {
    stopDiscoveryScan();
    return NextResponse.json({ stopped: true, status: getScanStatus() });
  }
  if (body.scan) {
    void startDiscoveryScan();
    return NextResponse.json({ started: true });
  }
  if (!body.path) return NextResponse.json({ error: "path required" }, { status: 400 });
  const project = await addProject(body.path);
  return NextResponse.json({ ok: true, project });
}

export async function DELETE(req: Request) {
  let body: { path?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }
  if (!body.path) return NextResponse.json({ error: "path required" }, { status: 400 });
  await removeProject(body.path);
  return NextResponse.json({ ok: true });
}
