export type ParsedTag = {
    name: string;
    values: string[];
};


/*
 * Values available to tag expressions.
 *
 * Example:
 *
 * <usespb+1-con>
 *
 * with:
 *
 * {
 *     pb: 3,
 *     con: 2
 * }
 *
 * evaluates to 2.
 */
export type ExpressionContext = {
    [key: string]: number;
};


/*
 * Expression variables recognized by the parser.
 *
 * These allow tags such as:
 *
 * <usespb>
 * <useswis>
 * <bonusACcon>
 * <tempHPpb+con>
 */
const EXPRESSION_VARIABLES = new Set([
    // Ability modifiers
    "str",
    "dex",
    "con",
    "int",
    "wis",
    "cha",

    // Ability scores
    "strscore",
    "dexscore",
    "conscore",
    "intscore",
    "wisscore",
    "chascore",

    // Saving throws
    "strsave",
    "dexsave",
    "consave",
    "intsave",
    "wissave",
    "chasave",

    // Character
    "pb",
    "characterlevel",
    "level",
    "hp",
    "maxhp",
    "temphp",
    "spellpoints",
    "ki",
    "rage",
    "sorcerypoints",
    "divinepower",

    // Wallet
    "cp",
    "sp",
    "gp",
    "pp",

    // Inventory
    "inventoryweight",
    "carrycap",
]);


/*
 * Supported expression functions.
 */
const EXPRESSION_FUNCTIONS = new Set([
    "max",
    "min",
    "floor",
    "ceil",
    "abs",
]);


/*
 * Determine whether a string can be interpreted
 * as the beginning of an expression.
 *
 * This is intentionally independent of an actual
 * ExpressionContext because parsing should not
 * require character data.
 */
function isExpression(
    value: string
): boolean {

    const expression =
        value
            .trim()
            .toLowerCase();

    if (!expression) {
        return false;
    }


    /*
     * The expression may contain:
     *
     * numbers
     * operators
     * parentheses
     * commas
     * supported variables
     * supported functions
     */
    if (
        !/^[0-9a-z_+\-*/().,\s]+$/.test(
            expression
        )
    ) {
        return false;
    }


    /*
     * Find identifiers contained in
     * the potential expression.
     */
    const identifiers =
        expression.match(
            /[a-z][a-z0-9_]*/g
        ) ?? [];


    for (
        const identifier
        of identifiers
    ) {

        if (
            EXPRESSION_FUNCTIONS.has(
                identifier
            )
        ) {
            continue;
        }

        if (
            EXPRESSION_VARIABLES.has(
                identifier
            )
        ) {
            continue;
        }

        return false;

    }


    /*
     * An expression must contain either:
     *
     * - a number
     * - an operator
     * - a recognized variable
     * - a recognized function
     *
     * This prevents ordinary words such as
     * "concentration" from becoming expressions.
     */
    return (
        /\d/.test(expression) ||
        /[+\-*/().,]/.test(expression) ||
        identifiers.some(
            identifier =>
                EXPRESSION_VARIABLES.has(
                    identifier
                ) ||
                EXPRESSION_FUNCTIONS.has(
                    identifier
                )
        )
    );

}


/*
 * Split a compact numeric tag into its
 * name and expression.
 *
 * Examples:
 *
 * range60
 * → ["range", "60"]
 *
 * usespb
 * → ["uses", "pb"]
 *
 * bonusACcon
 * → ["bonusAC", "con"]
 *
 * tempHPpb+con
 * → ["tempHP", "pb+con"]
 *
 * concentration
 * → null
 */
function splitExpressionTag(
    inner: string
): {
    name: string;
    expression: string;
} | null {

    /*
     * Try every possible boundary.
     *
     * We want the earliest boundary that gives
     * us a valid expression.
     */
    for (
        let index = 1;
        index < inner.length;
        index++
    ) {

        const name =
            inner
                .slice(0, index)
                .trim();

        const expression =
            inner
                .slice(index)
                .trim();


        if (
            !name ||
            !expression
        ) {
            continue;
        }


        if (
            isExpression(expression)
        ) {

            return {
                name,
                expression,
            };

        }

    }


    return null;

}


