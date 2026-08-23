import {
    getActiveTagChoices,
    getStoredChoiceValue,
    getStoredChoiceValueForSource,
    type StoredTagChoice,
} from "./tagState";


type AbilityKey =
    | "str"
    | "dex"
    | "con"
    | "int"
    | "wis"
    | "cha";


export type ArmorClassBase = {
    formula: string;

    value: number | null;

    source: string;
};


export type MovementMode = {
    type: string;

    speed?: string;

    mode?: string;

    details:
        Record<
            string,
            string
        >;

    source: string;
};


export type CharacterTraitSummary = {
    sizes: string[];

    languages: string[];

    senses: string[];

    resistances: string[];

    immunities: string[];

    speeds:
        Record<
            string,
            number
        >;

    armorClassBases:
        ArmorClassBase[];

    movementModes:
        MovementMode[];
};


export type TagResourceDefinition = {
    id: string;

    label: string;

    maximumExpression: string;

    minimumExpression?: string;

    recharge:
        | "none"
        | "short"
        | "long";

    source: string;
};


function normalize(
    value: string
): string {

    return value
        .trim()
        .toLowerCase()
        .replace(
            /[\s_\-./\\]+/g,
            ""
        );

}


function slugResourceId(
    value: string
): string {

    const words =
        value
            .trim()
            .replace(
                /[^A-Za-z0-9]+/g,
                " "
            )
            .split(
                /\s+/
            )
            .filter(
                Boolean
            );


    if (
        words.length ===
        0
    ) {

        return "resource";

    }


    return (
        words[
            0
        ]
            .toLowerCase() +
        words
            .slice(
                1
            )
            .map(
                word =>
                    word.charAt(
                        0
                    ).toUpperCase() +
                    word
                        .slice(
                            1
                        )
                        .toLowerCase()
            )
            .join(
                ""
            )
    );

}


export function getActiveEffectValues(
    pcsData: unknown,
    modifier: string
): string[] {

    return getActiveTagChoices(
        pcsData
    )
        .filter(
            choice =>
                choice.modifier ===
                modifier
        )
        .flatMap(
            choice =>
                choice.values
        );

}


function parseTargetNumber(
    value: string
): {
    target: string;

    amount: number;
} | null {

    const separator =
        value.lastIndexOf(
            ":"
        );


    if (
        separator <=
        0
    ) {

        return null;

    }


    const target =
        value
            .slice(
                0,
                separator
            )
            .trim();


    const amount =
        Number(
            value
                .slice(
                    separator +
                    1
                )
                .trim()
        );


    if (
        !target ||
        !Number.isFinite(
            amount
        )
    ) {

        return null;

    }


    return {
        target,
        amount,
    };

}


function parseTieredTarget(
    value: string
): {
    target: string;

    values: number[];
} | null {

    const separator =
        value.indexOf(
            ":"
        );


    if (
        separator <=
        0
    ) {

        return null;

    }


    const target =
        value
            .slice(
                0,
                separator
            )
            .trim();


    const values =
        value
            .slice(
                separator +
                1
            )
            .split(
                "/"
            )
            .map(
                item =>
                    Number(
                        item.trim()
                    )
            );


    if (
        !target ||
        values.length ===
            0 ||
        values.some(
            item =>
                !Number.isFinite(
                    item
                )
        )
    ) {

        return null;

    }


    return {
        target,
        values,
    };

}


function getProfessionTier(
    pcsData: unknown,
    source?: string
): number {

    const raw =
        source
            ? getStoredChoiceValueForSource(
                pcsData,
                source,
                "Profession Tier"
            )
            : getStoredChoiceValue(
                pcsData,
                "Profession Tier"
            );


    const tier =
        Number(
            raw
        );


    if (
        !Number.isFinite(
            tier
        )
    ) {

        return 1;

    }


    return Math.max(
        1,
        Math.min(
            5,
            Math.floor(
                tier
            )
        )
    );

}


