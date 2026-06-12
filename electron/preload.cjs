const { contextBridge, ipcRenderer } = require("electron");


contextBridge.exposeInMainWorld("gardenOfMars", {
  openVault: () =>
    ipcRenderer.invoke("open-vault"),


  readDirectory: (path) =>
    ipcRenderer.invoke("read-directory", path),


  readFile: (path) =>
    ipcRenderer.invoke("read-file", path),
  readArtifact: (path) =>
  ipcRenderer.invoke(
    "read-artifact",
    path
  ),
scanVault: (path) =>
  ipcRenderer.invoke("scan-vault", path),

  saveSetting: (key, value) =>
    ipcRenderer.invoke("save-setting", key, value),


  getSetting: (key) =>
    ipcRenderer.invoke("get-setting", key),
});