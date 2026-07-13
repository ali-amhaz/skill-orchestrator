"use client";
import { usePathname } from "next/navigation";
import { RefreshCw, Sun, Moon } from "lucide-react";
import { SidebarNav } from "./SidebarNav";
import { useTheme } from "./ThemeProvider";

const TITLES: Record<string, string> = {
  "/": "Dashboard",
  "/graph": "Graph",
  "/duplicates": "Duplicates",
  "/advisor": "Advisor",
  "/install": "Install",
  "/settings": "Settings",
};

function titleFor(pathname: string) {
  if (pathname.startsWith("/skills/")) return "Skill";
  return TITLES[pathname] ?? "Skill Orchestrator";
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { theme, ready, toggle } = useTheme();
  const isDark = !ready || theme === "dark";

  return (
    <div className="flex h-dvh flex-col overflow-hidden md:flex-row">
      <SidebarNav />
      <main className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="z-20 flex shrink-0 items-center justify-between border-b border-[color:var(--color-border)] bg-[color:var(--color-background)] px-4 py-3">
          <h1 className="font-mono text-lg font-600 text-foreground">{titleFor(pathname)}</h1>
          <div className="flex items-center gap-1">
            <button
              onClick={toggle}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              className="flex h-11 w-11 items-center justify-center rounded-md text-[color:var(--color-muted-fg)] transition-colors duration-150 hover:bg-[color:var(--color-muted)] hover:text-accent cursor-pointer"
            >
              {isDark ? <Sun className="h-4 w-4" aria-hidden /> : <Moon className="h-4 w-4" aria-hidden />}
            </button>
            <button
              onClick={() => window.dispatchEvent(new CustomEvent("csa:refresh"))}
              aria-label="Refresh data"
              title="Refresh"
              className="flex h-11 w-11 items-center justify-center rounded-md text-[color:var(--color-muted-fg)] transition-colors duration-150 hover:bg-[color:var(--color-muted)] hover:text-foreground active:scale-[0.98] cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">{children}</div>
      </main>
    </div>
  );
}
