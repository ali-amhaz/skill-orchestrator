"use client";
import { useCallback, useEffect, useState } from "react";

export function useToast() {
  const [message, setMessage] = useState<string>();
  const show = useCallback((m: string) => setMessage(m), []);
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(undefined), 4000);
    return () => clearTimeout(t);
  }, [message]);
  return { message, show };
}

export function Toast({ message }: { message?: string }) {
  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-40">
      {message && (
        <div className="pointer-events-auto rounded-md border border-accent bg-[color:var(--color-primary)] px-4 py-2 text-sm text-foreground shadow-lg">
          {message}
        </div>
      )}
    </div>
  );
}
