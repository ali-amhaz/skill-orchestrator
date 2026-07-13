"use client";
import { FolderOpen } from "lucide-react";
import { hasNativePicker, pickDirectory, pickFile } from "@/lib/pick-path";

/** Browse button — only useful under Electron (absolute paths). */
export function PathBrowseButton({
  mode,
  onPick,
}: {
  mode: "directory" | "file";
  onPick: (path: string) => void;
}) {
  if (!hasNativePicker()) return null;

  return (
    <button
      type="button"
      onClick={async () => {
        const p = mode === "directory" ? await pickDirectory() : await pickFile();
        if (p) onPick(p);
      }}
      className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[color:var(--color-border)] px-3 py-1.5 text-sm hover:bg-[color:var(--color-muted)] cursor-pointer"
      title="Browse"
    >
      <FolderOpen className="h-4 w-4" /> Browse
    </button>
  );
}
