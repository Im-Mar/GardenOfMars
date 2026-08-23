import * as yaml from "js-yaml";

import {
    applyGrantedProficiency,
    getStoredChoiceValue,
} from "../../tags/tagState";

import {
    getEffectiveAbilityScore,
    getMovementSpeed,
    getNamedRollBonus,
} from "../../tags/tagEffects";

import {
    evaluateRollExpression,
    expressionNeedsPCS,
    type ExpressionResult,
    type ExpressionVariableValue,
} from "./rollExpression";


// ============================================================
// Types
// ============================================================

type RawPCSClass = {
    name?: string;

    level?: number;
};


type RawPCSSkill = {
    proficiency?: string;
};


type RawPCSData = {
    overview?: {
        name?: string;
    };

    classes?: RawPCSClass[];

    stats?: Record<
        string,
        number
    >;

    skills?: Record<
        string,
        RawPCSSkill
    >;

    resources?: Record<
        string,
        number
    >;
};


export type ResolveModifierExpressionOptions = {
    expression?: string;

    pcPath?: string;

    pcData?: unknown;
};


export type ResolvedModifierExpression = {
    value: number;

    display: string;

    variables:
        ExpressionResult["variables"];

    pcName?: string;
};


// ============================================================
// Public
// ============================================================

export {
    expressionNeedsPCS,
};


export function resolvePCSScalarExpression(
    pcData: unknown,
    expression: string
): number {

    const pcs =
        normalizePCSData(
            pcData
        );


    return evaluateRollExpression(
        expression,
        createPCSVariableResolver(
            pcs
        )
    ).value;

}


export async function resolveModifierExpression(
    options:
        ResolveModifierExpressionOptions
): Promise<
    ResolvedModifierExpression |
    null
> {

    const expression =
        options.expression
            ?.trim();


    if (!expression) {

        return null;

    }


    const needsPCS =
        expressionNeedsPCS(
            expression
        );


    if (
        !needsPCS
    ) {

        const result =
            evaluateRollExpression(
                expression
            );


        return {
            ...result,
        };

    }


    const pcsData =
        options.pcData

            ? normalizePCSData(
                options.pcData
            )

            : options.pcPath

            ? await loadPCSFile(
                options.pcPath
            )

            : null;


    if (!pcsData) {

        throw new Error(
            "This modifier expression uses PCS variables. Select a character before rolling."
        );

    }


    const resolver =
        createPCSVariableResolver(
            pcsData
        );


    const result =
        evaluateRollExpression(
            expression,
            resolver
        );


    return {
        ...result,

        pcName:
            getPCSName(
                pcsData,
                options.pcPath
            ),
    };

}


// ============================================================
// PCS file loading
// ============================================================

async function loadPCSFile(
    path: string
): Promise<RawPCSData> {

    const content =
        await window
            .gardenOfMars
            .readFile(
                path
            );


    const match =
        content.match(
            /^---\s*\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/
        );


    if (!match) {

        throw new Error(
            `PCS file does not contain valid YAML frontmatter: ${path}`
        );

    }


    const parsed =
        yaml.load(
            match[1]
        );


    return normalizePCSData(
        parsed
    );

}


function normalizePCSData(
    value: unknown
): RawPCSData {

    if (
        !value ||
        typeof value !==
        "object" ||
        Array.isArray(
            value
        )
    ) {

        throw new Error(
            "Invalid PCS data supplied to the roll resolver."
        );

    }


    return value as
        RawPCSData;

}


// ============================================================
// PCS Variable Resolver
// ============================================================

