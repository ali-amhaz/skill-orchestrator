"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Send, Square, Sparkles, ExternalLink, Copy } from "lucide-react";
import type { Skill } from "@/lib/types";
import { HelpTip } from "@/components/HelpTip";

interface Msg { role: "user" | "assistant"; content: string }

const EXAMPLES = ["Market this landing page", "Review my PR", "Edit a product video", "Design a mobile app UI"];

export function AdvisorChat() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [hasKey, setHasKey] = useState<boolean | null>(null);
  const [skills, setSkills] = useState<Skill[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/settings").then((r) => r.json()).then((d) => setHasKey(d.hasKey)).catch(() => setHasKey(false));
    fetch("/api/skills").then((r) => r.json()).then(setSkills).catch(() => {});
  }, []);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const send = async (goal: string) => {
    if (!goal.trim() || streaming) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", content: goal }, { role: "assistant", content: "" }]);
    setStreaming(true);
    const ac = new AbortController();
    abortRef.current = ac;

    try {
      const r = await fetch("/api/ai/advise", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goal }),
        signal: ac.signal,
      });
      if (r.status === 409) { appendToLast("**No API key set.** Add one in Settings to use the advisor."); return; }
      if (!r.ok || !r.body) { appendToLast(`Error: request failed (${r.status}).`); return; }

      const reader = r.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          const t = line.trim();
          if (!t.startsWith("data:")) continue;
          const data = t.slice(5).trim();
          if (data === "[DONE]") continue;
          try {
            const j = JSON.parse(data);
            const delta = j.choices?.[0]?.delta?.content ?? "";
            if (delta) appendToLast(delta);
          } catch { /* partial json line, skip */ }
        }
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") appendToLast("\n\n_(stream error)_");
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  };

  const appendToLast = (chunk: string) =>
    setMessages((m) => {
      const copy = [...m];
      const last = copy[copy.length - 1];
      if (last?.role === "assistant") copy[copy.length - 1] = { ...last, content: last.content + chunk };
      return copy;
    });

  const stop = () => abortRef.current?.abort();

  // ponytail: match recommended skills by exact name substring against the catalog. Good enough.
  const mentioned = (text: string) => skills.filter((s) => s.name.length >= 3 && text.includes(s.name));

  if (hasKey === false) {
    return (
      <div className="rounded-lg border border-accent/40 bg-accent/10 p-6 text-center">
        <Sparkles className="mx-auto mb-2 h-8 w-8 text-accent" />
        <p className="text-sm text-foreground">Set your NVIDIA API key to use the advisor.</p>
        <Link href="/settings" className="mt-3 inline-block btn-primary">Open Settings</Link>
      </div>
    );
  }

  return (
    <div className="flex min-h-[70dvh] flex-col gap-4">
      {messages.length === 0 && (
        <div className="rounded-lg border border-[color:var(--color-border)] glass p-6">
          <h2 className="flex items-center gap-2 font-mono text-base font-600 text-foreground">
            <Sparkles className="h-5 w-5 text-accent" /> What do you want to do?
            <HelpTip text="Describe your goal in plain language. The advisor ranks your installed skills and explains which to use." label="Advisor help" />
          </h2>
          <p className="mt-1 text-sm text-[color:var(--color-muted-fg)]">Describe a task and I&apos;ll recommend which of your skills to use.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {EXAMPLES.map((e) => (
              <button key={e} onClick={() => send(e)} className="rounded-full border border-[color:var(--color-border)] px-3 py-1.5 text-sm text-[color:var(--color-muted-fg)] hover:border-accent hover:text-foreground active:scale-[0.98] cursor-pointer">{e}</button>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-1 flex-col gap-4">
        {messages.map((m, i) => (
          <div key={i} className={m.role === "user" ? "self-end max-w-[85%] rounded-lg bg-accent/20 px-4 py-2 text-sm text-foreground" : "max-w-full rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-primary)] p-4"}>
            {m.role === "assistant" ? (
              <div aria-live="polite" className="text-sm leading-relaxed [&_a]:text-accent [&_code]:font-mono [&_h1]:font-mono [&_h2]:mt-3 [&_h2]:font-mono [&_h2]:text-base [&_li]:my-0.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content || "…"}</ReactMarkdown>
                {!streaming && m.content && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {mentioned(m.content).map((s) => (
                      <span key={s.id} className="inline-flex items-center gap-1 rounded-md border border-[color:var(--color-border)] px-2 py-1 text-xs">
                        <span className="font-mono text-foreground">{s.name}</span>
                        <Link href={`/skills/${s.id}`} className="text-accent hover:underline inline-flex items-center gap-0.5"><ExternalLink className="h-3 w-3" />Open</Link>
                        <Link href={`/install?copy=${s.id}`} className="text-accent hover:underline inline-flex items-center gap-0.5"><Copy className="h-3 w-3" />Install</Link>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ) : m.content}
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); send(input); }}
        className="sticky bottom-0 flex items-end gap-2 border-t border-[color:var(--color-border)] bg-[color:var(--color-background)] pt-3"
      >
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
          rows={2}
          placeholder="Describe your goal… (Enter to send, Shift+Enter for newline)"
          className="input min-h-14 flex-1 resize-none py-2"
        />
        {streaming ? (
          <button type="button" onClick={stop} className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-[color:var(--color-border)] px-3 text-sm hover:bg-[color:var(--color-muted)] cursor-pointer"><Square className="h-4 w-4" /> Stop</button>
        ) : (
          <button type="submit" disabled={!input.trim()} className="btn-primary min-h-11"><Send className="h-4 w-4" /> Send</button>
        )}
      </form>
    </div>
  );
}
