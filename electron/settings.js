import { app } from "electron";
import path from "node:path";
import fs from "node:fs/promises";

const settingsPath = () =>
    path.join(
        app.getPath("userData"),
        "settings.json"
    );

export async function loadSettings() {

    try {

        const data =
            await fs.readFile(
                settingsPath(),
                "utf8"
            );

        return JSON.parse(data);

    }

    catch {

        return {};

    }

}

export async function saveSetting(
    key,
    value
) {

    const settings =
        await loadSettings();

    settings[key] = value;

    await fs.writeFile(
        settingsPath(),
        JSON.stringify(
            settings,
            null,
            2
        )
    );

}