function createPCSVariableResolver(
    pcs:
        RawPCSData
) {

    return (
        identifier: string
    ): ExpressionVariableValue => {

        const key =
            normalizeKey(
                identifier
            );


        // ----------------------------------------------------
        // Ability modifiers
        // ----------------------------------------------------

        const abilityModifier =
            resolveAbilityModifier(
                pcs,
                key
            );


        if (
            abilityModifier
        ) {

            return abilityModifier;

        }


        // ----------------------------------------------------
        // Ability scores
        // ----------------------------------------------------

        const abilityScore =
            resolveAbilityScore(
                pcs,
                key
            );


        if (
            abilityScore
        ) {

            return abilityScore;

        }


        // ----------------------------------------------------
        // Levels
        // ----------------------------------------------------

        if (
            key ===
            "plvl"
        ) {

            return {
                value:
                    getPrimaryLevel(
                        pcs
                    ),

                label:
                    "Primary Level",
            };

        }


        if (
            key ===
            "tlvl"
        ) {

            return {
                value:
                    getTotalLevel(
                        pcs
                    ),

                label:
                    "Total Level",
            };

        }


        if (
            key ===
            "pb"
        ) {

            return {
                value:
                    getProficiencyBonus(
                        getPrimaryLevel(
                            pcs
                        )
                    ),

                label:
                    "Proficiency Bonus",
            };

        }


        if (
            key ===
            "ragedamage"
        ) {

            const barbarianLevel =
                getClassLevelByName(
                    pcs,
                    "barbarian"
                );


            const rageDamage =
                barbarianLevel >=
                    16
                    ? 4
                    : barbarianLevel >=
                        9
                        ? 3
                        : barbarianLevel >=
                            1
                            ? 2
                            : 0;


            return {
                value:
                    rageDamage,

                label:
                    "Rage Damage",
            };

        }


        const classLevel =
            resolveClassLevel(
                pcs,
                key
            );


        if (
            classLevel
        ) {

            return classLevel;

        }


        // ----------------------------------------------------
        // Saving throws + skills
        // ----------------------------------------------------

        const skill =
            resolveSkillVariable(
                pcs,
                key
            );


        if (
            skill
        ) {

            return skill;

        }


        // ----------------------------------------------------
        // Persistent build-choice variables
        // ----------------------------------------------------

        const choiceValue =
            getStoredChoiceValue(
                pcs,
                identifier
            );


        if (
            choiceValue !==
            null
        ) {

            const numericChoice =
                Number(
                    choiceValue
                );


            if (
                Number.isFinite(
                    numericChoice
                )
            ) {

                return {
                    value:
                        numericChoice,

                    label:
                        identifier,
                };

            }

        }


        if (
            key ===
            "walkspeed" ||
            key ===
            "speed"
        ) {

            return {
                value:
                    getMovementSpeed(
                        pcs,
                        "walk",
                        30
                    ),

                label:
                    "Walking Speed",
            };

        }


        // ----------------------------------------------------
        // Common resources
        // ----------------------------------------------------

        const resource =
            resolveResourceVariable(
                pcs,
                key
            );


        if (
            resource
        ) {

            return resource;

        }


        throw new Error(
            `Unknown PCS roll variable "${identifier}".`
        );

    };

}


// ============================================================
// Ability values
// ============================================================

const ABILITY_ALIASES:
    Record<
        string,
        {
            ability:
                | "str"
                | "dex"
                | "con"
                | "int"
                | "wis"
                | "cha";

            label: string;
        }
    > = {

    str: {
        ability: "str",
        label: "Strength Modifier",
    },

    strength: {
        ability: "str",
        label: "Strength Modifier",
    },

    strengthmod: {
        ability: "str",
        label: "Strength Modifier",
    },

    strengthmodifier: {
        ability: "str",
        label: "Strength Modifier",
    },

    dex: {
        ability: "dex",
        label: "Dexterity Modifier",
    },

    dexterity: {
        ability: "dex",
        label: "Dexterity Modifier",
    },

    dexteritymod: {
        ability: "dex",
        label: "Dexterity Modifier",
    },

    dexteritymodifier: {
        ability: "dex",
        label: "Dexterity Modifier",
    },

    con: {
        ability: "con",
        label: "Constitution Modifier",
    },

    constitution: {
        ability: "con",
        label: "Constitution Modifier",
    },

    constitutionmod: {
        ability: "con",
        label: "Constitution Modifier",
    },

    constitutionmodifier: {
        ability: "con",
        label: "Constitution Modifier",
    },

    int: {
        ability: "int",
        label: "Intelligence Modifier",
    },

    intelligence: {
        ability: "int",
        label: "Intelligence Modifier",
    },

    intelligencemod: {
        ability: "int",
        label: "Intelligence Modifier",
    },

    intelligencemodifier: {
        ability: "int",
        label: "Intelligence Modifier",
    },

    wis: {
        ability: "wis",
        label: "Wisdom Modifier",
    },

    wisdom: {
        ability: "wis",
        label: "Wisdom Modifier",
    },

    wisdommod: {
        ability: "wis",
        label: "Wisdom Modifier",
    },

    wisdommodifier: {
        ability: "wis",
        label: "Wisdom Modifier",
    },

    cha: {
        ability: "cha",
        label: "Charisma Modifier",
    },

    charisma: {
        ability: "cha",
        label: "Charisma Modifier",
    },

    charismamod: {
        ability: "cha",
        label: "Charisma Modifier",
    },

    charismamodifier: {
        ability: "cha",
        label: "Charisma Modifier",
    },

};


