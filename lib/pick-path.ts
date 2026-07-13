"use client";

declare global {
  interface Window {
    skillOrchestrator?: {
      pickDirectory: () => Promise<string | null>;
      pickFile: () => Promise<string | null>;
    };
  }
}

export function hasNativePicker(): boolean {
  return typeof window !== "undefined" && !!window.skillOrchestrator;
}

export async function pickDirectory(): Promise<string | null> {
  return window.skillOrchestrator?.pickDirectory() ?? null;
}

export async function pickFile(): Promise<string | null> {
  return window.skillOrchestrator?.pickFile() ?? null;
}