function sumTargetedValues(
    pcsData: unknown,
    modifier: string,
    targets: string[]
): number {

    const wanted =
        new Set(
            targets.map(
                normalize
            )
        );


    let total =
        0;


    for (
        const value
        of getActiveEffectValues(
            pcsData,
            modifier
        )
    ) {

        const parsed =
            parseTargetNumber(
                value
            );


        if (
            parsed &&
            wanted.has(
                normalize(
                    parsed.target
                )
            )
        ) {

            total +=
                parsed.amount;

        }

    }


    return total;

}


function sumTieredTargetedValues(
    pcsData: unknown,
    modifier: string,
    targets: string[]
): number {

    const wanted =
        new Set(
            targets.map(
                normalize
            )
        );


    let total =
        0;


    for (
        const choice
        of getActiveTagChoices(
            pcsData
        )
    ) {

        if (
            choice.modifier !==
                modifier
        ) {

            continue;

        }


        const tier =
            getProfessionTier(
                pcsData,
                choice.source
            );


        for (
            const value
            of choice.values
        ) {

            const parsed =
                parseTieredTarget(
                    value
                );


            if (
                !parsed ||
                !wanted.has(
                    normalize(
                        parsed.target
                    )
                )
            ) {

                continue;

            }


            const index =
                Math.min(
                    tier,
                    parsed.values.length
                ) -
                1;


            total +=
                parsed.values[
                    index
                ] ??
                0;

        }

    }


    return total;

}


export function getEffectiveAbilityScore(
    pcsData: unknown,
    ability: AbilityKey,
    baseScore: number
): number {

    const aliases:
        Record<
            AbilityKey,
            string[]
        > = {

        str: [
            "str",
            "strength",
        ],

        dex: [
            "dex",
            "dexterity",
        ],

        con: [
            "con",
            "constitution",
        ],

        int: [
            "int",
            "intelligence",
        ],

        wis: [
            "wis",
            "wisdom",
        ],

        cha: [
            "cha",
            "charisma",
        ],
    };


    const targets =
        aliases[
            ability
        ];


    return (
        baseScore +
        sumTargetedValues(
            pcsData,
            "abilitybonus",
            targets
        ) +
        sumTieredTargetedValues(
            pcsData,
            "abilitybonusbytier",
            targets
        )
    );

}


export function getNamedRollBonus(
    pcsData: unknown,
    targets: string[]
): number {

    return (
        sumTargetedValues(
            pcsData,
            "skillbonus",
            targets
        ) +
        sumTargetedValues(
            pcsData,
            "savebonus",
            targets
        ) +
        sumTieredTargetedValues(
            pcsData,
            "skillbonusbytier",
            targets
        ) +
        sumTieredTargetedValues(
            pcsData,
            "savebonusbytier",
            targets
        )
    );

}


function parseSpeed(
    value: string,
    defaultType:
        string
): {
    type: string;

    amount: number;
} | null {

    const parsed =
        parseTargetNumber(
            value
        );


    if (
        parsed
    ) {

        return {
            type:
                parsed.target,

            amount:
                parsed.amount,
        };

    }


    const number =
        Number(
            value
        );


    if (
        Number.isFinite(
            number
        )
    ) {

        return {
            type:
                defaultType,

            amount:
                number,
        };

    }


    return null;

}


export function getHpBonusPerLevel(
    pcsData: unknown
): number {

    return getActiveEffectValues(
        pcsData,
        "hpbonusperlevel"
    ).reduce(
        (
            total,
            value
        ) => {

            const amount =
                Number(
                    value
                );


            return (
                Number.isFinite(
                    amount
                )
                    ? total +
                        amount
                    : total
            );

        },
        0
    );

}


export function getMovementSpeed(
    pcsData: unknown,
    type: string = "walk",
    fallback: number = 30
): number {

    const wanted =
        normalize(
            type
        );


    let base =
        fallback;


    for (
        const value
        of getActiveEffectValues(
            pcsData,
            "speed"
        )
    ) {

        const parsed =
            parseSpeed(
                value,
                "walk"
            );


        if (
            parsed &&
            normalize(
                parsed.type
            ) ===
            wanted
        ) {

            base =
                parsed.amount;

        }

    }


    let bonus =
        0;


    for (
        const value
        of getActiveEffectValues(
            pcsData,
            "speedbonus"
        )
    ) {

        const parsed =
            parseSpeed(
                value,
                "walk"
            );


        if (
            parsed &&
            normalize(
                parsed.type
            ) ===
            wanted
        ) {

            bonus +=
                parsed.amount;

        }

    }


    return Math.max(
        0,
        base +
        bonus
    );

}


