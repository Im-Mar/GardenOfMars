import { BrowserWindow, app } from "electron";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createWindow() {

    const preloadPath =
        path.join(
            __dirname,
            "preload.cjs"
        );

    console.log(
        "🧩 Preload path:",
        preloadPath
    );

    

    const mainWindow = new BrowserWindow({

        title: "Garden of Mars",

        width: 1400,
        height: 900,

        minWidth: 900,
        minHeight: 600,

        webPreferences: {

            contextIsolation: true,

            nodeIntegration: false,

            preload: preloadPath,

        },

    });

    if (app.isPackaged) {

        mainWindow.loadFile(
            path.join(
                app.getAppPath(),
                "dist",
                "index.html"
            )
        );

    }

    else {

        mainWindow.loadURL(
            "http://localhost:5173"
        );

    }

    return mainWindow;

}