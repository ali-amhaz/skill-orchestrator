"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { GitBranch, Copy as CopyIcon, FilePlus, Loader2 } from "lucide-react";
import { TargetPicker, type TargetSelection } from "@/components/TargetPicker";
import { Toast, useToast } from "@/components/Toast";
import { HelpTip } from "@/components/HelpTip";
import type { Skill } from "@/lib/types";

type Tab = "git" | "copy" | "manual";

function InstallInner() {
  const params = useSearchParams();
  const copyId = params.get("copy");
  const { message, show } = useToast();
  const [tab, setTab] = useState<Tab>(copyId ? "copy" : "git");

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <div className="flex items-center gap-2">
        <div className="flex overflow-hidden rounded-md border border-[color:var(--color-border)] w-fit">
        <TabBtn active={tab === "git"} onClick={() => setTab("git")} icon={GitBranch} label="From GitHub" />
        <TabBtn active={tab === "copy"} onClick={() => setTab("copy")} icon={CopyIcon} label="Copy existing" />
        <TabBtn active={tab === "manual"} onClick={() => setTab("manual")} icon={FilePlus} label="Manual" />
        </div>
        <HelpTip text="Install skills from a GitHub repo, copy an existing skill to another tool, or create a new SKILL.md from scratch." label="Install help" />
      </div>

      {tab === "git" && <GitTab onDone={show} />}
      {tab === "copy" && <CopyTab preselect={copyId} onDone={show} />}
      {tab === "manual" && <ManualTab onDone={show} />}

      <Toast message={message} />
    </div>
  );
}

function GitTab({ onDone }: { onDone: (m: string) => void }) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string>();
  const [dirs, setDirs] = useState<{ relPath: string; name: string; description: string }[]>();
  const [token, setToken] = useState<string>();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [target, setTarget] = useState<TargetSelection>({ targetId: "" });

  const fetchSkills = async () => {
    setErr(undefined);
    if (!/^https?:\/\/|^git@/.test(url)) { setErr("Enter a valid git URL (https:// or git@)"); return; }
    setBusy(true);
    try {
      const r = await fetch("/api/install", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ source: "git", repoUrl: url, targetId: "" }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "clone failed");
      setDirs(d.skillDirs);
      setToken(d.cloneToken);
      if (!d.skillDirs?.length) setErr("No SKILL.md skills found in that repo.");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "clone failed");
    } finally {
      setBusy(false);
    }
  };

  const install = async () => {
    setBusy(true);
    try {
      const r = await fetch("/api/install", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ source: "git", repoUrl: url, cloneToken: token, selectedSkillDirs: [...selected], targetId: target.targetId, projectPath: target.projectPath }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "install failed");
      onDone(`Installed ${d.installed?.length ?? 0} skill(s)`);
      setDirs(undefined); setSelected(new Set()); setToken(undefined); setUrl("");
    } catch (e) {
      onDone(e instanceof Error ? e.message : "install failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel>
      <Field label="GitHub repository URL" error={err}>
        <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://github.com/owner/repo" className="input" />
      </Field>
      <button onClick={fetchSkills} disabled={busy || !url} className="btn-primary w-fit">
        {busy && !dirs ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Fetch skills
      </button>

      {dirs && dirs.length > 0 && (
        <>
          <div className="flex flex-col gap-1 rounded-md border border-[color:var(--color-border)] p-2">
            {dirs.map((d) => (
              <label key={d.relPath} className="flex items-start gap-2 rounded p-1.5 hover:bg-[color:var(--color-muted)] cursor-pointer">
                <input type="checkbox" checked={selected.has(d.relPath)} onChange={(e) => setSelected((p) => { const n = new Set(p); if (e.target.checked) n.add(d.relPath); else n.delete(d.relPath); return n; })} className="mt-1 h-4 w-4 accent-[color:var(--color-accent)]" />
                <span className="min-w-0">
                  <span className="block font-mono text-sm text-foreground">{d.name}</span>
                  <span className="block truncate text-xs text-[color:var(--color-muted-fg)]">{d.description || d.relPath}</span>
                </span>
              </label>
            ))}
          </div>
          <TargetPicker value={target} onChange={setTarget} />
          <button onClick={install} disabled={busy || selected.size === 0 || !target.targetId} className="btn-primary w-fit">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Install {selected.size || ""} selected
          </button>
        </>
      )}
    </Panel>
  );
}

function CopyTab({ preselect, onDone }: { preselect: string | null; onDone: (m: string) => void }) {
  const [skills, setSkills] = useState<Skill[]>([]);
  const [sourceId, setSourceId] = useState(preselect ?? "");
  const [target, setTarget] = useState<TargetSelection>({ targetId: "" });
  const [busy, setBusy] = useState(false);

  useEffect(() => { fetch("/api/skills").then((r) => r.json()).then(setSkills).catch(() => {}); }, []);
  useEffect(() => { if (preselect) setSourceId(preselect); }, [preselect]);

  const copy = async () => {
    setBusy(true);
    try {
      const r = await fetch("/api/install", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ source: "copy", sourceSkillId: sourceId, targetId: target.targetId, projectPath: target.projectPath }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "copy failed");
      onDone(`Copied ${d.installed?.[0] ?? "skill"}`);
    } catch (e) {
      onDone(e instanceof Error ? e.message : "copy failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel>
      <Field label="Skill to copy">
        <select value={sourceId} onChange={(e) => setSourceId(e.target.value)} className="input cursor-pointer">
          <option value="">Select a skill…</option>
          {skills.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.tool})</option>)}
        </select>
      </Field>
      <TargetPicker value={target} onChange={setTarget} />
      <button onClick={copy} disabled={busy || !sourceId || !target.targetId} className="btn-primary w-fit">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Copy
      </button>
    </Panel>
  );
}

