const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("gardenOfMars", {
  openVault: () =>
    ipcRenderer.invoke("open-vault"),

  readDirectory: (path) =>
    ipcRenderer.invoke("read-directory", path),

  readFile: (path) =>
    ipcRenderer.invoke("read-file", path),
});