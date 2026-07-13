const BASE = "https://integrate.api.nvidia.com/v1";

export function stripFences(text: string): string {
  let t = text.trim();
  // ```json ... ``` or ``` ... ```
  const fence = /^```[a-zA-Z]*\s*\n?([\s\S]*?)\n?```$/;
  const m = t.match(fence);
  if (m) t = m[1].trim();
  return t;
}

export async function listModels(key: string): Promise<string[]> {
  const r = await fetch(`${BASE}/models`, { headers: { Authorization: `Bearer ${key}` } });
  if (!r.ok) throw new Error(`NVIDIA /models ${r.status}`);
  const j = await r.json();
  return ((j.data ?? []) as { id: string }[]).map((m) => m.id).sort();
}

async function rawChat(opts: {
  key: string; model: string; system: string; user: string; maxTokens?: number;
}): Promise<string> {
  const r = await fetch(`${BASE}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${opts.key}` },
    body: JSON.stringify({
      model: opts.model,
      messages: [
        { role: "system", content: opts.system + "\nRespond with ONLY valid minified JSON, no prose, no code fences." },
        { role: "user", content: opts.user },
      ],
      temperature: 0.2,
      max_tokens: opts.maxTokens ?? 1024,
    }),
  });
  if (!r.ok) throw new Error(`NVIDIA chat ${r.status}: ${await r.text()}`);
  const j = await r.json();
  return (j.choices?.[0]?.message?.content ?? "") as string;
}

// Non-streaming JSON completion. Retries once on parse failure with a nudge.
export async function chatJSON<T>(opts: {
  key: string; model: string; system: string; user: string; maxTokens?: number;
}): Promise<T> {
  const text = await rawChat(opts);
  try {
    return JSON.parse(stripFences(text)) as T;
  } catch {
    const retry = await rawChat({ ...opts, user: opts.user + "\n\nReturn ONLY valid minified JSON. No prose." });
    return JSON.parse(stripFences(retry)) as T;
  }
}

// Streaming for the advisor: return the raw upstream Response so the route can pipe SSE.
export async function chatStream(opts: { key: string; model: string; messages: { role: string; content: string }[] }): Promise<Response> {
  return fetch(`${BASE}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${opts.key}` },
    body: JSON.stringify({
      model: opts.model,
      messages: opts.messages,
      temperature: 0.4,
      stream: true,
    }),
  });
}
