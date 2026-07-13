#!/usr/bin/env node
/**
 * Stage Next standalone + static assets for electron-builder extraResources.
 * Next does not copy .next/static (or public/) into standalone by itself.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const standalone = path.join(root, ".next", "standalone");
const staticSrc = path.join(root, ".next", "static");
const staticDest = path.join(standalone, ".next", "static");
const publicSrc = path.join(root, "public");
const publicDest = path.join(standalone, "public");
const outDir = path.join(root, "electron-dist", "standalone");

function cp(src, dest) {
  fs.cpSync(src, dest, { recursive: true });
}

if (!fs.existsSync(path.join(standalone, "server.js"))) {
  console.error("Missing .next/standalone/server.js — run `next build` first");
  process.exit(1);
}

fs.mkdirSync(path.join(standalone, ".next"), { recursive: true });
cp(staticSrc, staticDest);
if (fs.existsSync(publicSrc)) cp(publicSrc, publicDest);

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(path.dirname(outDir), { recursive: true });
cp(standalone, outDir);
console.log("Staged standalone →", outDir);
