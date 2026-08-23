import updater from "electron-updater";
import { dialog } from "electron";

const { autoUpdater } = updater;

autoUpdater.autoDownload = true;

export function initializeUpdater() {

    autoUpdater.on("checking-for-update", () => {

        console.log("🔍 Checking for updates...");

    });

    autoUpdater.on("update-available", (info) => {

        console.log("⬇️ Update available:", info.version);

    });

    autoUpdater.on("update-not-available", () => {

        console.log("✅ Garden of Mars is up to date.");

    });

    autoUpdater.on("download-progress", (progress) => {

        console.log(
            `Downloading ${progress.percent.toFixed(1)}%`
        );

    });

    autoUpdater.on("error", (err) => {

        console.error(err);

    });

    autoUpdater.on("update-downloaded", async () => {

        const result = await dialog.showMessageBox({

            type: "info",

            title: "Update Ready",

            message:
                "A new version of Garden of Mars has been downloaded.",

            detail:
                "Restart now to finish installing.",

            buttons: [

                "Restart",

                "Later"

            ],

            defaultId: 0

        });

        if (result.response === 0) {

            autoUpdater.quitAndInstall();

        }

    });

    autoUpdater.checkForUpdatesAndNotify();

}