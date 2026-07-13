const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("skillOrchestrator", {
  pickDirectory: () => ipcRenderer.invoke("pick-directory"),
  pickFile: () => ipcRenderer.invoke("pick-file"),
});
