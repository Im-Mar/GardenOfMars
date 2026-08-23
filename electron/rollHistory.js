import {
    app,
    ipcMain
} from "electron";

import fs from "fs";
import path from "path";


const HISTORY_FILE =
    path.join(
        app.getPath("userData"),
        "roll-history.json"
    );


function ensureHistoryFile() {

    const directory =
        path.dirname(
            HISTORY_FILE
        );

    if (
        !fs.existsSync(directory)
    ) {

        fs.mkdirSync(
            directory,
            {
                recursive: true
            }
        );

    }


    if (
        !fs.existsSync(
            HISTORY_FILE
        )
    ) {

        fs.writeFileSync(
            HISTORY_FILE,
            "[]",
            "utf8"
        );

    }

}


function readHistory() {

    ensureHistoryFile();

    try {

        const content =
            fs.readFileSync(
                HISTORY_FILE,
                "utf8"
            );

        return JSON.parse(
            content
        );

    }

    catch {

        return [];

    }

}


function writeHistory(
    history
) {

    ensureHistoryFile();

    fs.writeFileSync(
        HISTORY_FILE,
        JSON.stringify(
            history,
            null,
            2
        ),
        "utf8"
    );

}


export function registerRollHistoryIPC() {

    ipcMain.handle(
        "roll-history:get",
        () => {

            return readHistory();

        }
    );


    ipcMain.handle(
        "roll-history:add",
        (
            _event,
            roll
        ) => {

            const history =
                readHistory();


            history.unshift(
                roll
            );


            writeHistory(
                history
            );


            return history;

        }
    );


    ipcMain.handle(
        "roll-history:clear",
        () => {

            writeHistory([]);

            return [];

        }
    );

}