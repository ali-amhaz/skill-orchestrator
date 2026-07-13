"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Skill, McpServer } from "./types";

export interface SkillScanProgress {
  running: boolean;
  sourcesTotal: number;
  sourcesDone: number;
  currentLabel: string;
  found: number;
  progress: number;
}

export function useSkills() {
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [scanProgress, setScanProgress] = useState<SkillScanProgress | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopPoll = () => {
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
  };

  const load = useCallback(async (refresh = false) => {
    setLoading(true);
    setError(undefined);
    setScanProgress({ running: true, sourcesTotal: 0, sourcesDone: 0, currentLabel: "Starting…", found: 0, progress: 0 });
    stopPoll();
    pollRef.current = setInterval(async () => {
      try {
        const r = await fetch("/api/skills/status");
        if (r.ok) setScanProgress(await r.json());
      } catch { /* */ }
    }, 300);
    try {
      const r = await fetch(`/api/skills${refresh ? "?refresh=1" : ""}`);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      setSkills(await r.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load skills");
    } finally {
      stopPoll();
      setScanProgress(null);
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); return stopPoll; }, [load]);
  useEffect(() => {
    const h = () => void load(true);
    window.addEventListener("csa:refresh", h);
    return () => window.removeEventListener("csa:refresh", h);
  }, [load]);

  return { skills, loading, error, scanProgress, refresh: () => load(true) };
}

export function useMcps() {
  const [mcps, setMcps] = useState<McpServer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();

  const load = useCallback(async () => {
    setLoading(true);
    setError(undefined);
    try {
      const r = await fetch("/api/mcps");
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      setMcps(await r.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load MCPs");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    const h = () => void load();
    window.addEventListener("csa:refresh", h);
    return () => window.removeEventListener("csa:refresh", h);
  }, [load]);

  return { mcps, loading, error, refresh: load };
}