/*
 * Parse a single Garden of Mars tag.
 *
 * Examples:
 *
 * <concentration>
 * <range60>
 * <uses5>
 * <usespb+1-con>
 * <languages|common|aquan>
 */
export function parseTag(
    rawTag: string
): ParsedTag | null {

    const trimmed =
        rawTag.trim();


    if (
        !trimmed.startsWith("<") ||
        !trimmed.endsWith(">")
    ) {
        return null;
    }


    const inner =
        trimmed
            .slice(1, -1)
            .trim();


    if (!inner) {
        return null;
    }


    /*
     * Collection / multi-value tags use
     * explicit | separators.
     *
     * These should always be parsed normally.
     *
     * Example:
     *
     * <languages|common|aquan>
     */
    if (
        inner.includes("|")
    ) {

        const parts =
            inner.split("|");


        const name =
            parts
                .shift()
                ?.trim()
                .toLowerCase();


        if (!name) {
            return null;
        }


        return {
            name,
            values:
                parts.map(
                    value =>
                        value
                            .trim()
                            .toLowerCase()
                ),
        };

    }


    /*
     * Single-value tags may use the compact
     * expression syntax.
     *
     * Example:
     *
     * <range60>
     * <usespb>
     * <bonusACcon>
     */
    const expressionTag =
        splitExpressionTag(
            inner
        );


    if (expressionTag) {

        return {
            name:
                expressionTag.name
                    .toLowerCase(),

            values: [
                expressionTag.expression
                    .toLowerCase(),
            ],
        };

    }


    /*
     * Otherwise this is a boolean tag.
     *
     * Example:
     *
     * <concentration>
     */
    return {
        name:
            inner.toLowerCase(),

        values: [],
    };

}


/*
 * Find every Garden of Mars tag
 * contained within a piece of text.
 */
export function parseTags(
    content: string
): ParsedTag[] {

    const matches =
        content.match(
            /<[^<>]+>/g
        );


    if (!matches) {
        return [];
    }


    return matches
        .map(parseTag)
        .filter(
            (
                tag
            ): tag is ParsedTag =>
                tag !== null
        );

}


/*
 * Determine whether a value is
 * formatted as a Garden of Mars tag.
 */
export function isTag(
    value: string
): boolean {

    return /^<[^<>]+>$/.test(
        value.trim()
    );

}


/*
 * Evaluate a Garden of Mars
 * numeric expression.
 *
 * Supported:
 *
 * +  -  *  /
 * ()
 * max()
 * min()
 * floor()
 * ceil()
 * abs()
 *
 * Variables come from ExpressionContext.
 */
export function evaluateExpression(
    expression: string,
    context: ExpressionContext
): number | null {

    let normalized =
        expression
            .trim()
            .toLowerCase();


    if (!normalized) {
        return null;
    }


    /*
     * Replace supported variables
     * with their numeric values.
     */
    const variablePattern =
        /\b[a-z][a-z0-9]*\b/g;


    normalized =
        normalized.replace(
            variablePattern,
            (variable) => {

                /*
                 * Function names are handled
                 * separately below.
                 */
                if (
                    EXPRESSION_FUNCTIONS.has(
                        variable
                    )
                ) {

                    return variable;

                }


                const value =
                    context[variable];


                if (
                    typeof value !== "number" ||
                    !Number.isFinite(value)
                ) {

                    throw new Error(
                        `Unknown expression variable: ${variable}`
                    );

                }


                return String(value);

            }
        );


    /*
     * Only allow the operators and
     * functions defined by the tag standard.
     */
    if (
        !/^[0-9+\-*/().,\s_a-z]+$/.test(
            normalized
        )
    ) {

        return null;

    }


    try {

        const calculate =
            new Function(
                "max",
                "min",
                "floor",
                "ceil",
                "abs",
                `"use strict"; return (${normalized});`
            );


        const result =
            calculate(
                Math.max,
                Math.min,
                Math.floor,
                Math.ceil,
                Math.abs
            );


        if (
            typeof result !== "number" ||
            !Number.isFinite(result)
        ) {

            return null;

        }


        return result;

    }

    catch {

        return null;

    }

}