const ABILITY_SCORE_ALIASES:
    Record<
        string,
        {
            ability:
                | "str"
                | "dex"
                | "con"
                | "int"
                | "wis"
                | "cha";

            label: string;
        }
    > = {

    strscore: {
        ability: "str",
        label: "Strength Score",
    },

    strengthscore: {
        ability: "str",
        label: "Strength Score",
    },

    dexscore: {
        ability: "dex",
        label: "Dexterity Score",
    },

    dexterityscore: {
        ability: "dex",
        label: "Dexterity Score",
    },

    conscore: {
        ability: "con",
        label: "Constitution Score",
    },

    constitutionscore: {
        ability: "con",
        label: "Constitution Score",
    },

    intscore: {
        ability: "int",
        label: "Intelligence Score",
    },

    intelligencescore: {
        ability: "int",
        label: "Intelligence Score",
    },

    wisscore: {
        ability: "wis",
        label: "Wisdom Score",
    },

    wisdomscore: {
        ability: "wis",
        label: "Wisdom Score",
    },

    chascore: {
        ability: "cha",
        label: "Charisma Score",
    },

    charismascore: {
        ability: "cha",
        label: "Charisma Score",
    },

};


function resolveAbilityModifier(
    pcs: RawPCSData,
    key: string
): ExpressionVariableValue |
    null {

    const alias =
        ABILITY_ALIASES[
            key
        ];


    if (!alias) {

        return null;

    }


    return {
        value:
            getAbilityModifier(
                getAbilityScore(
                    pcs,
                    alias.ability
                )
            ),

        label:
            alias.label,
    };

}


function resolveAbilityScore(
    pcs: RawPCSData,
    key: string
): ExpressionVariableValue |
    null {

    const alias =
        ABILITY_SCORE_ALIASES[
            key
        ];


    if (!alias) {

        return null;

    }


    return {
        value:
            getAbilityScore(
                pcs,
                alias.ability
            ),

        label:
            alias.label,
    };

}


// ============================================================
// Saves + skills
// ============================================================

type SkillVariableDefinition = {
    ability:
        | "str"
        | "dex"
        | "con"
        | "int"
        | "wis"
        | "cha";

    skillKey: string;

    label: string;
};


