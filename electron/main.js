import { app, BrowserWindow, ipcMain, dialog } from "electron";
import path from "node:path";
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function createWindow() {
  const window = new BrowserWindow({
    title: "Garden of Mars",
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,

    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, "preload.cjs"),
    },
  });

  window.loadURL("http://localhost:5173");
}

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});


// Open vault dialog
ipcMain.handle("open-vault", async () => {
  const result = await dialog.showOpenDialog({
    properties: ["openDirectory"],
    title: "Select Garden of Mars Vault",
  });

  if (result.canceled) {
    return null;
  }

  return result.filePaths[0];
});


// Read folder contents
ipcMain.handle("read-directory", async (_event, directoryPath) => {
  const entries = await fs.readdir(directoryPath, {
    withFileTypes: true,
  });

  const sorted = entries.sort((a, b) => {
    if (a.isDirectory() && !b.isDirectory()) return -1;
    if (!a.isDirectory() && b.isDirectory()) return 1;

    return a.name.localeCompare(b.name);
  });

  return sorted
    .filter((entry) => entry.name !== ".obsidian")
    .map((entry) => ({
      name: entry.name,
      path: path.join(directoryPath, entry.name),
      type: entry.isDirectory() ? "folder" : "file",
    }));
});


// Read a file
ipcMain.handle("read-file", async (_event, filePath) => {
  return await fs.readFile(filePath, "utf8");
});