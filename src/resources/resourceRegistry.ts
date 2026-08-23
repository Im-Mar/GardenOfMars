import type {
    CharacterResource
} from "./resourceCalculator";

import {
    createResource
} from "./createResource";

import type {
    ResourceValues
} from "./createResource";

import {
    createSpellResource
} from "./createSpellResource";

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


type ResourceBuilder =
    (
        level: number,
        resources:
            ResourceValues
    ) => CharacterResource[];


export const resourceRegistry:
    Record<
        string,
        ResourceBuilder
    > = {

    barbarian: (
        level,
        resources
    ) => [

        createResource({

            id:
                "rage",

            label:
                "Rages",

            level,

            table:
                barbarianRages,

            resources,

            restore:
                "long",

            source:
                "Barbarian",

            color:
                "#d44949"

        })

    ],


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

            id:
                "bardicInspiration",

            label:
                "Bardic Inspiration",

            level,

            table:
                bardicInspiration,

            resources,

            restore:
                "long",

            source:
                "Bard",

            color:
                "#ff88cc"

        })

    ],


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

            id:
                "channelDivinity",

            label:
                "Channel Divinity",

            level,

            table:
                channelDivinity,

            resources,

            restore:
                "short",

            source:
                "Cleric",

            color:
                "#ffd85a"

        })

    ],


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

            id:
                "wildShape",

            label:
                "Wild Shape",

            level,

            table:
                wildShape,

            resources,

            restore:
                "short",

            source:
                "Druid",

            color:
                "#55bb55"

        })

    ],


    fighter: (
        level,
        resources
    ) => [

        createResource({

            id:
                "secondWind",

            label:
                "Second Wind",

            level,

            table:
                secondWind,

            resources,

            restore:
                "short",

            source:
                "Fighter",

            color:
                "#66c2ff"

        }),

        createResource({

            id:
                "actionSurge",

            label:
                "Action Surge",

            level,

            table:
                actionSurge,

            resources,

            restore:
                "short",

            source:
                "Fighter",

            color:
                "#ffaa44"

        }),

        createResource({

            id:
                "indomitable",

            label:
                "Indomitable",

            level,

            table:
                indomitable,

            resources,

            restore:
                "long",

            source:
                "Fighter",

            color:
                "#ccccff"

        })

    ],


    monk: (
        level,
        resources
    ) => [

        createResource({

            id:
                "ki",

            label:
                "Ki",

            level,

            table:
                monkKi,

            resources,

            restore:
                "short",

            source:
                "Monk",

            color:
                "#4aa3ff"

        })

    ],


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

            id:
                "channelDivinity",

            label:
                "Channel Divinity",

            level,

            table:
                channelDivinity,

            resources,

            restore:
                "short",

            source:
                "Paladin",

            color:
                "#ffe066"

        })

    ],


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

            id:
                "sorceryPoints",

            label:
                "Sorcery Points",

            level,

            table:
                sorceryPoints,

            resources,

            restore:
                "long",

            source:
                "Sorcerer",

            color:
                "#bb77ff"

        })

    ],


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
