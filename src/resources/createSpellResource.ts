import {

    createResource

} from "./createResource";

import {

    spellPointTables

} from "./resourceTables";

import { getClassColor } from "../utils/getClassColor";

type SpellTable =

    | "full"
    | "artificer"
    | "ranger"
    | "paladin"
    | "warlock";

export function createSpellResource(

    level: number,

    resources: any,

    className: string,

    table: SpellTable

) {

    return createResource({

        id: `${className.toLowerCase()}SpellPoints`,

        label: "Spell Points",

        level,

        table: spellPointTables[table],

        resources,

        restore: "long",

        source: className,

        color: getClassColor(className)

    });

}