function unique(
    values: string[]
): string[] {

    return [
        ...new Set(
            values
                .map(
                    item =>
                        item.trim()
                )
                .filter(
                    Boolean
                )
        ),
    ];

}


function getBaseAbilityScore(
    pcsData: unknown,
    ability: AbilityKey
): number {
    const pcs =
        pcsData &&
        typeof pcsData ===
            "object"
            ? pcsData as Record<
                string,
                unknown
            >
            : {};

    const stats =
        pcs.stats &&
        typeof pcs.stats ===
            "object"
            ? pcs.stats as Record<
                string,
                unknown
            >
            : {};

    const raw =
        Number(
            stats[
                ability
            ]
        );

    return Number.isFinite(
        raw
    )
        ? raw
        : 10;
}


function evaluateArmorClassFormula(
    pcsData: unknown,
    formula: string
): number | null {
    const compact =
        formula
            .trim()
            .replace(
                /\s+/g,
                ""
            )
            .toUpperCase();

    if (/^\d+$/.test(
        compact
    )) {
        return Number(
            compact
        );
    }

    const match =
        compact.match(
            /^(\d+)([+-])(STR|DEX|CON|INT|WIS|CHA)$/
        );

    if (!match) {
        return null;
    }

    const ability =
        match[3]
            .toLowerCase() as
            AbilityKey;

    const effectiveScore =
        getEffectiveAbilityScore(
            pcsData,
            ability,
            getBaseAbilityScore(
                pcsData,
                ability
            )
        );

    const modifier =
        Math.floor(
            (
                effectiveScore -
                10
            ) /
            2
        );

    return (
        Number(
            match[1]
        ) +
        (
            match[2] ===
                "+"
                ? modifier
                : -modifier
        )
    );
}


function getArmorClassBases(
    pcsData: unknown
): ArmorClassBase[] {
    return getActiveTagChoices(
        pcsData
    )
        .filter(
            choice =>
                choice.modifier ===
                "acbase"
        )
        .flatMap(
            choice =>
                choice.values.map(
                    formula => ({
                        formula,
                        value:
                            evaluateArmorClassFormula(
                                pcsData,
                                formula
                            ),
                        source:
                            choice.sourceName ||
                            choice.source,
                    })
                )
        );
}


function parseMovementModeValue(
    value: string,
    source: string
): MovementMode | null {
    const segments =
        value
            .split(
                "|"
            )
            .map(
                part =>
                    part.trim()
            )
            .filter(
                Boolean
            );

    if (
        segments.length ===
        0
    ) {
        return null;
    }

    const type =
        segments[0];

    const details:
        Record<
            string,
            string
        > = {};

    for (
        const segment
        of segments.slice(
            1
        )
    ) {
        const equal =
            segment.indexOf(
                "="
            );

        if (equal < 1) {
            details[
                `detail${
                    Object.keys(
                        details
                    ).length +
                    1
                }`
            ] =
                segment;
            continue;
        }

        details[
            segment
                .slice(
                    0,
                    equal
                )
                .trim()
                .toLowerCase()
        ] =
            segment
                .slice(
                    equal +
                    1
                )
                .trim();
    }

    return {
        type,
        speed:
            details.speed,
        mode:
            details.mode,
        details,
        source,
    };
}


function getMovementModes(
    pcsData: unknown
): MovementMode[] {
    return getActiveTagChoices(
        pcsData
    )
        .filter(
            choice =>
                choice.modifier ===
                "movementmode"
        )
        .flatMap(
            choice =>
                choice.values
                    .map(
                        value =>
                            parseMovementModeValue(
                                value,
                                choice.sourceName ||
                                choice.source
                            )
                    )
                    .filter(
                        (
                            value
                        ): value is MovementMode =>
                            value !==
                            null
                    )
        );
}


