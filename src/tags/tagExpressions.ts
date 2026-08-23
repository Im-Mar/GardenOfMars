import {
    getExpressionIdentifiers,
} from "../components/Roller/rollExpression";

import {
    resolveModifierExpression,
} from "../components/Roller/pcsRollVariables";

import type {
    TagRollKind,
    TagRollPlan,
} from "./types";


const VARIABLE_LABELS:
    Record<string, string> = {
    str: "Strength Modifier",
    strength: "Strength Modifier",
    dex: "Dexterity Modifier",
    dexterity: "Dexterity Modifier",
    con: "Constitution Modifier",
    constitution: "Constitution Modifier",
    int: "Intelligence Modifier",
    intelligence: "Intelligence Modifier",
    wis: "Wisdom Modifier",
    wisdom: "Wisdom Modifier",
    cha: "Charisma Modifier",
    charisma: "Charisma Modifier",
    pb: "Proficiency Bonus",
    plvl: "Primary Level",
    tlvl: "Total Level",
    hp: "Current Health",
    maxhp: "Maximum Health",
    sp: "Spell Points",
    ki: "Ki",
    strscore: "Strength Score",
    dexscore: "Dexterity Score",
    conscore: "Constitution Score",
    intscore: "Intelligence Score",
    wisscore: "Wisdom Score",
    chascore: "Charisma Score",
    strst: "Strength Save",
    dexst: "Dexterity Save",
    const: "Constitution Save",
    intst: "Intelligence Save",
    wisst: "Wisdom Save",
    chast: "Charisma Save",
};

function findDiceTokens(
    expression: string
): RegExpMatchArray[] {
    return [
        ...expression.matchAll(
            /\b(\d*)d(\d+)\b/gi
        ),
    ];
}

function removeLeadingDice(
    expression: string,
    match: RegExpMatchArray
): string {
    const index = match.index ?? -1;

    if (index !== 0) {
        throw new Error(
            "Tag dice expressions currently require the dice term to appear first."
        );
    }

    const token = match[0];

    let rest = expression
        .slice(token.length)
        .trim();

    if (rest.startsWith("+")) {
        rest = rest.slice(1).trim();
    }

    return rest;
}

export function planTagRoll(
    rawExpression: string,
    kind: TagRollKind
): TagRollPlan {
    const expression = rawExpression
        .trim()
        .replace(/\s+/g, "");

    if (!expression) {
        throw new Error(
            `${kind === "attack" ? "Atk" : "Dmg"} requires an expression.`
        );
    }

    const diceTokens = findDiceTokens(expression);

    if (diceTokens.length > 1) {
        throw new Error(
            `Multiple separate dice terms are not supported in one ${kind} expression yet: ${rawExpression}`
        );
    }

    if (diceTokens.length === 1) {
        const match = diceTokens[0];
        const modifierExpression =
            removeLeadingDice(expression, match);

        return {
            kind,
            rawExpression,
            dice: match[0].toLowerCase(),
            modifierExpression:
                modifierExpression || undefined,
            implicitD20: false,
            constantOnly: false,
        };
    }

    if (kind === "damage") {
        return {
            kind,
            rawExpression,
            modifierExpression: expression,
            implicitD20: false,
            constantOnly: true,
        };
    }

    if (/^\d/.test(expression)) {
        return {
            kind,
            rawExpression,
            modifierExpression: expression,
            implicitD20: false,
            constantOnly: true,
        };
    }

    return {
        kind,
        rawExpression,
        dice: "d20",
        modifierExpression: expression,
        implicitD20: true,
        constantOnly: false,
    };
}

export function rollPlanNeedsPCS(
    plan: TagRollPlan
): boolean {
    if (!plan.modifierExpression) {
        return false;
    }

    return (
        getExpressionIdentifiers(
            plan.modifierExpression
        ).length > 0
    );
}

function normalizeVariableKey(
    token: string
): string {
    return token
        .toLowerCase()
        .replace(/[\s_-]+/g, "");
}

export function describeScalarExpression(
    expression: string
): string {
    return expression.replace(
        /[A-Za-z_][A-Za-z0-9_\s]*/g,
        token => {
            const normalized =
                normalizeVariableKey(token);

            return (
                VARIABLE_LABELS[normalized] ??
                token.trim()
            );
        }
    );
}

export function describeRollPlan(
    plan: TagRollPlan
): string {
    const parts: string[] = [];

    if (plan.dice) {
        parts.push(plan.dice.toUpperCase());
    }

    if (plan.modifierExpression) {
        const scalar =
            describeScalarExpression(
                plan.modifierExpression
            );

        if (
            parts.length > 0 &&
            !scalar.startsWith("-")
        ) {
            parts.push(`+ ${scalar}`);
        }
        else {
            parts.push(scalar);
        }
    }

    return parts.join(" ");
}

export async function previewRollPlan(
    plan: TagRollPlan,
    pcData: unknown,
    pcPath?: string
): Promise<string> {
    if (!plan.modifierExpression) {
        return plan.dice?.toUpperCase() ?? "0";
    }

    const resolved =
        await resolveModifierExpression({
            expression: plan.modifierExpression,
            pcData,
            pcPath,
        });

    const value = resolved?.value ?? 0;

    if (!plan.dice) {
        return String(value);
    }

    if (value === 0) {
        return plan.dice.toUpperCase();
    }

    return (
        plan.dice.toUpperCase() +
        (
            value > 0
                ? `+${value}`
                : `${value}`
        )
    );
}

export async function evaluateTagCondition(
    expression: string,
    pcData: unknown,
    pcPath?: string
): Promise<boolean> {
    const trimmed = expression.trim();

    const comparison = trimmed.match(
        /^(.*?)\s*(>=|<=|==|!=|>|<)\s*(.*?)$/
    );

    if (!comparison) {
        throw new Error(
            `Unsupported condition "${expression}". Numeric comparisons such as WarlockLvl>=2 are supported in this version.`
        );
    }

    const left =
        await resolveModifierExpression({
            expression: comparison[1],
            pcData,
            pcPath,
        });

    const right =
        await resolveModifierExpression({
            expression: comparison[3],
            pcData,
            pcPath,
        });

    const leftValue = left?.value ?? 0;
    const rightValue = right?.value ?? 0;

    switch (comparison[2]) {
        case ">=":
            return leftValue >= rightValue;
        case "<=":
            return leftValue <= rightValue;
        case ">":
            return leftValue > rightValue;
        case "<":
            return leftValue < rightValue;
        case "==":
            return leftValue === rightValue;
        case "!=":
            return leftValue !== rightValue;
        default:
            return false;
    }
}
