import type {
    RollResolvedVariable,
} from "./types";


// ============================================================
// Types
// ============================================================

export type ExpressionVariableValue = {
    value: number;

    label: string;
};


export type ExpressionVariableResolver = (
    identifier: string
) => ExpressionVariableValue;


export type ExpressionResult = {
    value: number;

    display: string;

    variables: RollResolvedVariable[];
};


type Token =
    | {
        type: "number";

        value: number;
    }
    | {
        type: "identifier";

        value: string;
    }
    | {
        type: "operator";

        value:
            | "+"
            | "-"
            | "*"
            | "/";
    }
    | {
        type:
            | "leftParen"
            | "rightParen";
    };


type AstNode =
    | {
        type: "number";

        value: number;
    }
    | {
        type: "identifier";

        value: string;
    }
    | {
        type: "unary";

        operator:
            | "+"
            | "-";

        value: AstNode;
    }
    | {
        type: "binary";

        operator:
            | "+"
            | "-"
            | "*"
            | "/";

        left: AstNode;

        right: AstNode;
    };


type EvaluatedNode = {
    value: number;

    display: string;

    variables: RollResolvedVariable[];
};


// ============================================================
// Public helpers
// ============================================================

export function getExpressionIdentifiers(
    expression?: string
): string[] {

    if (
        !expression?.trim()
    ) {

        return [];

    }


    /*
     * Whitespace is ignored by the expression language.
     *
     * This means:
     *   "Animal Handling"
     *
     * can resolve the same way as:
     *   "AnimalHandling"
     */
    const compact =
        expression.replace(
            /\s+/g,
            ""
        );


    return Array.from(
        compact.matchAll(
            /[A-Za-z_][A-Za-z0-9_]*/g
        )
    ).map(
        match =>
            match[0]
    );

}


export function expressionNeedsPCS(
    expression?: string
): boolean {

    return (
        getExpressionIdentifiers(
            expression
        ).length > 0
    );

}


export function evaluateRollExpression(
    expression: string,
    resolveVariable?:
        ExpressionVariableResolver
): ExpressionResult {

    const trimmed =
        expression.trim();


    if (!trimmed) {

        return {
            value: 0,

            display: "0",

            variables: [],
        };

    }


    const tokens =
        tokenize(
            trimmed
        );


    const parser =
        new ExpressionParser(
            tokens
        );


    const ast =
        parser.parse();


    const evaluated =
        evaluateNode(
            ast,
            resolveVariable
        );


    return {
        value:
            evaluated.value,

        display:
            stripOuterParentheses(
                evaluated.display
            ),

        variables:
            evaluated.variables,
    };

}


// ============================================================
// Tokenizer
// ============================================================

function tokenize(
    expression: string
): Token[] {

    const source =
        expression.replace(
            /\s+/g,
            ""
        );


    const tokens: Token[] = [];

    let index = 0;


    while (
        index <
        source.length
    ) {

        const char =
            source[index];


        if (
            char >= "0" &&
            char <= "9" ||
            char === "."
        ) {

            let end =
                index + 1;


            while (
                end <
                source.length &&
                (
                    source[end] >= "0" &&
                    source[end] <= "9" ||
                    source[end] === "."
                )
            ) {

                end += 1;

            }


            const raw =
                source.slice(
                    index,
                    end
                );

            const value =
                Number(
                    raw
                );


            if (
                !Number.isFinite(
                    value
                )
            ) {

                throw new Error(
                    `Invalid number in modifier expression: ${raw}`
                );

            }


            tokens.push({
                type:
                    "number",

                value,
            });

            index =
                end;

            continue;

        }


        if (
            /[A-Za-z_]/.test(
                char
            )
        ) {

            let end =
                index + 1;


            while (
                end <
                source.length &&
                /[A-Za-z0-9_]/.test(
                    source[end]
                )
            ) {

                end += 1;

            }


            tokens.push({
                type:
                    "identifier",

                value:
                    source.slice(
                        index,
                        end
                    ),
            });

            index =
                end;

            continue;

        }


        if (
            char === "+" ||
            char === "-" ||
            char === "*" ||
            char === "/"
        ) {

            tokens.push({
                type:
                    "operator",

                value:
                    char,
            });

            index +=
                1;

            continue;

        }


        if (
            char === "("
        ) {

            tokens.push({
                type:
                    "leftParen",
            });

            index +=
                1;

            continue;

        }


        if (
            char === ")"
        ) {

            tokens.push({
                type:
                    "rightParen",
            });

            index +=
                1;

            continue;

        }


        throw new Error(
            `Unsupported character "${char}" in modifier expression.`
        );

    }


    if (
        tokens.length ===
        0
    ) {

        throw new Error(
            "Modifier expression is empty."
        );

    }


    return tokens;

}


// ============================================================
// Parser
// ============================================================

class ExpressionParser {

    private index =
        0;


    private readonly tokens:
        Token[];


    constructor(
        tokens:
            Token[]
    ) {

        this.tokens =
            tokens;

    }


    parse(): AstNode {

        const expression =
            this.parseAdditive();


        if (
            this.index <
            this.tokens.length
        ) {

            throw new Error(
                "Unexpected token at the end of modifier expression."
            );

        }


        return expression;

    }


