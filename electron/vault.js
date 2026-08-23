import { ipcMain, dialog } from "electron";

import fs from "node:fs/promises";
import path from "node:path";

let currentVaultPath = null;
const backlinkIndex = new Map();
function extractLinks(markdown) {

    return [...markdown.matchAll(/\[\[(.*?)\]\]/g)]
        .map(match => {

            let link = match[1].trim();

            if (link.includes("|")) {
                link = link.split("|")[0];
            }

            if (link.includes("#")) {
                link = link.split("#")[0];
            }

            return link.trim();

        })
        .filter(link => link.length > 0);

}
async function scanFolder(folderPath, results) {

    const entries =
        await fs.readdir(folderPath, {
            withFileTypes: true,
        });

    for (const entry of entries) {

        if (entry.name === ".obsidian") {
            continue;
        }

        const fullPath =
            path.join(folderPath, entry.name);

        const item = {

            name: entry.name,
            path: fullPath,

            type:
                entry.isDirectory()
                    ? "folder"
                    : "file",

            links: [],

        };

        if (
            entry.isFile() &&
            entry.name.endsWith(".md")
        ) {

            try {

                const markdown =
                    await fs.readFile(
                        fullPath,
                        "utf8"
                    );

                item.links =
    extractLinks(markdown);

for (const link of item.links) {

    const key =
        link.toLowerCase();

    if (!backlinkIndex.has(key)) {

        backlinkIndex.set(
            key,
            []
        );

    }

    backlinkIndex
        .get(key)
        .push(fullPath);

}

            }

            catch {

            }

        }

        results.push(item);

        if (entry.isDirectory()) {

            await scanFolder(
                fullPath,
                results
            );

        }

    }

}

export function registerVaultIPC() {

    ipcMain.handle(
        "open-vault",
        async () => {

            const result =
                await dialog.showOpenDialog({
                    properties: ["openDirectory"],
                    title: "Select Garden of Mars Vault",
                });

            if (result.canceled) {
                return null;
            }

            currentVaultPath =
                result.filePaths[0];

            return currentVaultPath;

        }
    );
ipcMain.handle(
    "set-vault-path",
    async (_event, vaultPath) => {

        currentVaultPath = vaultPath;

        console.log(
            "🌌 Vault Set:",
            currentVaultPath
        );

        return true;

    }
);
ipcMain.handle(
    "read-directory",
    async (_event, directoryPath) => {

        const entries =
            await fs.readdir(directoryPath, {
                withFileTypes: true,
            });

        const sorted =
            entries.sort((a, b) => {

                if (a.isDirectory() && !b.isDirectory()) {
                    return -1;
                }

                if (!a.isDirectory() && b.isDirectory()) {
                    return 1;
                }

                return a.name.localeCompare(b.name);

            });

        return sorted
            .filter(entry => entry.name !== ".obsidian")
            .map(entry => ({

                name: entry.name,

                path: path.join(
                    directoryPath,
                    entry.name
                ),

                type:
                    entry.isDirectory()
                        ? "folder"
                        : "file",

            }));

    }
);
ipcMain.handle(
    "find-vault-file",
    async (_event, relativePath) => {

        if (!currentVaultPath) {
            return null;
        }

        try {

            const fullPath = path.join(
                currentVaultPath,
                relativePath
            );

            return await fs.readFile(
                fullPath,
                "utf8"
            );

        } catch {

            return null;

        }

    }
);

ipcMain.handle(
    "scan-vault",
    async (_event, directoryPath) => {
        
        backlinkIndex.clear();

        const results = [];

        await scanFolder(
            directoryPath,
            results
        );

        console.log(
            "🌌 The Archivist mapped",
            results.length,
            "stars."
        );

        return results;

    }
);
ipcMain.handle(
    "get-backlinks",
    async (_event, pageName) => {

        return (
            backlinkIndex.get(
                pageName.toLowerCase()
            ) ?? []
        );

    }
);
}
