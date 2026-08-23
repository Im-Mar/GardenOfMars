import type { TagCategory } from "./types";


const PROPERTY_KEYS =
    new Set([
        "range",
        "weight",
        "versatile",
        "dmgtype",
        "category",
        "uses",
        "attunementmax",
        "concentration",
        "ritual",
        "twohanded",
        "finesse",
        "heavy",
        "light",
        "equipped",
        "retain",
    ]);


const EFFECT_KEYS =
    new Set([
        "bonus",
        "profadd",
        "profexpertise",
        "profhalf",
        "choice",

        // Persistent source-effect layer.
        "abilitybonus",
        "abilitybonusbytier",
        "skillbonus",
        "skillbonusbytier",
        "savebonus",
        "savebonusbytier",
        "speed",
        "speedbonus",
        "movementmode",
        "acbase",
        "hpbonusperlevel",
        "size",
        "language",
        "sense",
        "resistance",
        "immunity",
    ]);


const ACTION_KEYS =
    new Set([
        "atk",
        "dmg",
        "action",
        "bonusaction",
        "reaction",
        "movement",
        "objectinteraction",
        "cost",

        // Runtime state layer.
        "state",
        "clearstate",
    ]);


const RULE_KEYS =
    new Set([
        "recharge",
        "requires",
        "profreq",
        "when",
        "grant",
        "resource",
        "max",
        "min",
        "until",
        "trigger",

        // Runtime state metadata.
        "duration",

        // Persist a source effect after its source is removed.
        "retain",

        // An ancestry-tree parent is structural by default. This marker
        // explicitly allows a tag to apply through every descendant lineage.
        "ancestrywide",
    ]);


const BOOLEAN_KEYS =
    new Set([
        "concentration",
        "ritual",
        "twohanded",
        "finesse",
        "heavy",
        "light",
        "equipped",

        // Retained source effects are a real boolean mechanic.
        "retain",

        // Explicit inherited ancestry/lineage-parent mechanic.
        "ancestrywide",
    ]);


export function normalizeTagKey(
    key: string
): string {

    return key
        .replace(
            /\\:/g,
            ":"
        )
        .trim()
        .toLowerCase()
        .replace(
            /[\s_-]+/g,
            ""
        );

}


export function getTagCategory(
    key: string
): TagCategory {

    const normalized =
        normalizeTagKey(
            key
        );


    if (
        PROPERTY_KEYS.has(
            normalized
        )
    ) {

        return "property";

    }


    if (
        EFFECT_KEYS.has(
            normalized
        )
    ) {

        return "effect";

    }


    if (
        ACTION_KEYS.has(
            normalized
        )
    ) {

        return "action";

    }


    if (
        RULE_KEYS.has(
            normalized
        )
    ) {

        return "rule";

    }


    return "unknown";

}


export function isKnownTagKey(
    key: string
): boolean {

    return (
        getTagCategory(
            key
        ) !==
        "unknown"
    );

}


export function isBooleanTagKey(
    key: string
): boolean {

    return BOOLEAN_KEYS.has(
        normalizeTagKey(
            key
        )
    );

}
