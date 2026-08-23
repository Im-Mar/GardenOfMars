import {
    getTagCategory,
    isBooleanTagKey,
    isKnownTagKey,
    normalizeTagKey,
} from "./tagRegistry";

import type {
    ParsedTag,
    SelectionExpression,
    TagModifier,
} from "./types";

export function splitTopLevel(
    input: string,
    separator: string
): string[] {
    const result: string[] = [];
    let current = "";
    let depth = 0;

    for (let index = 0; index < input.length; index += 1) {
        const character = input[index];

        if (character === "(") {
            depth += 1;
            current += character;
            continue;
        }

        if (character === ")") {
            depth = Math.max(0, depth - 1);
            current += character;
            continue;
        }

        if (
            depth === 0 &&
            character === separator
        ) {
            result.push(current.trim());
            current = "";
            continue;
        }

        current += character;
    }

    if (current.trim()) {
        result.push(current.trim());
    }

    return result.filter(Boolean);
}

function splitModifier(
    segment: string
): {
    key: string;
    value?: string;
} {
    let depth = 0;

    for (let index = 0; index < segment.length; index += 1) {
        const character = segment[index];

        if (character === "(") {
            depth += 1;
            continue;
        }

        if (character === ")") {
            depth = Math.max(0, depth - 1);
            continue;
        }

        if (
            character !== ":" ||
            depth !== 0
        ) {
            continue;
        }

        const escaped =
            index > 0 &&
            segment[index - 1] === "\\";

        if (escaped) {
            continue;
        }

        return {
            key: segment
                .slice(0, index)
                .replace(/\\:/g, ":")
                .trim(),
            value: segment
                .slice(index + 1)
                .replace(/\\:/g, ":")
                .trim(),
        };
    }

    return {
        key: segment
            .replace(/\\:/g, ":")
            .trim(),
    };
}

export function parseTag(
    rawInput: string
): ParsedTag {
    const raw = rawInput
        .trim()
        .replace(/^<|>$/g, "")
        .trim();

    const segments = splitTopLevel(raw, ",");
    const modifiers: TagModifier[] = [];
    const references: string[] = [];
    const warnings: string[] = [];
    let subject: string | undefined;

    segments.forEach((segment, index) => {
        const split = splitModifier(segment);
        const normalizedKey = normalizeTagKey(split.key);
        const known = isKnownTagKey(normalizedKey);
        const booleanKnown =
            split.value === undefined &&
            isBooleanTagKey(normalizedKey);

        if (split.value !== undefined && known) {
            modifiers.push({
                key: normalizedKey,
                rawKey: split.key,
                value: split.value,
                raw: segment,
                category: getTagCategory(normalizedKey),
                known: true,
                index,
            });
            return;
        }

        if (booleanKnown) {
            modifiers.push({
                key: normalizedKey,
                rawKey: split.key,
                raw: segment,
                category: getTagCategory(normalizedKey),
                known: true,
                index,
            });
            return;
        }

        if (
            subject === undefined &&
            modifiers.length === 0
        ) {
            subject = segment;
            return;
        }

        if (split.value === undefined) {

            /*
             * Free-form descriptive rule text may legitimately contain
             * commas. `splitTopLevel()` cannot know that a comma belongs
             * to a modifier value rather than beginning a new modifier.
             *
             * Continue text-valued rule modifiers here instead of turning
             * fragments such as "d8 at Bard 5" into false vault refs.
             *
             * This does NOT change normal bare-reference behavior:
             * <Atk:STR, Athgir> still resolves Athgir as a reference
             * because Atk is not a free-text continuation key.
             */
            const previous =
                modifiers[
                    modifiers.length -
                    1
                ];


            const textContinuationKeys =
                new Set([
                    "grant",
                    "trigger",
                    "until",
                    "duration",
                ]);


            if (
                previous &&
                previous.value !==
                    undefined &&
                textContinuationKeys.has(
                    previous.key
                )
            ) {

                previous.value =
                    `${previous.value}, ${segment}`;

                previous.raw =
                    `${previous.raw}, ${segment}`;

                return;

            }


            references.push(segment);
            return;
        }

        modifiers.push({
            key: normalizedKey,
            rawKey: split.key,
            value: split.value,
            raw: segment,
            category: "unknown",
            known: false,
            index,
        });
    });

    return {
        raw,
        subject,
        modifiers,
        references,
        warnings,
    };
}

export function parseSelectionExpression(
    value?: string
): SelectionExpression | null {
    if (!value) return null;

    const trimmed =
        value.trim();


    const childVaultMatch =
        trimmed.match(
            /^selvaultchildren(\d*)\s*\(([\s\S]*)\)$/i
        );


    if (childVaultMatch) {
        const count =
            childVaultMatch[1]
                ? Number(
                    childVaultMatch[1]
                )
                : 1;

        const folder =
            childVaultMatch[2]
                .trim();

        if (
            !Number.isInteger(
                count
            ) ||
            count < 1 ||
            !folder
        ) {
            return null;
        }

        return {
            count,
            mode:
                "vault",
            options: [],
            folder,
            scope:
                "children",
            extensions: [
                "md",
                "pdf",
            ],
        };
    }


    const docsVaultMatch =
        trimmed.match(
            /^selvaultdocs(\d*)\s*\(([\s\S]*)\)$/i
        );


    if (docsVaultMatch) {
        const count =
            docsVaultMatch[1]
                ? Number(
                    docsVaultMatch[1]
                )
                : 1;

        const folder =
            docsVaultMatch[2]
                .trim();

        if (
            !Number.isInteger(
                count
            ) ||
            count < 1 ||
            !folder
        ) {
            return null;
        }

        return {
            count,
            mode:
                "vault",
            options: [],
            folder,
            scope:
                "recursive",
            extensions: [
                "md",
                "pdf",
            ],
        };
    }


    const vaultMatch =
        trimmed.match(
            /^selvault(\d*)\s*\(([\s\S]*)\)$/i
        );


    if (vaultMatch) {
        const count =
            vaultMatch[1]
                ? Number(
                    vaultMatch[1]
                )
                : 1;

        const folder =
            vaultMatch[2]
                .trim();

        if (
            !Number.isInteger(
                count
            ) ||
            count < 1 ||
            !folder
        ) {
            return null;
        }

        return {
            count,
            mode:
                "vault",
            options: [],
            folder,
            scope:
                "recursive",
            extensions: [
                "md",
            ],
        };
    }


    const textMatch =
        trimmed.match(
            /^seltext(\d*)\s*\(([\s\S]*)\)$/i
        );


    if (textMatch) {
        const count =
            textMatch[1]
                ? Number(
                    textMatch[1]
                )
                : 1;

        const prompt =
            textMatch[2]
                .trim();

        if (
            !Number.isInteger(
                count
            ) ||
            count < 1 ||
            !prompt
        ) {
            return null;
        }

        return {
            count,
            mode:
                "text",
            options: [],
            prompt,
        };
    }


    const match =
        trimmed.match(
            /^sel(\d*)\s*\(([\s\S]*)\)$/i
        );

    if (!match) return null;

    const count =
        match[1]
            ? Number(
                match[1]
            )
            : 1;

    const options =
        splitTopLevel(
            match[2],
            "/"
        )
            .map(
                option =>
                    option.trim()
            )
            .filter(
                Boolean
            );

    if (
        !Number.isInteger(
            count
        ) ||
        count < 1 ||
        options.length <
            count
    ) {
        return null;
    }

    return {
        count,
        mode:
            "options",
        options,
    };
}
