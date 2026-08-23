import { BrowserWindow, app } from "electron";

import { registerVaultIPC } from "./vault.js";
import { initializeUpdater } from "./updater.js";
import { createWindow } from "./window.js";
import { registerSettingsIPC } from "./settingsIPC.js";
import { registerFilesystemIPC } from "./filesystem.js";
import { registerRollHistoryIPC } from "./rollHistory.js";


// ===============================
// App Lifecycle
// ===============================

app.whenReady().then(() => {

    registerSettingsIPC();

    registerVaultIPC();

    registerFilesystemIPC();

    registerRollHistoryIPC();

    createWindow();

    if (app.isPackaged) {
        initializeUpdater();
    }

    app.on("activate", () => {

        if (
            BrowserWindow.getAllWindows().length === 0
        ) {

            createWindow();

        }

    });

});


app.on(
    "window-all-closed",
    () => {

        if (
            process.platform !== "darwin"
        ) {

            app.quit();

        }

    }
);