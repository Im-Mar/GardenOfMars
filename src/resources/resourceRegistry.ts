import type {
    CharacterResource
} from "./resourceCalculator";

import {
    createResource
} from "./createResource";

import {
    createSpellResource
} from "./createSpellResource";

import { getClassColor } from "../utils/getClassColor";

import {

    monkKi,

    barbarianRages,

    secondWind,

    actionSurge,

    indomitable,

    bardicInspiration,

    channelDivinity,

    wildShape,

    sorceryPoints

} from "./resourceTables";

export const resourceRegistry: Record<

    string,

    (

        level: number,

        resources: any

    ) => CharacterResource[]

> = {

    //--------------------------------
    // Barbarian
    //--------------------------------

    barbarian: (

        level,

        resources

    ) => [

        createResource({

            id: "rage",

            label: "Rages",

            level,

            table: barbarianRages,

            resources,

            restore: "long",

            source: "Barbarian",

            color: "#d44949"

        })

    ],

    //--------------------------------
    // Bard
    //--------------------------------

    bard: (

        level,

        resources

    ) => [

        createSpellResource(

            level,

            resources,

            "Bard",

            "full"

        ),

        createResource({

            id: "bardicInspiration",

            label: "Bardic Inspiration",

            level,

            table: bardicInspiration,

            resources,

            restore: "long",

            source: "Bard",

            color: "#ff88cc"

        })

    ],

    //--------------------------------
    // Cleric
    //--------------------------------

    cleric: (

        level,

        resources

    ) => [

        createSpellResource(

            level,

            resources,

            "Cleric",

            "full"

        ),

        createResource({

            id: "channelDivinity",

            label: "Channel Divinity",

            level,

            table: channelDivinity,

            resources,

            restore: "short",

            source: "Cleric",

            color: "#ffd85a"

        })

    ],

    //--------------------------------
    // Druid
    //--------------------------------

    druid: (

        level,

        resources

    ) => [

        createSpellResource(

            level,

            resources,

            "Druid",

            "full"

        ),

        createResource({

            id: "wildShape",

            label: "Wild Shape",

            level,

            table: wildShape,

            resources,

            restore: "short",

            source: "Druid",

            color: "#55bb55"

        })

    ],

    //--------------------------------
    // Fighter
    //--------------------------------

    fighter: (

        level,

        resources

    ) => [

        createResource({

            id: "secondWind",

            label: "Second Wind",

            level,

            table: secondWind,

            resources,

            restore: "short",

            source: "Fighter",

            color: "#66c2ff"

        }),

        createResource({

            id: "actionSurge",

            label: "Action Surge",

            level,

            table: actionSurge,

            resources,

            restore: "short",

            source: "Fighter",

            color: "#ffaa44"

        }),

        createResource({

            id: "indomitable",

            label: "Indomitable",

            level,

            table: indomitable,

            resources,

            restore: "long",

            source: "Fighter",

            color: "#ccccff"

        })

    ],

    //--------------------------------
    // Monk
    //--------------------------------

    monk: (

        level,

        resources

    ) => [

        createResource({

            id: "ki",

            label: "Ki",

            level,

            table: monkKi,

            resources,

            restore: "short",

            source: "Monk",

            color: "#4aa3ff"

        })

    ],

    //--------------------------------
    // Paladin
    //--------------------------------

    paladin: (

        level,

        resources

    ) => [

        createSpellResource(

            level,

            resources,

            "Paladin",

            "paladin"

        ),

        createResource({

            id: "channelDivinity",

            label: "Channel Divinity",

            level,

            table: channelDivinity,

            resources,

            restore: "short",

            source: "Paladin",

            color: "#ffe066"

        })

    ],

    //--------------------------------
    // Ranger
    //--------------------------------

    ranger: (

        level,

        resources

    ) => [

        createSpellResource(

            level,

            resources,

            "Ranger",

            "ranger"

        )

    ],

    //--------------------------------
    // Sorcerer
    //--------------------------------

    sorcerer: (

        level,

        resources

    ) => [

        createSpellResource(

            level,

            resources,

            "Sorcerer",

            "full"

        ),

        createResource({

            id: "sorceryPoints",

            label: "Sorcery Points",

            level,

            table: sorceryPoints,

            resources,

            restore: "long",

            source: "Sorcerer",

            color: "#bb77ff"

        })

    ],

    //--------------------------------
    // Warlock
    //--------------------------------

    warlock: (

        level,

        resources

    ) => [

        createSpellResource(

            level,

            resources,

            "Warlock",

            "warlock"

        )

    ],

    //--------------------------------
    // Wizard
    //--------------------------------

    wizard: (

        level,

        resources

    ) => [

        createSpellResource(

            level,

            resources,

            "Wizard",

            "full"

        )

    ],

    //--------------------------------
    // Artificer
    //--------------------------------

    artificer: (

        level,

        resources

    ) => [

        createSpellResource(

            level,

            resources,

            "Artificer",

            "artificer"

        )

    ],

    //--------------------------------
    // Bender
    //--------------------------------

    bender: (

        level,

        resources

    ) => [

        createSpellResource(

            level,

            resources,

            "Bender",

            "ranger"

        )

    ],

    //--------------------------------
    // Tamer
    //--------------------------------

    tamer: (

        level,

        resources

    ) => [

        createSpellResource(

            level,

            resources,

            "Tamer",

            "ranger"

        )

    ]

};