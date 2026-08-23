import { ipcMain } from "electron";

import fs from "node:fs/promises";
import path from "node:path";

export function registerFilesystemIPC() {

    ipcMain.handle(
        "read-file",
        async (_event, filePath) => {

            return await fs.readFile(
                filePath,
                "utf8"
            );

        }
    );

    ipcMain.handle(
        "save-file",
        async (_event, filePath, content) => {

            await fs.writeFile(
                filePath,
                content,
                "utf8"
            );

            return true;

        }
    );

    ipcMain.handle(
        "create-file",
        async (_event, filePath, content) => {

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
        async (_event, folderPath) => {

            await fs.mkdir(
                folderPath,
                {
                    recursive: true,
                }
            );

            return true;

        }
    );
    ipcMain.handle(
    "rename-item",
    async (_event, oldPath, newPath) => {

        await fs.rename(
            oldPath,
            newPath
        );

        return true;

    }
);
    ipcMain.handle(
        "delete-item",
        async (_event, itemPath) => {

            await fs.rm(
                itemPath,
                {
                    recursive: true,
                    force: true,
                }
            );

            return true;

        }
    );

    ipcMain.handle(
        "read-artifact",
        async (_event, filePath) => {

            try {

                const buffer =
                    await fs.readFile(filePath);

                const extension =
                    path.extname(filePath)
                        .slice(1)
                        .toLowerCase();

                const mimeMap = {
                    png: "image/png",
                    jpg: "image/jpeg",
                    jpeg: "image/jpeg",
                    gif: "image/gif",
                    webp: "image/webp",
                    pdf: "application/pdf",
                };

                const mime =
                    mimeMap[extension] ??
                    "application/octet-stream";

                return `data:${mime};base64,${buffer.toString("base64")}`;

            }

            catch (error) {

                console.error(
                    "Artifact read failed:",
                    error
                );

                return null;

            }

        }
    );

}