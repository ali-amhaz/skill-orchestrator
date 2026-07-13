"use client";
import { useId, useRef, useState } from "react";
import { CircleHelp } from "lucide-react";

/** 21st reui/tooltip pattern: delay, border+shadow panel, hover+focus — no radix dep. */
export function HelpTip({ text, label = "Help" }: { text: string; label?: string }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(true), 200);
  };
  const hide = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(false), 80);
  };

  return (
    <span className="relative inline-flex" onMouseEnter={show} onMouseLeave={hide}>
      <button
        type="button"
        aria-label={label}
        aria-describedby={open ? id : undefined}
        onFocus={show}
        onBlur={hide}
        className="inline-flex h-11 w-11 items-center justify-center rounded-md text-[color:var(--color-muted-fg)] transition-colors duration-150 hover:text-accent focus-visible:text-accent cursor-pointer"
      >
        <CircleHelp className="h-4 w-4" aria-hidden />
      </button>
      {open && (
        <span
          id={id}
          role="tooltip"
          className="absolute left-1/2 top-full z-50 mt-1.5 w-56 -translate-x-1/2 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-primary)] px-3 py-1.5 text-xs leading-relaxed text-foreground shadow-md"
        >
          {text}
        </span>
      )}
    </span>
  );
}
