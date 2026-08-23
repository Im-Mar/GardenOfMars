import { ipcMain } from "electron";

import {
    loadSettings,
    saveSetting
} from "./settings.js";

export function registerSettingsIPC() {

    ipcMain.handle(
        "save-setting",
        async (_event, key, value) => {

            await saveSetting(key, value);

            return true;

        }
    );

    ipcMain.handle(
        "get-setting",
        async (_event, key) => {

            const settings =
                await loadSettings();

            return settings[key];

        }
    );

}