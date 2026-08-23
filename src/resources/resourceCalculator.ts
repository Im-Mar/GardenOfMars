import {
    getActiveResourceDefinitions,
    getEffectiveAbilityScore,
    getHpBonusPerLevel,
} from "../tags/tagEffects";

import {
    resolvePCSScalarExpression,
} from "../components/Roller/pcsRollVariables";

import {

    getClassResources

} from "./classResources";


import type {

    CharacterClassResourceInput

} from "./classResources";


import {

    classHitDice

} from "./hitDice";


import type {

    ResourceValues

} from "./createResource";


export type CharacterResource = {

    id: string;

    label: string;

    current: number;

    maximum: number;

    editable: boolean;

    restoresOn:
        | "none"
        | "short"
        | "long";

    source: string;

    color: string;

};


type ResourcePCSData = {

    classes?:
        CharacterClassResourceInput[];

    resources?:
        ResourceValues;

    stats?: {
        con?: number;
        cha?: number;
    };

    skills?: {
        maxHp?: {
            proficiency?: string;
        };
    };

};


const RESOURCE_CALCULATION_CACHE =
    new WeakMap<
        object,
        CharacterResource[]
    >();


export function resourceCalculator(
    pcsData:
        ResourcePCSData |
        null |
        undefined
): CharacterResource[] {

    function getModifier(
        score: number
    ) {

        return Math.floor(
            (
                score -
                10
            ) /
            2
        );

    }


    function getProficiencyBonus(
        level: number
    ) {

        if (
            level >=
            17
        ) return 6;

        if (
            level >=
            13
        ) return 5;

        if (
            level >=
            9
        ) return 4;

        if (
            level >=
            5
        ) return 3;


        return 2;

    }


    function getSkillModifier(

        abilityScore: number,

        proficiency: string,

        primaryLevel: number

    ) {

        const abilityMod =
            getModifier(
                abilityScore
            );


        const pb =
            getProficiencyBonus(
                primaryLevel
            );


        switch (
            proficiency
        ) {

            case "half":

                return (
                    abilityMod +
                    Math.floor(
                        pb /
                        2
                    )
                );


            case "proficient":

                return (
                    abilityMod +
                    pb
                );


            case "expertise":

                return (
                    abilityMod +
                    pb *
                    2
                );


            default:

                return abilityMod;

        }

    }


    if (!pcsData) {

        return [];

    }


    const cacheKey =
        pcsData as object;


    const cached =
        RESOURCE_CALCULATION_CACHE.get(
            cacheKey
        );


    if (cached) {

        return cached;

    }


    const classes =
        pcsData.classes ??
        [];


    const resources =
        pcsData.resources ??
        {};


    const result:
        CharacterResource[] = [];


    const primaryClass =

        [
            ...classes
        ]

            .sort(

                (
                    a,
                    b
                ) => {

                    const levelDifference =
                        (
                            b.level ??
                            0
                        ) -
                        (
                            a.level ??
                            0
                        );


                    if (
                        levelDifference !==
                        0
                    ) {

                        return levelDifference;

                    }


                    const hitDieA =
                        classHitDice[
                            a.name
                                ?.toLowerCase() ??
                            ""
                        ] ??
                        0;


                    const hitDieB =
                        classHitDice[
                            b.name
                                ?.toLowerCase() ??
                            ""
                        ] ??
                        0;


                    return (
                        hitDieB -
                        hitDieA
                    );

                }

            )[
                0
            ];


    const maxHpSkill =
        getSkillModifier(

            getEffectiveAbilityScore(
                pcsData,
                "con",
                pcsData
                    .stats
                    ?.con ??
                10
            ),

            pcsData
                .skills
                ?.maxHp
                ?.proficiency ??
            "none",

            primaryClass
                ?.level ??
            1

        );


    const hitDie =

        classHitDice[
            primaryClass
                ?.name
                ?.toLowerCase() ??
            ""
        ] ??
        6;


    const totalLevel =
        classes.reduce(
            (
                total,
                cls
            ) =>
                total +
                (
                    cls.level ??
                    0
                ),
            0
        ) ||
        1;


    const maximumHP =

        Math.max(

            1,

            (
                primaryClass
                    ?.level ??
                1
            )

            *

            (
                hitDie +
                maxHpSkill
            )

            +

            getHpBonusPerLevel(
                pcsData
            ) *
            totalLevel

        );


    result.push({

        id:
            "hp",

        label:
            "HP",

        current:
            resources.hp ??
            maximumHP,

        maximum:
            maximumHP,

        editable:
            true,

        restoresOn:
            "long",

        source:
            "Character",

        color:
            "#cc4444"

    });


    result.push({

        id:
            "tempHp",

        label:
            "Temp HP",

        current:
            resources.tempHp ??
            0,

        maximum:
            9999,

        editable:
            true,

        restoresOn:
            "none",

        source:
            "Effects",

        color:
            "#4aa3ff"

    });


    /*
     * Exhaustion is persistent character state.
     *
     * Spellcasting's 6th+ level repeat-cast rule can add three
     * levels at a time. Rest does not automatically clear it.
     */
    const exhaustion =
        Math.max(
            0,
            Math.min(
                6,
                (
                    resources as
                        Record<
                            string,
                            number | undefined
                        >
                ).exhaustion ??
                0
            )
        );


    result.push({

        id:
            "exhaustion",

        label:
            "Exhaustion",

        current:
            exhaustion,

        maximum:
            6,

        editable:
            true,

        restoresOn:
            "none",

        source:
            "Character",

        color:
            "#777777"

    });


    const classResources:
        CharacterResource[] = [];


    for (
        const cls
        of classes
    ) {

        classResources.push(

            ...getClassResources(

                cls,

                resources

            )

        );

    }


    const bardClass =
        classes.find(
            cls =>
                cls.name
                    ?.toLowerCase() ===
                "bard"
        );


    if (
        bardClass
    ) {

        const bardLevel =
            bardClass.level ??
            0;


        const bardicMaximum =
            Math.max(
                1,
                getModifier(
                    getEffectiveAbilityScore(
                        pcsData,
                        "cha",
                        pcsData
                            .stats
                            ?.cha ??
                        10
                    )
                )
            );


        const bardic =
            classResources.find(
                resource =>
                    resource.id ===
                    "bardicInspiration"
            );


        if (
            bardic
        ) {

            bardic.maximum =
                bardicMaximum;


            bardic.current =
                Math.min(
                    resources
                        .bardicInspiration ??
                    bardicMaximum,

                    bardicMaximum
                );


            bardic.restoresOn =
                bardLevel >=
                    5
                    ? "short"
                    : "long";

        }

    }


    let sharedSpellPoints:
        CharacterResource |
        null = null;


    let sharedSpellInsertIndex:
        number |
        null = null;


    for (
        const resource
        of classResources
    ) {

        if (
            resource.id ===
            "spellPoints"
        ) {

            if (
                sharedSpellInsertIndex ===
                null
            ) {

                sharedSpellInsertIndex =
                    result.length;

            }


            if (
                !sharedSpellPoints ||
                resource.maximum >
                sharedSpellPoints.maximum
            ) {

                sharedSpellPoints =
                    resource;

            }


            continue;

        }


        result.push(
            resource
        );

    }


    if (
        sharedSpellPoints
    ) {

        const normalizedSharedPool:
            CharacterResource = {

            ...sharedSpellPoints,

            id:
                "spellPoints",

            label:
                "Spell Points",

            current:
                Math.min(

                    sharedSpellPoints.current,

                    sharedSpellPoints.maximum

                ),

            source:
                sharedSpellPoints.source,

            restoresOn:
                "long",

        };


        result.splice(

            sharedSpellInsertIndex ??
            result.length,

            0,

            normalizedSharedPool

        );

    }


    // ========================================================
    // Generic tag-defined resources
    // ========================================================

    const genericById =
        new Map<
            string,
            CharacterResource
        >();


    for (
        const definition
        of getActiveResourceDefinitions(
            pcsData
        )
    ) {

        let maximum =
            1;


        try {

            maximum =
                Math.max(
                    0,
                    Math.floor(
                        resolvePCSScalarExpression(
                            pcsData,
                            definition.maximumExpression
                        )
                    )
                );

        }

        catch {

            const numeric =
                Number(
                    definition.maximumExpression
                );


            if (
                Number.isFinite(
                    numeric
                )
            ) {

                maximum =
                    Math.max(
                        0,
                        Math.floor(
                            numeric
                        )
                    );

            }

        }


        if (
            definition.minimumExpression
        ) {

            try {

                maximum =
                    Math.max(
                        maximum,
                        Math.floor(
                            resolvePCSScalarExpression(
                                pcsData,
                                definition.minimumExpression
                            )
                        )
                    );

            }

            catch {

                const numericMinimum =
                    Number(
                        definition.minimumExpression
                    );


                if (
                    Number.isFinite(
                        numericMinimum
                    )
                ) {

                    maximum =
                        Math.max(
                            maximum,
                            Math.floor(
                                numericMinimum
                            )
                        );

                }

            }

        }


        const stored =
            (
                resources as
                    Record<
                        string,
                        number
                    >
            )[
                definition.id
            ];


        const candidate:
            CharacterResource = {

            id:
                definition.id,

            label:
                definition.label,

            current:
                stored ===
                    undefined

                    ? maximum

                    : Math.min(
                        maximum,
                        Math.max(
                            0,
                            stored
                        )
                    ),

            maximum,

            editable:
                true,

            restoresOn:
                definition.recharge,

            source:
                definition.source,

            color:
                "#888888",
        };


        const previous =
            genericById.get(
                definition.id
            );


        if (
            !previous ||
            candidate.maximum >
                previous.maximum
        ) {

            genericById.set(
                definition.id,
                candidate
            );

        }

    }


    const existingIds =
        new Set(
            result.map(
                resource =>
                    resource.id
            )
        );


    for (
        const resource
        of genericById.values()
    ) {

        if (
            !existingIds.has(
                resource.id
            )
        ) {

            result.push(
                resource
            );

        }

    }


    RESOURCE_CALCULATION_CACHE.set(
        cacheKey,
        result
    );


    return result;

}
