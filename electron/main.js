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
let currentVaultPath = null;
ipcMain.handle("open-vault", async () => {
  const result = await dialog.showOpenDialog({
    properties: ["openDirectory"],
    title: "Select Garden of Mars Vault",
  });

  if (result.canceled) {
    return null;
  }

  currentVaultPath =
  result.filePaths[0];

return currentVaultPath;
});
ipcMain.handle(
  "set-vault-path",
  async (
    _event,
    vaultPath
  ) => {

    currentVaultPath =
      vaultPath;

    console.log(
      "🌌 Vault Set:",
      currentVaultPath
    );

    return true;

  }
);
ipcMain.handle(
  "find-vault-file",
  async (
    _event,
    relativePath
  ) => {
console.log(
  "🔥 FIND VAULT FILE CALLED"
);

console.log(
  "Vault:",
  currentVaultPath
);

console.log(
  "Relative:",
  relativePath
);
    if (
      !currentVaultPath
    ) {

      return null;

    }

    try {
const fullPath =
  path.join(
    currentVaultPath,
    relativePath
  );

console.log(
  "Full Path:",
  fullPath
);
    

console.log(
  "🧪 Vault Root:",
  currentVaultPath
);

console.log(
  "🧪 Relative:",
  relativePath
);

console.log(
  "🧪 Full Path:",
  fullPath
);

      return await fs.readFile(
        fullPath,
        "utf8"
      );

    }

    catch {

      return null;

    }

  }
);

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


// ===============================
// Read File
// ===============================

ipcMain.handle(
  "read-file",
  async (_event, filePath) => {

    return await fs.readFile(
      filePath,
      "utf8"
    );

  }
);


// ===============================
// Save File
// ===============================

ipcMain.handle(
  "save-file",
  async (
    _event,
    filePath,
    content
  ) => {

    await fs.writeFile(
      filePath,
      content,
      "utf8"
    );

    return true;

  }
);ipcMain.handle(
  "create-file",
  async (
    _event,
    filePath,
    content
  ) => {

    await fs.writeFile(
      filePath,
      content,
      "utf8"
    );

    return true;

  }
);

ipcMain.handle(
  "create-folder",
  async (
    _event,
    folderPath
  ) => {

    await fs.mkdir(
      folderPath,
      {
        recursive: true
      }
    );

    return true;

  }
);
ipcMain.handle(
  "delete-item",
  async (
    _event,
    itemPath
  ) => {

    await fs.rm(
      itemPath,
      {
        recursive: true,
        force: true
      }
    );

    return true;

  }
);
// ===============================
// Reveal Artifact
// ===============================

ipcMain.handle(
  "read-artifact",
  async (_event, filePath) => {

    try {

      const buffer =
        await fs.readFile(filePath);


      const extension =
        path
          .extname(filePath)
          .replace(".", "")
          .toLowerCase();


      let mime =
        "application/octet-stream";


      // Images
      if (
        extension === "png"
      ) {
        mime = "image/png";
      }

      else if (
        extension === "jpg" ||
        extension === "jpeg"
      ) {
        mime = "image/jpeg";
      }

      else if (
        extension === "gif"
      ) {
        mime = "image/gif";
      }

      else if (
        extension === "webp"
      ) {
        mime = "image/webp";
      }


      // PDFs
      else if (
        extension === "pdf"
      ) {
        mime = "application/pdf";
      }


      return (
        `data:${mime};base64,` +
        buffer.toString("base64")
      );


    } catch (error) {

      console.error(
        "🔥 The Archivist dropped an artifact:",
        error
      );

      return null;

    }

  }
);
ipcMain.handle("scan-vault", async (_event, directoryPath) => {

  const results = [];


  // ===============================
  // Extract Weave Threads
  // ===============================

  function extractLinks(text) {

  const matches =
    [...text.matchAll(/\[\[(.*?)\]\]/g)];


  if (matches.length === 0) {
    return [];
  }


  return matches
    .map((match) => {

      let link = match[1].trim();


      // ===============================
      // Obsidian Alias
      //
      // [[Weapons|weapon]]
      // becomes "Weapons"
      // ===============================

      if (link.includes("|")) {

        link =
          link.split("|")[0];

      }


      // ===============================
      // Obsidian Heading
      //
      // [[Wizard#Spellcasting]]
      // becomes "Wizard"
      // ===============================

      if (link.includes("#")) {

        link =
          link.split("#")[0];

      }


      return link.trim();

    })


    // Remove empty links
    .filter(link => link.length > 0);

}

  // ===============================
  // Walk the Universe
  // ===============================

  async function scan(folder) {

    const entries =
      await fs.readdir(folder, {
        withFileTypes: true,
      });


    for (const entry of entries) {


      // Ignore Obsidian internals
      if (entry.name === ".obsidian") {
        continue;
      }


      const fullPath =
        path.join(folder, entry.name);


      const item = {

        name: entry.name,

        path: fullPath,

        type: entry.isDirectory()
          ? "folder"
          : "file",

        links: [],

      };


      // ===============================
      // Read Markdown Threads
      // ===============================

      if (
        entry.isFile() &&
        entry.name.endsWith(".md")
      ) {

        try {

          const text =
            await fs.readFile(
              fullPath,
              "utf8"
            );


          item.links =
            extractLinks(text);


        } catch (error) {


          console.warn(
            "The Archivist failed to read:",
            fullPath,
            error
          );


        }

      }


      results.push(item);


      // Continue through folders
      if (entry.isDirectory()) {

        await scan(fullPath);

      }

    }

  }


  await scan(directoryPath);


  console.log(
    "🌌 The Archivist mapped",
    results.length,
    "stars and their threads."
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