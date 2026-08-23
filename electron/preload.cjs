const { contextBridge, ipcRenderer } = require("electron");

console.log("🔥 GARDEN OF MARS PRELOAD LOADED");

contextBridge.exposeInMainWorld("gardenOfMars", {

    // ========================================================
    // Vault
    // ========================================================

    setVaultPath: (path) =>
        ipcRenderer.invoke(
            "set-vault-path",
            path
        ),

    openVault: () =>
        ipcRenderer.invoke(
            "open-vault"
        ),

    readDirectory: (path) =>
        ipcRenderer.invoke(
            "read-directory",
            path
        ),

    scanVault: (path) =>
        ipcRenderer.invoke(
            "scan-vault",
            path
        ),

    findVaultFile: (relativePath) =>
        ipcRenderer.invoke(
            "find-vault-file",
            relativePath
        ),

    readFile: (path) =>
        ipcRenderer.invoke(
            "read-file",
            path
        ),

    readArtifact: (path) =>
        ipcRenderer.invoke(
            "read-artifact",
            path
        ),

    saveFile: (
        path,
        content
    ) =>
        ipcRenderer.invoke(
            "save-file",
            path,
            content
        ),

    createFile: (
        path,
        content
    ) =>
        ipcRenderer.invoke(
            "create-file",
            path,
            content
        ),

    createFolder: (path) =>
        ipcRenderer.invoke(
            "create-folder",
            path
        ),

    renameItem: (
        oldPath,
        newPath
    ) =>
        ipcRenderer.invoke(
            "rename-item",
            oldPath,
            newPath
        ),

    deleteItem: (path) =>
        ipcRenderer.invoke(
            "delete-item",
            path
        ),

    getBacklinks: (name) =>
        ipcRenderer.invoke(
            "get-backlinks",
            name
        ),

    // ========================================================
    // Settings
    // ========================================================

    saveSetting: (
        key,
        value
    ) =>
        ipcRenderer.invoke(
            "save-setting",
            key,
            value
        ),

    getSetting: (key) =>
        ipcRenderer.invoke(
            "get-setting",
            key
        ),

    // ========================================================
    // Roll History
    // ========================================================

    getRollHistory: () =>
        ipcRenderer.invoke(
            "roll-history:get"
        ),

    addRollHistory: (roll) =>
        ipcRenderer.invoke(
            "roll-history:add",
            roll
        ),

    clearRollHistory: () =>
        ipcRenderer.invoke(
            "roll-history:clear"
        ),
});

console.log(
    "🌌 Exposing gardenOfMars API..."
);