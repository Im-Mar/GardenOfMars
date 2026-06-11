import { app, BrowserWindow, ipcMain, dialog } from "electron";
import path from "node:path";
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ===============================
// Settings System
// ===============================

const settingsPath = () =>
  path.join(app.getPath("userData"), "settings.json");

async function loadSettings() {
  try {
    const data = await fs.readFile(settingsPath(), "utf8");
    return JSON.parse(data);
  } catch {
    return {};
  }
}

async function saveSetting(key, value) {
  const settings = await loadSettings();

  settings[key] = value;

  await fs.writeFile(
    settingsPath(),
    JSON.stringify(settings, null, 2)
  );
}


// ===============================
// Window
// ===============================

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


// ===============================
// App Lifecycle
// ===============================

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


// ===============================
// Vault Functions
// ===============================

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


ipcMain.handle("read-file", async (_event, filePath) => {
  return await fs.readFile(filePath, "utf8");
});
ipcMain.handle("scan-vault", async (_event, directoryPath) => {

  const results = [];


  async function scan(folder) {

    const entries = await fs.readdir(folder, {
      withFileTypes: true,
    });


    for (const entry of entries) {

      // Ignore Obsidian internals
      if (entry.name === ".obsidian") {
        continue;
      }


      const fullPath = path.join(
        folder,
        entry.name
      );


      const item = {
        name: entry.name,
        path: fullPath,
        type: entry.isDirectory()
          ? "folder"
          : "file",

        links: [],
      };


      // If this is a markdown file,
      // read its ancient texts
      if (
        entry.isFile() &&
        entry.name.endsWith(".md")
      ) {

        try {

          const content =
            await fs.readFile(
              fullPath,
              "utf8"
            );


          const matches =
            [
              ...content.matchAll(
                /\[\[(.*?)\]\]/g
              ),
            ];


          item.links =
            matches.map(
              (match) => match[1]
            );

        } catch (error) {

          console.warn(
            "The Archivist could not read:",
            fullPath,
            error
          );

        }

      }


      results.push(item);


      // Continue exploring folders
      if (entry.isDirectory()) {

        await scan(fullPath);

      }

    }

  }


  await scan(directoryPath);


  console.log(
    "🌌 The Archivist mapped",
    results.length,
    "celestial objects"
  );


  return results;

});

// ===============================
// Settings IPC
// ===============================

ipcMain.handle("save-setting", async (_event, key, value) => {
  await saveSetting(key, value);
});


ipcMain.handle("get-setting", async (_event, key) => {
  const settings = await loadSettings();

  return settings[key];
});