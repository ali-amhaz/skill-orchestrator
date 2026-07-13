"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import type { GNode, GLink } from "@/lib/graph";
import { useTheme } from "./ThemeProvider";

const ForceGraph2D = dynamic(() => import("react-force-graph-2d"), { ssr: false }) as unknown as React.ComponentType<Record<string, unknown>>;

function cssVar(name: string, fallback: string) {
  if (typeof window === "undefined") return fallback;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

function truncate(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  if (ctx.measureText(text).width <= maxW) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > maxW) t = t.slice(0, -1);
  return `${t}…`;
}

type FgApi = {
  d3Force?: (
    name: string,
    force?: unknown,
  ) => {
    strength?: (n: number | ((d: GNode) => number)) => unknown;
    distance?: (n: number | ((l: GLink & { source: GNode; target: GNode }) => number)) => unknown;
    radius?: (n: number | ((d: GNode) => number)) => unknown;
  } | undefined;
  zoomToFit?: (ms?: number, px?: number) => void;
};

export function BubbleGraph({
  nodes, links, onSelect, dimmed, skillCount,
}: {
  nodes: GNode[];
  links: GLink[];
  onSelect: (id: string) => void;
  dimmed?: (id: string) => boolean;
  skillCount?: number;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const fgRef = useRef<FgApi | null>(null);
  const [size, setSize] = useState({ w: 800, h: 600 });
  const [reduced, setReduced] = useState(false);
  const { theme } = useTheme();
  const [palette, setPalette] = useState({
    bg: "#0F172A",
    fg: "#F8FAFC",
    muted: "#94A3B8",
    accent: "#22C55E",
    destructive: "#EF4444",
  });

  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    setPalette({
      bg: cssVar("--graph-bg", "#0F172A"),
      fg: cssVar("--color-foreground", "#F8FAFC"),
      muted: cssVar("--color-muted-fg", "#94A3B8"),
      accent: cssVar("--color-accent", "#22C55E"),
      destructive: cssVar("--color-destructive", "#EF4444"),
    });
  }, [theme]);

  const tuneForces = useCallback(() => {
    const fg = fgRef.current;
    if (!fg?.d3Force) return;
    // Stronger repulsion + longer links = clearer gaps between hubs/skills
    fg.d3Force("charge")?.strength?.(-320);
    fg.d3Force("link")?.distance?.((l) => {
      if (l.kind === "tool") return 110;
      if (l.kind === "domain") return 150;
      return 180;
    });
  }, []);

  useEffect(() => {
    tuneForces();
  }, [tuneForces, nodes.length, links.length, size.w, size.h]);

  const data = { nodes: nodes.map((n) => ({ ...n })), links: links.map((l) => ({ ...l })) };
  const count = skillCount ?? nodes.filter((n) => n.kind === "skill").length;

  return (
    <div ref={wrapRef} className="relative h-[70dvh] w-full overflow-hidden rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-primary)]">
      <div className="pointer-events-none absolute inset-x-0 top-3 z-10 flex flex-wrap justify-center gap-2 px-3">
        <span className="pill">{count} skills</span>
        <span className="pill gap-3 text-[color:var(--color-muted-fg)]">
          <span className="inline-flex items-center gap-1"><span className="inline-block h-2.5 w-2.5 rounded-sm bg-sky-400" /> tool hub</span>
          <span className="inline-flex items-center gap-1"><span className="inline-block h-2.5 w-2.5 rounded-full bg-violet-400" /> domain hub</span>
          <span className="inline-flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-full bg-[color:var(--color-destructive)]" /> overlap</span>
        </span>
      </div>
      <ForceGraph2D
        ref={(r: FgApi | null) => {
          fgRef.current = r;
          if (r) tuneForces();
        }}
        graphData={data}
        width={size.w}
        height={size.h}
        backgroundColor={palette.bg}
        nodeVal="val"
        nodeLabel={(n: GNode) =>
          n.kind === "tool" ? `Tool · ${n.name}` : n.kind === "domain" ? `Domain · ${n.name}` : `${n.name} · ${n.tool}`
        }
        nodeRelSize={5}
        linkColor={(l: GLink) => {
          if (l.kind === "duplicate") return `${palette.destructive}99`;
          if (l.kind === "tool") return "rgba(56,189,248,0.35)";
          return "rgba(167,139,250,0.28)";
        }}
        linkWidth={(l: GLink) => (l.kind === "duplicate" ? 1.5 + l.strength : l.kind === "tool" ? 1 : 0.6)}
        cooldownTicks={reduced ? 0 : 140}
        warmupTicks={reduced ? 140 : 50}
        onEngineStop={() => {
          if (!reduced) fgRef.current?.zoomToFit?.(350, 72);
        }}
        onNodeClick={(n: GNode) => {
          if (n.kind === "skill") onSelect(n.id);
        }}
        nodeCanvasObject={(node: GNode & { x: number; y: number }, ctx: CanvasRenderingContext2D, globalScale: number) => {
          const isDim = dimmed?.(node.id);
          const isHub = node.kind !== "skill";
          const r = isHub
            ? Math.max(10, Math.sqrt(node.val) * 3.2)
            : Math.max(4, Math.sqrt(node.val) * 3 + 2);
          ctx.save();
          ctx.globalAlpha = isDim ? 0.12 : 1;

          if (node.kind === "tool") {
            // square tool hubs
            const s = r * 1.6;
            ctx.fillStyle = node.color;
            ctx.beginPath();
            if (typeof ctx.roundRect === "function") ctx.roundRect(node.x - s / 2, node.y - s / 2, s, s, 4);
            else ctx.rect(node.x - s / 2, node.y - s / 2, s, s);
            ctx.fill();
            ctx.lineWidth = 2 / Math.max(globalScale, 0.5);
            ctx.strokeStyle = palette.bg;
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.arc(node.x, node.y, r, 0, 2 * Math.PI);
            ctx.fillStyle = node.color;
            ctx.fill();
            if (node.kind === "domain") {
              ctx.lineWidth = 2.5 / Math.max(globalScale, 0.5);
              ctx.strokeStyle = palette.fg;
              ctx.globalAlpha = isDim ? 0.12 : 0.85;
              ctx.stroke();
              ctx.globalAlpha = isDim ? 0.12 : 1;
            } else {
              ctx.lineWidth = 1.1 / Math.max(globalScale, 0.5);
              ctx.strokeStyle = palette.bg;
              ctx.stroke();
            }
          }

          const showLabel = !isDim && (isHub || globalScale > 0.85 || nodes.filter((n) => n.kind === "skill").length <= 40);
          if (showLabel) {
            const fontSize = Math.max(isHub ? 11 : 9, (isHub ? 12 : 10) / globalScale);
            ctx.font = `${isHub ? 700 : 500} ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
            ctx.textAlign = "center";
            ctx.textBaseline = "top";
            const label = truncate(ctx, node.name, (isHub ? 120 : 90) / Math.min(globalScale, 1.4));
            const padX = 5;
            const padY = 2;
            const tw = ctx.measureText(label).width;
            const ty = node.y + r + (node.kind === "tool" ? r * 0.3 : 4);
            ctx.fillStyle = theme === "dark" ? "rgba(15,23,42,0.9)" : "rgba(241,245,249,0.95)";
            const x = node.x - tw / 2 - padX;
            const w = tw + padX * 2;
            const h = fontSize + padY * 2;
            ctx.beginPath();
            if (typeof ctx.roundRect === "function") ctx.roundRect(x, ty - padY, w, h, 4);
            else ctx.rect(x, ty - padY, w, h);
            ctx.fill();
            ctx.fillStyle = palette.fg;
            ctx.fillText(label, node.x, ty);
          }

          ctx.restore();
        }}
        nodePointerAreaPaint={(node: GNode & { x: number; y: number }, color: string, ctx: CanvasRenderingContext2D) => {
          const r = node.kind !== "skill" ? 16 : Math.max(8, Math.sqrt(node.val) * 3 + 6);
          ctx.beginPath();
          ctx.arc(node.x, node.y, r, 0, 2 * Math.PI);
          ctx.fillStyle = color;
          ctx.fill();
        }}
      />
    </div>
  );
}