    private parseAdditive():
        AstNode {

        let node =
            this.parseMultiplicative();


        while (
            this.matchOperator(
                "+",
                "-"
            )
        ) {

            const operator =
                this.previousOperator();

            const right =
                this.parseMultiplicative();


            node = {
                type:
                    "binary",

                operator,

                left:
                    node,

                right,
            };

        }


        return node;

    }


    private parseMultiplicative():
        AstNode {

        let node =
            this.parseUnary();


        while (
            this.matchOperator(
                "*",
                "/"
            )
        ) {

            const operator =
                this.previousOperator();

            const right =
                this.parseUnary();


            node = {
                type:
                    "binary",

                operator,

                left:
                    node,

                right,
            };

        }


        return node;

    }


    private parseUnary():
        AstNode {

        if (
            this.matchOperator(
                "+",
                "-"
            )
        ) {

            const operator =
                this.previousOperator() as
                    | "+"
                    | "-";

            return {
                type:
                    "unary",

                operator,

                value:
                    this.parseUnary(),
            };

        }


        return this.parsePrimary();

    }


    private parsePrimary():
        AstNode {

        const token =
            this.tokens[
                this.index
            ];


        if (!token) {

            throw new Error(
                "Unexpected end of modifier expression."
            );

        }


        if (
            token.type ===
            "number"
        ) {

            this.index +=
                1;

            return {
                type:
                    "number",

                value:
                    token.value,
            };

        }


        if (
            token.type ===
            "identifier"
        ) {

            this.index +=
                1;

            return {
                type:
                    "identifier",

                value:
                    token.value,
            };

        }


        if (
            token.type ===
            "leftParen"
        ) {

            this.index +=
                1;

            const inner =
                this.parseAdditive();

            const closing =
                this.tokens[
                    this.index
                ];


            if (
                !closing ||
                closing.type !==
                "rightParen"
            ) {

                throw new Error(
                    "Missing closing parenthesis in modifier expression."
                );

            }


            this.index +=
                1;

            return inner;

        }


        throw new Error(
            "Expected a number, PCS variable, or parenthesized expression."
        );

    }


    private matchOperator(
        ...operators:
            Array<
                "+" |
                "-" |
                "*" |
                "/"
            >
    ): boolean {

        const token =
            this.tokens[
                this.index
            ];


        if (
            !token ||
            token.type !==
            "operator" ||
            !operators.includes(
                token.value
            )
        ) {

            return false;

        }


        this.index +=
            1;

        return true;

    }


    private previousOperator():
        "+" |
        "-" |
        "*" |
        "/" {

        const token =
            this.tokens[
                this.index -
                1
            ];


        if (
            !token ||
            token.type !==
            "operator"
        ) {

            throw new Error(
                "Internal expression parser error."
            );

        }


        return token.value;

    }

}


// ============================================================
// Evaluator
// ============================================================

function evaluateNode(
    node: AstNode,
    resolveVariable?:
        ExpressionVariableResolver
): EvaluatedNode {

    switch (
        node.type
    ) {

        case "number":

            return {
                value:
                    node.value,

                display:
                    formatNumber(
                        node.value
                    ),

                variables:
                    [],
            };


        case "identifier": {

            if (
                !resolveVariable
            ) {

                throw new Error(
                    `Modifier expression requires a PCS for variable "${node.value}".`
                );

            }


            const resolved =
                resolveVariable(
                    node.value
                );


            return {
                value:
                    resolved.value,

                display:
                    `${formatNumber(
                        resolved.value
                    )}(${
                        resolved.label
                    })`,

                variables: [
                    {
                        token:
                            node.value,

                        label:
                            resolved.label,

                        value:
                            resolved.value,
                    },
                ],
            };

        }


        case "unary": {

            const value =
                evaluateNode(
                    node.value,
                    resolveVariable
                );


            if (
                node.operator ===
                "+"
            ) {

                return value;

            }


            return {
                value:
                    -value.value,

                display:
                    `-(${value.display})`,

                variables:
                    value.variables,
            };

        }


        case "binary": {

            const left =
                evaluateNode(
                    node.left,
                    resolveVariable
                );

            const right =
                evaluateNode(
                    node.right,
                    resolveVariable
                );


            let value:
                number;


            switch (
                node.operator
            ) {

                case "+":
                    value =
                        left.value +
                        right.value;
                    break;

                case "-":
                    value =
                        left.value -
                        right.value;
                    break;

                case "*":
                    value =
                        left.value *
                        right.value;
                    break;

                case "/":

                    if (
                        right.value ===
                        0
                    ) {

                        throw new Error(
                            "Modifier expression cannot divide by zero."
                        );

                    }

                    value =
                        left.value /
                        right.value;
                    break;

            }


            if (
                !Number.isFinite(
                    value
                )
            ) {

                throw new Error(
                    "Modifier expression produced an invalid numeric result."
                );

            }


            return {
                value,

                display:
                    `(${left.display} ${node.operator} ${right.display})`,

                variables: [
                    ...left.variables,
                    ...right.variables,
                ],
            };

        }

    }

}


// ============================================================
// Formatting
// ============================================================

function formatNumber(
    value: number
): string {

    if (
        Number.isInteger(
            value
        )
    ) {

        return String(
            value
        );

    }


    return String(
        Number(
            value.toFixed(
                4
            )
        )
    );

}


function stripOuterParentheses(
    value: string
): string {

    if (
        value.startsWith(
            "("
        ) &&
        value.endsWith(
            ")"
        )
    ) {

        return value.slice(
            1,
            -1
        );

    }


    return value;

}
