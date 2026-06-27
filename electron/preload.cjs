const { contextBridge, ipcRenderer } = require("electron");


contextBridge.exposeInMainWorld("gardenOfMars", {
  setVaultPath: (path) =>
    ipcRenderer.invoke(
        "set-vault-path",
        path
    ),
  openVault: () =>
    ipcRenderer.invoke("open-vault"),


  readDirectory: (path) =>
    ipcRenderer.invoke("read-directory", path),

createFile: (
  path,
  content
) =>
  ipcRenderer.invoke(
    "create-file",
    path,
    content
  ),

createFolder: (
  path
) =>
  ipcRenderer.invoke(
    "create-folder",
    path
  ),

deleteItem: (
  path
) =>
  ipcRenderer.invoke(
    "delete-item",
    path
  ),
  readFile: (path) =>
    ipcRenderer.invoke("read-file", path),
  saveFile: (
  path,
  content
) =>
  ipcRenderer.invoke(
    "save-file",
    path,
    content
  ),
  readArtifact: (path) =>
  ipcRenderer.invoke(
    "read-artifact",
    path
  ),
scanVault: (path) =>
  ipcRenderer.invoke("scan-vault", path),


findVaultFile: (
  relativePath
) =>
  ipcRenderer.invoke(
    "find-vault-file",
    relativePath
  ),
  saveSetting: (key, value) =>
    ipcRenderer.invoke("save-setting", key, value),


  getSetting: (key) =>
    ipcRenderer.invoke("get-setting", key),
});
