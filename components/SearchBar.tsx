"use client";
import { Search } from "lucide-react";
import { useEffect, useState } from "react";

export function SearchBar({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [local, setLocal] = useState(value);
  useEffect(() => setLocal(value), [value]);
  useEffect(() => {
    const t = setTimeout(() => onChange(local), 200);
    return () => clearTimeout(t);
  }, [local, onChange]);

  return (
    <label className="flex flex-1 items-center gap-2 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-primary)] px-3 cursor-text focus-within:border-accent">
      <Search className="h-4 w-4 text-[color:var(--color-muted-fg)]" aria-hidden />
      <span className="sr-only">Search</span>
      <input
        type="text"
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        placeholder="Search skills…"
        className="min-h-10 w-full bg-transparent text-sm text-foreground outline-none placeholder:text-[color:var(--color-muted-fg)]"
      />
    </label>
  );
}
