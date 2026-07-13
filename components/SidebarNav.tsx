"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, Share2, Copy, Sparkles, Download, Settings } from "lucide-react";
import { HelpTip } from "./HelpTip";

const NAV = [
  { href: "/", label: "Dashboard", Icon: LayoutGrid, tip: "Browse, search, and manage all skills and MCPs found on your machine." },
  { href: "/graph", label: "Graph", Icon: Share2, tip: "See how skills cluster under tools and domains — hubs show distribution." },
  { href: "/duplicates", label: "Duplicates", Icon: Copy, tip: "Find overlapping skills with AI and merge them into one." },
  { href: "/advisor", label: "Advisor", Icon: Sparkles, tip: "Describe a task and get skill recommendations from your library." },
  { href: "/install", label: "Install", Icon: Download, tip: "Add skills from GitHub, copy existing ones, or create manually." },
  { href: "/settings", label: "Settings", Icon: Settings, tip: "API key, model, project paths, and documentation." },
];

export function SidebarNav() {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <nav
      aria-label="Main navigation"
      className="flex shrink-0 gap-1 border-b border-[color:var(--color-border)] bg-[color:var(--color-primary)] p-2 md:h-full md:w-56 md:flex-col md:border-b-0 md:border-r overflow-x-auto md:overflow-y-auto md:overflow-x-visible"
    >
      <div className="hidden items-center gap-2 px-3 py-4 md:flex">
        <Sparkles className="h-5 w-5 text-accent" aria-hidden />
        <span className="font-mono text-sm font-700 text-foreground">Skill Orchestrator</span>
      </div>
      {NAV.map(({ href, label, Icon, tip }) => {
        const active = isActive(href);
        return (
          <div key={href} className="flex items-center">
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-11 flex-1 items-center gap-3 rounded-md border-l-2 px-3 text-sm transition-colors duration-150 cursor-pointer ${
                active
                  ? "border-accent bg-[color:var(--color-muted)] text-foreground font-500"
                  : "border-transparent text-[color:var(--color-muted-fg)] hover:bg-[color:var(--color-muted)] hover:text-foreground"
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden />
              <span className="whitespace-nowrap">{label}</span>
            </Link>
            <HelpTip text={tip} label={`${label} help`} />
          </div>
        );
      })}
    </nav>
  );
}
