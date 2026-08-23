import {

    createResource

} from "./createResource";


import type {

    ResourceValues

} from "./createResource";


import {

    spellPointTables

} from "./resourceTables";


import {

    getClassColor

} from "../utils/getClassColor";


type SpellTable =

    | "full"
    | "artificer"
    | "ranger"
    | "paladin"
    | "warlock";


export function createSpellResource(

    level: number,

    resources:
        ResourceValues,

    className: string,

    table:
        SpellTable

) {

    const normalizedClassName =
        className
            .toLowerCase();


    const isWarlock =
        normalizedClassName ===
            "warlock" ||
        table ===
            "warlock";


    const id =
        isWarlock

            ? "warlockSpellPoints"

            : "spellPoints";


    return createResource({

        id,

        label:
            isWarlock

                ? "Warlock Spell Points"

                : "Spell Points",

        level,

        table:
            spellPointTables[
                table
            ],

        resources,

        restore:
            isWarlock

                ? "short"

                : "long",

        source:
            className,

        color:
            getClassColor(
                className
            )

    });

}