const SKILL_VARIABLES:
    Record<
        string,
        SkillVariableDefinition
    > = {

    strst: {
        ability: "str",
        skillKey: "strSave",
        label: "Strength Saving Throw",
    },

    strsave: {
        ability: "str",
        skillKey: "strSave",
        label: "Strength Saving Throw",
    },

    strengthsave: {
        ability: "str",
        skillKey: "strSave",
        label: "Strength Saving Throw",
    },

    athletics: {
        ability: "str",
        skillKey: "athletics",
        label: "Athletics",
    },

    carrycapmod: {
        ability: "str",
        skillKey: "carryCapacity",
        label: "Carry Capacity Modifier",
    },

    carrycapacity: {
        ability: "str",
        skillKey: "carryCapacity",
        label: "Carry Capacity Modifier",
    },

    push: {
        ability: "str",
        skillKey: "push",
        label: "Push",
    },

    drag: {
        ability: "str",
        skillKey: "drag",
        label: "Drag",
    },

    lift: {
        ability: "str",
        skillKey: "lift",
        label: "Lift",
    },

    highjump: {
        ability: "str",
        skillKey: "highJump",
        label: "High Jump",
    },

    longjump: {
        ability: "str",
        skillKey: "longJump",
        label: "Long Jump",
    },

    dexst: {
        ability: "dex",
        skillKey: "dexSave",
        label: "Dexterity Saving Throw",
    },

    dexsave: {
        ability: "dex",
        skillKey: "dexSave",
        label: "Dexterity Saving Throw",
    },

    dexteritysave: {
        ability: "dex",
        skillKey: "dexSave",
        label: "Dexterity Saving Throw",
    },

    acrobatics: {
        ability: "dex",
        skillKey: "acrobatics",
        label: "Acrobatics",
    },

    initiative: {
        ability: "dex",
        skillKey: "initiative",
        label: "Initiative",
    },

    movementspeed: {
        ability: "dex",
        skillKey: "movementSpeed",
        label: "Movement Speed Modifier",
    },

    sleightofhand: {
        ability: "dex",
        skillKey: "sleightOfHand",
        label: "Sleight of Hand",
    },

    stealth: {
        ability: "dex",
        skillKey: "stealth",
        label: "Stealth",
    },

    const: {
        ability: "con",
        skillKey: "conSave",
        label: "Constitution Saving Throw",
    },

    consave: {
        ability: "con",
        skillKey: "conSave",
        label: "Constitution Saving Throw",
    },

    constitutionsave: {
        ability: "con",
        skillKey: "conSave",
        label: "Constitution Saving Throw",
    },

    maxhpmod: {
        ability: "con",
        skillKey: "maxHp",
        label: "Maximum HP Modifier",
    },

    dr: {
        ability: "con",
        skillKey: "damageReduction",
        label: "Damage Reduction Modifier",
    },

    intst: {
        ability: "int",
        skillKey: "intSave",
        label: "Intelligence Saving Throw",
    },

    intsave: {
        ability: "int",
        skillKey: "intSave",
        label: "Intelligence Saving Throw",
    },

    intelligencesave: {
        ability: "int",
        skillKey: "intSave",
        label: "Intelligence Saving Throw",
    },

    arcana: {
        ability: "int",
        skillKey: "arcana",
        label: "Arcana",
    },

    history: {
        ability: "int",
        skillKey: "history",
        label: "History",
    },

    investigation: {
        ability: "int",
        skillKey: "investigation",
        label: "Investigation",
    },

    nature: {
        ability: "int",
        skillKey: "nature",
        label: "Nature",
    },

    religion: {
        ability: "int",
        skillKey: "religion",
        label: "Religion",
    },

    wisst: {
        ability: "wis",
        skillKey: "wisSave",
        label: "Wisdom Saving Throw",
    },

    wissave: {
        ability: "wis",
        skillKey: "wisSave",
        label: "Wisdom Saving Throw",
    },

    wisdomsave: {
        ability: "wis",
        skillKey: "wisSave",
        label: "Wisdom Saving Throw",
    },

    animalhandling: {
        ability: "wis",
        skillKey: "animalHandling",
        label: "Animal Handling",
    },

    insight: {
        ability: "wis",
        skillKey: "insight",
        label: "Insight",
    },

    medicine: {
        ability: "wis",
        skillKey: "medicine",
        label: "Medicine",
    },

    perception: {
        ability: "wis",
        skillKey: "perception",
        label: "Perception",
    },

    survival: {
        ability: "wis",
        skillKey: "survival",
        label: "Survival",
    },

    chast: {
        ability: "cha",
        skillKey: "chaSave",
        label: "Charisma Saving Throw",
    },

    chasave: {
        ability: "cha",
        skillKey: "chaSave",
        label: "Charisma Saving Throw",
    },

    charismasave: {
        ability: "cha",
        skillKey: "chaSave",
        label: "Charisma Saving Throw",
    },

    deception: {
        ability: "cha",
        skillKey: "deception",
        label: "Deception",
    },

    intimidation: {
        ability: "cha",
        skillKey: "intimidation",
        label: "Intimidation",
    },

    performance: {
        ability: "cha",
        skillKey: "performance",
        label: "Performance",
    },

    persuasion: {
        ability: "cha",
        skillKey: "persuasion",
        label: "Persuasion",
    },

};


