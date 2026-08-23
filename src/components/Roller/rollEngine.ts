import type {
    PerformRollOptions,
    RollGroup,
    RollOptions,
    RollResult,
} from "./types";


function rollDie(
    sides: number
): number {

    return (
        Math.floor(
            Math.random() * sides
        ) + 1
    );

}


function parseDice(
    dice: string
): {
    amount: number;
    sides: number;
} {

    const match =
        dice
            .trim()
            .match(
                /^(\d*)d(\d+)$/i
            );

    if (!match) {

        throw new Error(
            `Invalid dice expression: ${dice}`
        );

    }


    const amount =
        Number(
            match[1] ||
            1
        );

    const sides =
        Number(
            match[2]
        );


    if (
        !Number.isInteger(amount) ||
        amount < 1
    ) {

        throw new Error(
            `Dice amount must be at least 1: ${dice}`
        );

    }


    if (
        !Number.isInteger(sides) ||
        sides < 1
    ) {

        throw new Error(
            `Dice sides must be at least 1: ${dice}`
        );

    }


    return {
        amount,
        sides,
    };

}


function normalizeOptions(
    options: RollOptions
): PerformRollOptions {

    const dice =
        options.dice ??
        "d20";

    const parsedDice =
        parseDice(
            dice
        );


    const amount =
        options.amount ??
        parsedDice.amount;


    if (
        !Number.isInteger(amount) ||
        amount < 1
    ) {

        throw new Error(
            `Roll amount must be at least 1: ${amount}`
        );

    }


    const modifier =
        options.modifier ??
        0;


    return {

        dice,

        amount,

        modifier,

        baseModifier:
            options.baseModifier ??
            modifier,

        expressionModifier:
            options.expressionModifier ??
            0,

        modifierExpression:
            options.modifierExpression,

        resolvedModifierExpression:
            options.resolvedModifierExpression,

        resolvedVariables:
            options.resolvedVariables,

        mode:
            options.mode ??
            "normal",

        purpose:
            options.purpose,

        movementSpeed:
            options.movementSpeed,

        pcId:
            options.pcId,

        pcName:
            options.pcName,

        pcPath:
            options.pcPath,

        skill:
            options.skill,

        label:
            options.label,

    };

}


export function performRoll(
    options: RollOptions
): RollResult {

    const normalized =
        normalizeOptions(
            options
        );

    const parsedDice =
        parseDice(
            normalized.dice
        );


    // ========================================================
    // Raw Rolls + Selection Groups
    // ========================================================

    const rolls: number[] = [];

    const groups: RollGroup[] = [];


    for (
        let index = 0;
        index < normalized.amount;
        index += 1
    ) {

        const first =
            rollDie(
                parsedDice.sides
            );


        // ----------------------------------------------------
        // Normal
        // ----------------------------------------------------

        if (
            normalized.mode ===
            "normal"
        ) {

            rolls.push(
                first
            );

            groups.push({
                rolls: [
                    first,
                ],

                selected:
                    first,
            });

            continue;

        }


        // ----------------------------------------------------
        // Advantage / Disadvantage
        //
        // Each requested die gets its own pair.
        // ----------------------------------------------------

        const second =
            rollDie(
                parsedDice.sides
            );


        rolls.push(
            first,
            second
        );


        const selected =
            normalized.mode ===
            "advantage"

                ? Math.max(
                    first,
                    second
                )

                : Math.min(
                    first,
                    second
                );


        groups.push({
            rolls: [
                first,
                second,
            ],

            selected,
        });

    }


    // ========================================================
    // Selected Roll Total
    // ========================================================

    const selectedRoll =
        groups.reduce(
            (
                total,
                group
            ) =>
                total +
                group.selected,
            0
        );


    // ========================================================
    // Total
    // ========================================================

    const total =
        selectedRoll +
        normalized.modifier;


    // ========================================================
    // Result
    // ========================================================

    return {

        id:
            crypto.randomUUID(),

        dice:
            normalized.dice,

        rolls,

        groups,

        roll:
            selectedRoll,

        modifier:
            normalized.modifier,

        baseModifier:
            normalized.baseModifier,

        expressionModifier:
            normalized.expressionModifier,

        modifierExpression:
            normalized.modifierExpression,

        resolvedModifierExpression:
            normalized.resolvedModifierExpression,

        resolvedVariables:
            normalized.resolvedVariables,

        total,

        mode:
            normalized.mode,

        purpose:
            normalized.purpose,

        movementSpeed:
            normalized.movementSpeed,

        timestamp:
            Date.now(),

        pcId:
            normalized.pcId,

        pcName:
            normalized.pcName,

        pcPath:
            normalized.pcPath,

        skill:
            normalized.skill,

        label:
            normalized.label,

    };

}
