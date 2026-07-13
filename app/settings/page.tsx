"use client";
import { useCallback, useEffect, useState } from "react";
import { Eye, EyeOff, Plug, FolderPlus, Trash2, RadarIcon, Loader2, Check, X, BookOpen, FolderTree, Square } from "lucide-react";
import { Toast, useToast } from "@/components/Toast";
import { HelpTip } from "@/components/HelpTip";
import { ProgressBar } from "@/components/ProgressBar";
import { PathBrowseButton } from "@/components/PathBrowseButton";
import { hasNativePicker } from "@/lib/pick-path";

interface SavedProject { path: string; name: string }

interface ScanStatus {
  running: boolean;
  found: number;
  currentDir: string;
  elapsedMs: number;
  rootsTotal: number;
  rootsDone: number;
  stopped: boolean;
  progress: number;
}

export default function SettingsPage() {
  const { message, show } = useToast();

  const [hasKey, setHasKey] = useState(false);
  const [editingKey, setEditingKey] = useState(false);
  const [keyInput, setKeyInput] = useState("");
  const [showKey, setShowKey] = useState(false);

  const [model, setModel] = useState("meta/llama-3.3-70b-instruct");
  const [models, setModels] = useState<string[]>([]);
  const [loadingModels, setLoadingModels] = useState(false);
  const [modelFilter, setModelFilter] = useState("");

  const [test, setTest] = useState<"idle" | "testing" | "ok" | "fail">("idle");

  const [projects, setProjects] = useState<SavedProject[]>([]);
  const [discovered, setDiscovered] = useState<string[]>([]);
  const [newPath, setNewPath] = useState("");
  const [scanning, setScanning] = useState(false);
  const [scanStatus, setScanStatus] = useState<ScanStatus | null>(null);

  const [customSkillDirs, setCustomSkillDirs] = useState<string[]>([]);
  const [customMcpFiles, setCustomMcpFiles] = useState<string[]>([]);
  const [newSkillDir, setNewSkillDir] = useState("");
  const [newMcpFile, setNewMcpFile] = useState("");
  const [nativePicker, setNativePicker] = useState(false);

  const loadSettings = useCallback(async () => {
    const r = await fetch("/api/settings");
    const d = await r.json();
    setHasKey(d.hasKey);
    setModel(d.model);
    setEditingKey(!d.hasKey);
    setCustomSkillDirs(d.customSkillDirs ?? []);
    setCustomMcpFiles(d.customMcpFiles ?? []);
  }, []);

  const loadProjects = useCallback(async () => {
    const r = await fetch("/api/projects");
    const d = await r.json();
    setProjects(d.saved ?? []);
    setDiscovered(d.discovered?.discovered ?? d.discovered ?? []);
    if (d.status?.running) {
      setScanning(true);
      setScanStatus(d.status);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
    void loadProjects();
    setNativePicker(hasNativePicker());
  }, [loadSettings, loadProjects]);

  const saveKey = async () => {
    await fetch("/api/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ apiKey: keyInput }) });
    setKeyInput(""); setEditingKey(false);
    show("API key saved locally");
    void loadSettings();
  };

  const loadModels = async () => {
    setLoadingModels(true);
    try {
      const r = await fetch("/api/ai/models");
      if (r.status === 409) { show("Set an API key first"); return; }
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setModels(d);
    } catch (e) {
      show(e instanceof Error ? e.message : "Failed to load models");
    } finally {
      setLoadingModels(false);
    }
  };

  const saveModel = async (m: string) => {
    setModel(m);
    await fetch("/api/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model: m }) });
    show(`Model set to ${m}`);
  };

  const runTest = async () => {
    setTest("testing");
    try {
      const r = await fetch("/api/ai/models");
      setTest(r.ok ? "ok" : "fail");
    } catch {
      setTest("fail");
    }
  };

  const addProject = async (path = newPath) => {
    if (!path) return;
    await fetch("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ path }) });
    setNewPath("");
    show("Project added");
    void loadProjects();
  };

  const removeProject = async (path: string) => {
    await fetch("/api/projects", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ path }) });
    void loadProjects();
  };

  const saveCustomPaths = async (dirs: string[], files: string[]) => {
    await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customSkillDirs: dirs, customMcpFiles: files }),
    });
    setCustomSkillDirs(dirs);
    setCustomMcpFiles(files);
  };

  const addSkillDir = async (p = newSkillDir) => {
    if (!p) return;
    const next = [...new Set([...customSkillDirs, p])];
    await saveCustomPaths(next, customMcpFiles);
    setNewSkillDir("");
    show("Custom skill path added");
  };

  const addMcpFile = async (p = newMcpFile) => {
    if (!p) return;
    const next = [...new Set([...customMcpFiles, p])];
    await saveCustomPaths(customSkillDirs, next);
    setNewMcpFile("");
    show("Custom MCP path added");
  };

  const scan = async () => {
    setScanning(true);
    setScanStatus({ running: true, found: 0, currentDir: "", elapsedMs: 0, rootsTotal: 0, rootsDone: 0, stopped: false, progress: 0 });
    await fetch("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ scan: true }) });
    show("Machine scan started…");
    const poll = setInterval(async () => {
      const r = await fetch("/api/projects?status=1");
      const s = await r.json();
      setScanStatus(s);
      if (!s.running) {
        clearInterval(poll);
        setScanning(false);
        show(s.stopped ? `Scan stopped — ${s.found} projects found` : `Scan done — ${s.found} projects found`);
        void loadProjects();
      }
    }, 500);
  };

  const stopScan = async () => {
    await fetch("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ stop: true }) });
  };

  const shown = models.filter((m) => m.toLowerCase().includes(modelFilter.toLowerCase()));
  const savedPaths = new Set(projects.map((p) => p.path));
  const discoveredOnly = discovered.filter((p) => !savedPaths.has(p));

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <Section title="Documentation" icon={BookOpen} tip="What this app does and how to get started.">
        <p className="text-sm text-[color:var(--color-muted-fg)]">
          <strong className="text-foreground">Skill Orchestrator</strong> scans your machine for AI agent skills, rules, and MCP servers across Cursor, Claude, Windsurf, and other tools. Use the dashboard to browse and toggle them, the graph to visualize relationships, duplicates to merge overlaps, and the advisor to pick the right skill for a task.
        </p>
        <ul className="list-disc space-y-1 pl-5 text-sm text-[color:var(--color-muted-fg)]">
          <li>All data stays local — skills are read from disk, settings live in <code className="font-mono text-xs">~/.skill-orchestrator/</code>.</li>
          <li>AI features (categorize, duplicates, advisor) use NVIDIA NIM via your API key.</li>
          <li>Add project folders below to scan repo-scoped skills, or run a full machine scan.</li>
          {!nativePicker && (
            <li>For a native folder picker, run <code className="font-mono text-xs">npm run electron:dev</code>.</li>
          )}
        </ul>
      </Section>

      <Section title="NVIDIA API key" icon={Plug} tip="Required for AI categorize, duplicate detection, and the advisor. Stored locally only.">
        <ol className="list-decimal space-y-2 pl-5 text-sm text-[color:var(--color-muted-fg)]">
          <li>
            Open{" "}
            <a href="https://build.nvidia.com/" target="_blank" rel="noreferrer" className="text-accent hover:underline">build.nvidia.com</a>{" "}
            and sign in (or create a free NVIDIA Developer account).
          </li>
          <li>
            Go to{" "}
            <a href="https://build.nvidia.com/settings/api-keys" target="_blank" rel="noreferrer" className="text-accent hover:underline">Settings → API keys</a>{" "}
            and click <em>Generate API key</em>.
          </li>
          <li>Copy the key (starts with <code className="font-mono text-xs">nvapi-</code>) and paste it below.</li>
          <li>
            Pick a model in the Model section — see{" "}
            <a href="https://docs.api.nvidia.com/nim/reference/llm-apis" target="_blank" rel="noreferrer" className="text-accent hover:underline">NVIDIA NIM LLM APIs</a>{" "}
            for available models.
          </li>
          <li>Click <em>Test connection</em> to verify everything works.</li>
        </ol>
        <p className="text-xs text-[color:var(--color-muted-fg)]">
          Stored locally in <code className="font-mono">~/.skill-orchestrator/settings.json</code> (mode 600), never uploaded.
        </p>
        {!editingKey && hasKey ? (
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm text-foreground">Key set ••••••••</span>
            <button onClick={() => setEditingKey(true)} className="rounded-md border border-[color:var(--color-border)] px-3 py-1.5 text-sm hover:bg-[color:var(--color-muted)] cursor-pointer">Replace</button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <label className="flex items-center gap-2 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-primary)] px-2 focus-within:border-accent">
              <span className="sr-only">API key</span>
              <input type={showKey ? "text" : "password"} value={keyInput} onChange={(e) => setKeyInput(e.target.value)} placeholder="nvapi-…" className="min-h-10 w-full bg-transparent font-mono text-sm text-foreground outline-none" />
              <button onClick={() => setShowKey(!showKey)} aria-label={showKey ? "Hide key" : "Show key"} className="text-[color:var(--color-muted-fg)] hover:text-foreground cursor-pointer">
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </label>
            <button onClick={saveKey} disabled={!keyInput} className="btn-primary w-fit">Save key</button>
          </div>
        )}
      </Section>

      <Section title="Model" icon={RadarIcon} tip="Which NVIDIA NIM model powers AI features. Llama 3.3 70B is a good default.">
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={loadModels} disabled={loadingModels} className="rounded-md border border-[color:var(--color-border)] px-3 py-1.5 text-sm hover:bg-[color:var(--color-muted)] disabled:opacity-50 cursor-pointer">
            {loadingModels ? <Loader2 className="inline h-4 w-4 animate-spin" /> : "Load models"}
          </button>
          <button onClick={runTest} className="inline-flex items-center gap-1.5 rounded-md border border-[color:var(--color-border)] px-3 py-1.5 text-sm hover:bg-[color:var(--color-muted)] cursor-pointer">
            Test connection
            <span aria-live="polite">
              {test === "testing" && <Loader2 className="h-4 w-4 animate-spin" />}
              {test === "ok" && <Check className="h-4 w-4 text-accent" />}
              {test === "fail" && <X className="h-4 w-4 text-[color:var(--color-destructive)]" />}
            </span>
          </button>
        </div>
        <div className="text-sm text-[color:var(--color-muted-fg)]">Current: <span className="font-mono text-foreground">{model}</span></div>
        {models.length > 0 && (
          <>
            <input value={modelFilter} onChange={(e) => setModelFilter(e.target.value)} placeholder="Filter models…" className="input" />
            <select value={model} onChange={(e) => saveModel(e.target.value)} size={8} className="w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-primary)] p-1 text-sm text-foreground cursor-pointer">
              {shown.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </>
        )}
      </Section>

      <Section title="Projects" icon={FolderPlus} tip="Add folders to scan for project-scoped skills. Machine scan finds repos automatically.">
        <p className="text-xs text-[color:var(--color-muted-fg)]">Add project folders to scan for project-scoped skills & MCPs, or scan the whole machine.</p>
        <div className="flex gap-2">
          <input value={newPath} onChange={(e) => setNewPath(e.target.value)} placeholder="/absolute/path/to/project" className="input" />
          <PathBrowseButton mode="directory" onPick={(p) => setNewPath(p)} />
          <button onClick={() => addProject()} disabled={!newPath} className="btn-primary shrink-0">Add</button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={scan} disabled={scanning} className="inline-flex w-fit items-center gap-1.5 rounded-md border border-[color:var(--color-border)] px-3 py-1.5 text-sm hover:bg-[color:var(--color-muted)] disabled:opacity-50 cursor-pointer">
            {scanning ? <Loader2 className="h-4 w-4 animate-spin" /> : <RadarIcon className="h-4 w-4" />} {scanning ? "Scanning…" : "Scan machine"}
          </button>
          {scanning && (
            <button onClick={stopScan} className="inline-flex items-center gap-1.5 rounded-md border border-[color:var(--color-destructive)] px-3 py-1.5 text-sm text-[color:var(--color-destructive)] hover:bg-[color:var(--color-destructive)]/10 cursor-pointer">
              <Square className="h-3.5 w-3.5" /> Stop
            </button>
          )}
        </div>
        {scanning && scanStatus && (
          <ProgressBar
            progress={scanStatus.progress}
            label={`${scanStatus.found} projects · root ${scanStatus.rootsDone}/${scanStatus.rootsTotal}`}
            detail={scanStatus.currentDir || "Starting…"}
          />
        )}
        <ul className="flex flex-col gap-1">
          {projects.map((p) => (
            <li key={p.path} className="flex items-center justify-between rounded-md border border-[color:var(--color-border)] px-3 py-2 text-sm">
              <span className="min-w-0"><span className="font-500 text-foreground">{p.name}</span> <span className="truncate text-xs text-[color:var(--color-muted-fg)]">{p.path}</span></span>
              <button onClick={() => removeProject(p.path)} aria-label={`Remove ${p.name}`} className="text-[color:var(--color-destructive)] hover:opacity-80 cursor-pointer"><Trash2 className="h-4 w-4" /></button>
            </li>
          ))}
          {projects.length === 0 && <li className="text-xs text-[color:var(--color-muted-fg)]">No projects added yet.</li>}
        </ul>
        {discoveredOnly.length > 0 && (
          <div className="flex flex-col gap-2 border-t border-[color:var(--color-border)] pt-3">
            <h3 className="text-xs font-600 uppercase tracking-wide text-[color:var(--color-muted-fg)]">Discovered ({discoveredOnly.length})</h3>
            <ul className="flex max-h-48 flex-col gap-1 overflow-y-auto">
              {discoveredOnly.map((p) => (
                <li key={p} className="flex items-center justify-between gap-2 rounded-md border border-[color:var(--color-border)] px-3 py-1.5 text-sm">
                  <span className="truncate font-mono text-xs text-[color:var(--color-muted-fg)]">{p}</span>
                  <button onClick={() => addProject(p)} className="shrink-0 text-xs text-accent hover:underline cursor-pointer">Add</button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Section>

      <Section title="Custom paths" icon={FolderTree} tip="Extra skill directories and MCP config files beyond the built-in tool locations.">
        <p className="text-xs text-[color:var(--color-muted-fg)]">Use when a tool stores skills/MCPs somewhere nonstandard.</p>
        <div className="flex flex-col gap-2">
          <span className="text-xs font-600 text-foreground">Skill directories</span>
          <div className="flex gap-2">
            <input value={newSkillDir} onChange={(e) => setNewSkillDir(e.target.value)} placeholder="/absolute/path/to/skills" className="input" />
            <PathBrowseButton mode="directory" onPick={(p) => setNewSkillDir(p)} />
            <button onClick={() => addSkillDir()} disabled={!newSkillDir} className="btn-primary shrink-0">Add</button>
          </div>
          <ul className="flex flex-col gap-1">
            {customSkillDirs.map((p) => (
              <li key={p} className="flex items-center justify-between rounded-md border border-[color:var(--color-border)] px-3 py-2 text-sm">
                <span className="truncate font-mono text-xs">{p}</span>
                <button
                  onClick={() => saveCustomPaths(customSkillDirs.filter((x) => x !== p), customMcpFiles)}
                  aria-label={`Remove ${p}`}
                  className="text-[color:var(--color-destructive)] hover:opacity-80 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-xs font-600 text-foreground">MCP config files</span>
          <div className="flex gap-2">
            <input value={newMcpFile} onChange={(e) => setNewMcpFile(e.target.value)} placeholder="/absolute/path/to/mcp.json" className="input" />
            <PathBrowseButton mode="file" onPick={(p) => setNewMcpFile(p)} />
            <button onClick={() => addMcpFile()} disabled={!newMcpFile} className="btn-primary shrink-0">Add</button>
          </div>
          <ul className="flex flex-col gap-1">
            {customMcpFiles.map((p) => (
              <li key={p} className="flex items-center justify-between rounded-md border border-[color:var(--color-border)] px-3 py-2 text-sm">
                <span className="truncate font-mono text-xs">{p}</span>
                <button
                  onClick={() => saveCustomPaths(customSkillDirs, customMcpFiles.filter((x) => x !== p))}
                  aria-label={`Remove ${p}`}
                  className="text-[color:var(--color-destructive)] hover:opacity-80 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Toast message={message} />
    </div>
  );
}

function Section({ title, icon: Icon, tip, children }: { title: string; icon: React.ComponentType<{ className?: string }>; tip?: string; children: React.ReactNode }) {
  return (
    <section className="glass flex flex-col gap-3 rounded-lg border border-[color:var(--color-border)] p-4">
      <h2 className="flex items-center gap-2 font-mono text-sm font-600 text-foreground">
        <Icon className="h-4 w-4 text-accent" /> {title}
        {tip && <HelpTip text={tip} label={`${title} help`} />}
      </h2>
      {children}
    </section>
  );
}