function resolveSkillVariable(
    pcs: RawPCSData,
    key: string
): ExpressionVariableValue |
    null {

    const definition =
        SKILL_VARIABLES[
            key
        ];


    if (!definition) {

        return null;

    }


    const score =
        getAbilityScore(
            pcs,
            definition.ability
        );


    const baseProficiency =
        pcs.skills?.[
            definition.skillKey
        ]?.proficiency ??
        "none";


    const proficiency =
        applyGrantedProficiency(
            pcs,
            definition.label,
            applyGrantedProficiency(
                pcs,
                definition.skillKey,
                baseProficiency
            )
        );


    const base =
        getSkillModifier(
            score,
            proficiency,
            getProficiencyBonus(
                getPrimaryLevel(
                    pcs
                )
            )
        );


    const sourceBonus =
        getNamedRollBonus(
            pcs,
            [
                definition.label,
                definition.skillKey,
            ]
        );


    return {
        value:
            base +
            sourceBonus,

        label:
            definition.label,
    };

}


// ============================================================
// Levels
// ============================================================

function getClassLevelByName(
    pcs: RawPCSData,
    requestedClass: string
): number {

    const wanted =
        normalizeKey(
            requestedClass
        );


    const match =
        (
            pcs.classes ??
            []
        ).find(
            cls =>
                normalizeKey(
                    cls.name ??
                    ""
                ) ===
                wanted
        );


    return Number(
        match?.level ??
        0
    );

}


function resolveClassLevel(
    pcs: RawPCSData,
    key: string
): ExpressionVariableValue |
    null {

    if (
        !key.endsWith(
            "lvl"
        )
    ) {

        return null;

    }


    const requestedClass =
        key.slice(
            0,
            -3
        );


    if (
        !requestedClass
    ) {

        return null;

    }


    const match =
        (
            pcs.classes ??
            []
        ).find(
            item =>
                normalizeKey(
                    item.name ??
                    ""
                ) ===
                requestedClass
        );


    if (!match) {

        return null;

    }


    return {
        value:
            Number(
                match.level ??
                0
            ),

        label:
            `${
                match.name ??
                requestedClass
            } Level`,
    };

}


// ============================================================
// Resources
// ============================================================

function resolveResourceVariable(
    pcs: RawPCSData,
    key: string
): ExpressionVariableValue |
    null {

    const aliases:
        Record<
            string,
            {
                keys: string[];

                label: string;
            }
        > = {

        hp: {
            keys: [
                "hp",
                "currenthp",
                "health",
                "currenthealth",
            ],

            label:
                "Current Health",
        },

        maxhp: {
            keys: [
                "maxhp",
                "maximumhp",
                "maxhealth",
                "maximumhealth",
            ],

            label:
                "Maximum Health",
        },

        sp: {
            keys: [
                "sp",
                "spellpoints",
                "spellpoint",
            ],

            label:
                "Spell Points",
        },

        ki: {
            keys: [
                "ki",
                "kipoints",
                "kipoint",
            ],

            label:
                "Ki Points",
        },

        currentcarry: {
            keys: [
                "currentcarry",
                "inventoryweight",
                "currentinventoryweight",
            ],

            label:
                "Current Carry Weight",
        },

    };


    const alias =
        aliases[
            key
        ];


    if (
        alias
    ) {

        const value =
            findNumericRecordValue(
                pcs.resources,
                alias.keys
            );


        if (
            value !==
            null
        ) {

            return {
                value,

                label:
                    alias.label,
            };

        }

    }


    /*
     * Generic fallback:
     *
     * Any directly numeric resource can be referenced by its
     * resource key without adding new roller code.
     */
    const direct =
        findNumericRecordValue(
            pcs.resources,
            [
                key,
            ]
        );


    if (
        direct !==
        null
    ) {

        return {
            value:
                direct,

            label:
                humanizeIdentifier(
                    key
                ),
        };

    }


    return null;

}


