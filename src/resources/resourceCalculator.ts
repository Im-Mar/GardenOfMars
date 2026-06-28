import {
    getClassResources
} from "./classResources";
import { classHitDice } from "./hitDice";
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

export function resourceCalculator(
    pcsData: any
): CharacterResource[] {
function getModifier(
    score: number
) {

    return Math.floor(
        (score - 10) / 2
    );

}

function getProficiencyBonus(
    level: number
) {

    if (level >= 17) return 6;
    if (level >= 13) return 5;
    if (level >= 9) return 4;
    if (level >= 5) return 3;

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

    switch (proficiency) {

        case "half":
            return abilityMod + Math.floor(pb / 2);

        case "proficient":
            return abilityMod + pb;

        case "expertise":
            return abilityMod + pb * 2;

        default:
            return abilityMod;

    }

}
    //--------------------------------
    // Loading protection
    //--------------------------------

    if (!pcsData) {

        return [];

    }

    const classes =
        pcsData.classes || [];

    const resources =
        pcsData.resources || {};

    
    const result: CharacterResource[] = [];




//----------------------------
// Determine Primary Class
//----------------------------

const primaryClass =

    [...classes]

        .sort(

            (a, b) => {

                const levelDifference =
                    (b.level || 0) -
                    (a.level || 0);

                if (
                    levelDifference !== 0
                ) {

                    return levelDifference;

                }

                const hitDieA =
                    classHitDice[
                        a.name.toLowerCase()
                    ] ?? 0;

                const hitDieB =
                    classHitDice[
                        b.name.toLowerCase()
                    ] ?? 0;

                return hitDieB - hitDieA;

            }

        )[0];

//----------------------------
// Calculate HP
//----------------------------
const maxHpSkill = getSkillModifier(

    pcsData.stats?.con ?? 10,

    pcsData.skills?.maxHp?.proficiency ?? "none",

    primaryClass?.level ?? 1

);
const hitDie =

    classHitDice[
        primaryClass?.name?.toLowerCase()
    ] ?? 6;

const maximumHP =

    Math.max(

        1,

        (primaryClass?.level ?? 1)

        *

        (hitDie + maxHpSkill)

    );
    //--------------------------------
    // Hit Points
    //--------------------------------

    result.push({

        id: "hp",

        label: "HP",

        current:
            resources.hp ??
            maximumHP,

        maximum:
            maximumHP,

        editable: true,

        restoresOn:
            "long",

        source:
            "Character",

        color:
            "#cc4444"

    });

    //--------------------------------
    // Temporary HP
    //--------------------------------

    result.push({

        id: "tempHp",

        label: "Temp HP",

        current:
            resources.tempHp ?? 0,

        maximum:
            9999,

        editable: true,

        restoresOn:
            "none",

        source:
            "Effects",

        color:
            "#4aa3ff"

    });

    //--------------------------------
    // Class Resources
    //--------------------------------

    for (const cls of classes) {

        result.push(

            ...getClassResources(

                cls,

                resources

            )

        );

    }

    //--------------------------------
    // Finished
    //--------------------------------

    return result;

}