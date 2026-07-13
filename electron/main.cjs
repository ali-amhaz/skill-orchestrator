const { app, BrowserWindow, dialog, ipcMain } = require("electron");
const { spawn } = require("child_process");
const fs = require("fs");
const http = require("http");
const path = require("path");

// Ensure the GUI process is never treated as Node (can leak from parent shells)
delete process.env.ELECTRON_RUN_AS_NODE;

// ponytail: fixed high port; collide rarely. Dynamic port if this becomes a problem.
const PORT = process.env.SKILL_ORCHESTRATOR_PORT || "47821";
const DEV_URL = process.env.SKILL_ORCHESTRATOR_URL || "http://localhost:3000";

let serverProc = null;
let mainWindow = null;

function log(...args) {
  console.error("[boot]", ...args);
  try {
    fs.appendFileSync(
      path.join(app.getPath("userData"), "desktop.log"),
      `[${new Date().toISOString()}] ${args.join(" ")}\n`
    );
  } catch { /* */ }
}

function waitForServer(url, tries = 80) {
  return new Promise((resolve, reject) => {
    const tick = (n) => {
      const req = http.get(url, (res) => {
        res.resume();
        resolve();
      });
      req.on("error", () => {
        if (n <= 0) reject(new Error(`Server not ready at ${url}`));
        else setTimeout(() => tick(n - 1), 250);
      });
    };
    tick(tries);
  });
}

function startPackagedServer() {
  const cwd = path.join(process.resourcesPath, "standalone");
  const serverJs = path.join(cwd, "server.js");
  log("starting server", serverJs);
  if (!fs.existsSync(serverJs)) throw new Error(`Missing server.js at ${serverJs}`);
  serverProc = spawn(process.execPath, [serverJs], {
    cwd,
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: "1",
      NODE_ENV: "production",
      PORT: String(PORT),
      HOSTNAME: "127.0.0.1",
    },
    stdio: "pipe",
  });
  serverProc.stdout?.on("data", (d) => log("[next:out]", d.toString().trim()));
  serverProc.stderr?.on("data", (d) => log("[next:err]", d.toString().trim()));
  serverProc.on("exit", (code, signal) => {
    log("[next] exited", String(code), String(signal));
    serverProc = null;
  });
}

function stopServer() {
  if (!serverProc) return;
  try { serverProc.kill("SIGTERM"); } catch { /* */ }
  serverProc = null;
}

function createWindow(url) {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 840,
    title: "Skill Orchestrator",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  mainWindow.loadURL(url);
  mainWindow.on("closed", () => { mainWindow = null; });
}

ipcMain.handle("pick-directory", async () => {
  const r = await dialog.showOpenDialog({ properties: ["openDirectory"] });
  return r.canceled ? null : r.filePaths[0] ?? null;
});

ipcMain.handle("pick-file", async () => {
  const r = await dialog.showOpenDialog({ properties: ["openFile"] });
  return r.canceled ? null : r.filePaths[0] ?? null;
});

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    try {
      let url = DEV_URL;
      if (app.isPackaged) {
        log("packaged — starting bundled Next server");
        startPackagedServer();
        url = `http://127.0.0.1:${PORT}`;
      } else {
        log("dev — expecting", url);
      }
      await waitForServer(url);
      log("ready", url);
      createWindow(url);
    } catch (e) {
      log("startup failed", String(e));
      dialog.showErrorBox("Skill Orchestrator", String(e));
      stopServer();
      app.quit();
    }
    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow(app.isPackaged ? `http://127.0.0.1:${PORT}` : DEV_URL);
      }
    });
  });

  app.on("before-quit", () => stopServer());
  app.on("window-all-closed", () => {
    stopServer();
    if (process.platform !== "darwin") app.quit();
  });
}