export function getCharacterTraitSummary(
    pcsData: unknown
): CharacterTraitSummary {

    const speedValues =
        [
            ...getActiveEffectValues(
                pcsData,
                "speed"
            ),
            ...getActiveEffectValues(
                pcsData,
                "speedbonus"
            ),
        ];


    const speedTypes =
        new Set<string>([
            "walk",
        ]);


    for (
        const value
        of speedValues
    ) {

        const parsed =
            parseSpeed(
                value,
                "walk"
            );


        if (
            parsed
        ) {

            speedTypes.add(
                parsed.type
                    .trim()
                    .toLowerCase()
            );

        }

    }


    const speeds:
        Record<
            string,
            number
        > = {};


    for (
        const speedType
        of speedTypes
    ) {

        const baseFallback =
            speedType ===
                "walk"
                ? 30
                : 0;


        const speed =
            getMovementSpeed(
                pcsData,
                speedType,
                baseFallback
            );


        if (
            speed >
            0
        ) {

            speeds[
                speedType
            ] =
                speed;

        }

    }


    return {
        sizes:
            unique(
                getActiveEffectValues(
                    pcsData,
                    "size"
                )
            ),

        languages:
            unique(
                getActiveEffectValues(
                    pcsData,
                    "language"
                )
            ),

        senses:
            unique(
                getActiveEffectValues(
                    pcsData,
                    "sense"
                )
            ),

        resistances:
            unique(
                getActiveEffectValues(
                    pcsData,
                    "resistance"
                )
            ),

        immunities:
            unique(
                getActiveEffectValues(
                    pcsData,
                    "immunity"
                )
            ),

        speeds,

        armorClassBases:
            getArmorClassBases(
                pcsData
            ),

        movementModes:
            getMovementModes(
                pcsData
            ),
    };

}


function normalizeRecharge(
    value: string | undefined
):
    | "none"
    | "short"
    | "long" {

    const normalized =
        normalize(
            value ??
            ""
        );


    if (
        normalized ===
            "short" ||
        normalized ===
            "shortrest"
    ) {

        return "short";

    }


    if (
        normalized ===
            "long" ||
        normalized ===
            "longrest"
    ) {

        return "long";

    }


    return "none";

}


export function getActiveResourceDefinitions(
    pcsData: unknown
): TagResourceDefinition[] {

    const grouped =
        new Map<
            string,
            StoredTagChoice[]
        >();


    for (
        const choice
        of getActiveTagChoices(
            pcsData
        )
    ) {

        const key =
            `${
                choice.source
            }::${
                choice.tag
            }`;


        const existing =
            grouped.get(
                key
            );


        if (
            existing
        ) {

            existing.push(
                choice
            );

        }

        else {

            grouped.set(
                key,
                [
                    choice,
                ]
            );

        }

    }


    const result:
        TagResourceDefinition[] = [];


    for (
        const choices
        of grouped.values()
    ) {

        const resource =
            choices.find(
                item =>
                    item.modifier ===
                    "resource"
            );


        if (
            !resource
        ) {

            continue;

        }


        const label =
            resource.values[
                0
            ]?.trim();


        if (
            !label
        ) {

            continue;

        }


        const max =
            choices.find(
                item =>
                    item.modifier ===
                    "max"
            );


        const minimum =
            choices.find(
                item =>
                    item.modifier ===
                    "min"
            );


        const recharge =
            choices.find(
                item =>
                    item.modifier ===
                    "recharge"
            );


        result.push({
            id:
                slugResourceId(
                    label
                ),

            label,

            maximumExpression:
                max?.values[
                    0
                ] ??
                "1",

            minimumExpression:
                minimum?.values[
                    0
                ],

            recharge:
                normalizeRecharge(
                    recharge?.values[
                        0
                    ]
                ),

            source:
                resource.sourceName,
        });

    }


    return result;

}
