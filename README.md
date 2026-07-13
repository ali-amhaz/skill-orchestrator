# Skill Orchestrator

Local-first web app for managing **skills, rules, and MCP servers** across AI coding tools on your machine — Cursor, Claude, Windsurf, Copilot, Codex, Cline, Aider, Continue, Roo, Augment, OpenCode, and Antigravity.

Everything stays on your machine. App state lives in `~/.skill-orchestrator/`. No database, no telemetry, no cloud account.

Optional AI features (auto-tagging, duplicate detection, merge, advisor) use your own [NVIDIA NIM](https://build.nvidia.com/) API key. The key is stored locally and only sent from the server to NVIDIA — never to the browser.

<p align="center">
  <img src="docs/screenshots/dashboard.png" alt="Skill Orchestrator dashboard" width="900" />
</p>

## Two ways to run

| Option | Best for | Needs |
|--------|----------|--------|
| **Desktop app** (Mac / Windows / Linux) | Everyday use — double-click, no terminal | Download from [Releases](https://github.com/ali-amhaz/skill-orchestrator/releases) |
| **From source** (`npm`) | Development, contributing | [Node.js](https://nodejs.org/) 20+ |

### Desktop app

1. Open the latest [GitHub Release](https://github.com/ali-amhaz/skill-orchestrator/releases).
2. Download for your OS:
   - **macOS Apple Silicon (M1/M2/M3/M4)** — `*-arm64.dmg`
   - **macOS Intel** — `*-x64.dmg`
   - **Windows** — `.exe` installer
   - **Linux** — `.AppImage`
3. Install / open the app. It starts a local server inside the app — no separate Node install.

Apple Silicon vs Intel: pick the matching Mac build. They are separate downloads (native modules like `sharp` are architecture-specific), not one universal binary.

Unsigned builds: on macOS you may need **Right-click → Open** the first time (System Settings → Privacy & Security). On Windows, SmartScreen may ask you to confirm.

Build installers yourself:

```bash
npm install
npm run dist:mac    # on Apple Silicon → arm64; on Intel Mac → x64
npm run dist:win    # → release/*.exe  (run on Windows, or via CI)
npm run dist:linux  # → release/*.AppImage
```

Tag a version (`git tag v0.1.0 && git push --tags`) to let GitHub Actions attach Apple Silicon, Intel Mac, Windows, and Linux artifacts to the release.

### From source (Node)

```bash
git clone https://github.com/ali-amhaz/skill-orchestrator.git
cd skill-orchestrator
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npm run build   # production build
npm start       # serve the production build
```

Optional Electron shell while developing (native **Browse** dialogs):

```bash
npm run dev          # terminal 1
npm run electron:dev # terminal 2
```

## Screenshots

| Graph | Advisor |
|:-----:|:-------:|
| <img src="docs/screenshots/graph.png" alt="Graph view" width="420" /> | <img src="docs/screenshots/advisor.png" alt="Advisor" width="420" /> |
| **Install from GitHub** | **Duplicates** |
| <img src="docs/screenshots/install.png" alt="Install" width="420" /> | <img src="docs/screenshots/duplicates.png" alt="Duplicates" width="420" /> |

## Features

- **Unified dashboard** — browse skills and MCPs by tool or domain, with live skill-scan progress
- **Cross-platform paths** — macOS, Windows, and Linux home + app-support locations for skills and MCPs
- **Custom paths** — add extra skill directories or MCP config files in Settings
- **Machine scan** — whole-machine project discovery with progress bar and Stop
- **Native folder picker** — Browse buttons in the desktop / Electron shell
- **Install & sync** — copy or move skills between tools; install from a GitHub repo
- **Edit & manage** — view, edit, create, toggle, and bulk-manage skills
- **Duplicates** — find overlapping skills and merge them into one draft
- **Advisor** — describe a goal and get recommended skills from your catalog
- **Graph** — force-directed view of skills by domain, with overlap links

## Requirements

- **Desktop app:** macOS, Windows, or Linux (no Node required)
- **From source:** [Node.js](https://nodejs.org/) 20 or later

## NVIDIA API key (optional)

AI features need a free key from [build.nvidia.com](https://build.nvidia.com/) (`nvapi-…`).

1. Open **Settings** in the app and paste the key.
2. It is saved at `~/.skill-orchestrator/settings.json` with mode `600`.
3. Scanning, viewing, installing, copying, and the graph work without a key.

## Supported tools

Paths below use `~` for the user home (`%USERPROFILE%` on Windows). Desktop app configs use OS app-support dirs (`~/Library/Application Support` on macOS, `%APPDATA%` on Windows, `~/.config` on Linux).

| Tool | Skills / rules | MCP config |
|------|----------------|------------|
| Cursor | `~/.cursor/skills`, `~/.cursor/skills-cursor`, plugins | `~/.cursor/mcp.json` |
| Claude | `~/.claude/skills` | `~/.claude.json`, Claude Desktop config |
| Agents | `~/.agents/skills` | — |
| Windsurf | `~/.windsurf/rules` | `~/.codeium/windsurf/mcp_config.json` |
| Codex | `~/.codex/AGENTS.md` | — |
| Copilot | `~/.github/copilot-instructions.md` | — |
| Cline | `~/.cline/rules`, `~/.clinerules` | Cline settings JSON |
| Aider | `~/.aider.conf.yml` | — |
| Continue | `~/.continue/rules` | `~/.continue/config.json` |
| Roo | `~/.roo/rules` | — |
| Augment | `~/augment-guidelines.md` | — |
| OpenCode | `~/.config/opencode/skill` | `~/.config/opencode/opencode.json` |
| Antigravity | `~/.antigravity/skills` | — |

Project-scoped paths (`.cursor/skills`, `.claude/skills`, `.mcp.json`, …) are scanned for projects you add in **Settings**. Custom skill dirs and MCP files can be added there too.

## Data & privacy

| Path | Contents |
|------|----------|
| `~/.skill-orchestrator/settings.json` | API key, model, custom paths |
| `~/.skill-orchestrator/ai-cache.json` | Cached skill tags |
| `~/.skill-orchestrator/projects.json` | Saved project paths |
| `~/.skill-orchestrator/discovered-cache.json` | Discovery scan cache |

The app only reads/writes skill and MCP files on your machine and (when configured) calls NVIDIA’s API from the local Next.js server.

## Tech stack

- Next.js 16 (App Router), React 19, TypeScript 5
- Tailwind CSS 4
- Electron + electron-builder (desktop packages)
- lucide-react, react-markdown, react-force-graph-2d, gray-matter

## Development

```bash
npm run lint
npm run build
npm run check   # lightweight self-checks (no test framework)
npm run dist:mac  # local desktop package → release/
```

## License

[MIT](LICENSE)