// ============================================================
// Math helpers
// ============================================================

function getAbilityScore(
    pcs: RawPCSData,
    ability:
        | "str"
        | "dex"
        | "con"
        | "int"
        | "wis"
        | "cha"
): number {

    const value =
        pcs.stats?.[
            ability
        ];


    const base =
        (
            typeof value ===
                "number" &&
            Number.isFinite(
                value
            )
        )
            ? value
            : 10;


    return getEffectiveAbilityScore(
        pcs,
        ability,
        base
    );

}


function getAbilityModifier(
    score: number
): number {

    return Math.floor(
        (
            score -
            10
        ) / 2
    );

}


function getSkillModifier(
    abilityScore: number,
    proficiency: string,
    proficiencyBonus: number
): number {

    const abilityModifier =
        getAbilityModifier(
            abilityScore
        );


    switch (
        proficiency
    ) {

        case "half":

            return (
                abilityModifier +
                Math.floor(
                    proficiencyBonus /
                    2
                )
            );


        case "proficient":

            return (
                abilityModifier +
                proficiencyBonus
            );


        case "expertise":

            return (
                abilityModifier +
                proficiencyBonus *
                2
            );


        default:

            return abilityModifier;

    }

}


function getPrimaryLevel(
    pcs: RawPCSData
): number {

    let primary =
        1;


    for (
        const current
        of pcs.classes ??
        []
    ) {

        const level =
            Number(
                current.level ??
                0
            );


        if (
            level >
            primary
        ) {

            primary =
                level;

        }

    }


    return primary;

}


function getTotalLevel(
    pcs: RawPCSData
): number {

    return (
        pcs.classes ??
        []
    ).reduce(
        (
            total,
            current
        ) =>
            total +
            Number(
                current.level ??
                0
            ),
        0
    );

}


/*
 * Matches the current PCSRenderer proficiency bonus behavior:
 * proficiency is based on the primary class level.
 *
 * If you later switch the PCS itself to total-level PB, this
 * is the one centralized roller function to change.
 */
function getProficiencyBonus(
    level: number
): number {

    if (
        level >=
        17
    ) {

        return 6;

    }


    if (
        level >=
        13
    ) {

        return 5;

    }


    if (
        level >=
        9
    ) {

        return 4;

    }


    if (
        level >=
        5
    ) {

        return 3;

    }


    return 2;

}


// ============================================================
// General helpers
// ============================================================

function normalizeKey(
    value: string
): string {

    return value
        .toLowerCase()
        .replace(
            /[\s_-]+/g,
            ""
        );

}


function findNumericRecordValue(
    record:
        Record<
            string,
            number
        > |
        undefined,
    keys: string[]
): number |
    null {

    if (!record) {

        return null;

    }


    const normalizedTargets =
        new Set(
            keys.map(
                normalizeKey
            )
        );


    for (
        const [
            key,
            value,
        ]
        of Object.entries(
            record
        )
    ) {

        if (
            normalizedTargets.has(
                normalizeKey(
                    key
                )
            ) &&
            typeof value ===
            "number" &&
            Number.isFinite(
                value
            )
        ) {

            return value;

        }

    }


    return null;

}


function getPCSName(
    pcs: RawPCSData,
    path?: string
): string |
    undefined {

    const overviewName =
        pcs.overview
            ?.name
            ?.trim();


    if (
        overviewName
    ) {

        return overviewName;

    }


    const fileName =
        path
            ?.split(
                /[\\/]/
            )
            .pop()
            ?.replace(
                /\.pcs$/i,
                ""
            );


    return (
        fileName ||
        undefined
    );

}


function humanizeIdentifier(
    value: string
): string {

    return value
        .replace(
            /([a-z])([A-Z])/g,
            "$1 $2"
        )
        .replace(
            /[_-]+/g,
            " "
        )
        .replace(
            /\b\w/g,
            letter =>
                letter.toUpperCase()
        );

}
