"use client";
import * as Lucide from "lucide-react";
import type { LucideProps } from "lucide-react";

// ponytail: index the whole lucide set by name. Fine for a local tool; if bundle
// size ever matters, swap for an explicit name->component map of only used icons.
type IconComponent = React.ComponentType<LucideProps>;
const registry = Lucide as unknown as Record<string, IconComponent>;

export function Icon({ name, ...props }: { name: string } & LucideProps) {
  const Cmp = registry[name] ?? Lucide.Square;
  return <Cmp {...props} />;
}