function ManualTab({ onDone }: { onDone: (m: string) => void }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [content, setContent] = useState("");
  const [target, setTarget] = useState<TargetSelection>({ targetId: "" });
  const [busy, setBusy] = useState(false);

  const create = async () => {
    setBusy(true);
    try {
      const raw = content || `---\nname: ${name}\ndescription: ${description}\n---\n\n# ${name}\n`;
      const r = await fetch("/api/install", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ source: "create", skillName: name, content: raw, targetId: target.targetId, projectPath: target.projectPath }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "create failed");
      onDone(`Created ${name}`);
      setName(""); setDescription(""); setContent("");
    } catch (e) {
      onDone(e instanceof Error ? e.message : "create failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel>
      <Field label="Skill name"><input value={name} onChange={(e) => setName(e.target.value)} placeholder="my-skill" className="input" /></Field>
      <Field label="Description"><input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What it does" className="input" /></Field>
      <Field label="Content (optional — SKILL.md, frontmatter auto-added if empty)">
        <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={8} placeholder="---&#10;name: my-skill&#10;description: …&#10;---&#10;&#10;# my-skill" className="input font-mono min-h-40" />
      </Field>
      <TargetPicker value={target} onChange={setTarget} />
      <button onClick={create} disabled={busy || !name || !target.targetId} className="btn-primary w-fit">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Create
      </button>
    </Panel>
  );
}

function Panel({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col gap-3 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-primary)] p-4">{children}</div>;
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-xs font-500 text-[color:var(--color-muted-fg)]">
      {label}
      {children}
      {error && <span className="text-[color:var(--color-destructive)]">{error}</span>}
    </label>
  );
}

function TabBtn({ active, onClick, icon: Icon, label }: { active: boolean; onClick: () => void; icon: React.ComponentType<{ className?: string }>; label: string }) {
  return (
    <button onClick={onClick} aria-pressed={active} className={`inline-flex min-h-10 items-center gap-1.5 px-3 text-sm transition-colors duration-150 cursor-pointer ${active ? "bg-accent text-[color:var(--color-primary)]" : "text-[color:var(--color-muted-fg)] hover:bg-[color:var(--color-muted)]"}`}>
      <Icon className="h-4 w-4" /> {label}
    </button>
  );
}

export default function InstallPage() {
  return (
    <Suspense fallback={<div className="text-sm text-[color:var(--color-muted-fg)]">Loading…</div>}>
      <InstallInner />
    </Suspense>
  );
}
