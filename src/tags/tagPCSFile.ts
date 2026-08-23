import * as yaml from "js-yaml";

export type ParsedPCSFile = {
    data: Record<string, unknown>;
    notes: string;
};

export function parsePCSFileContent(
    content: string
): ParsedPCSFile {
    const match = content.match(
        /^---\s*\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/
    );

    if (!match) {
        throw new Error(
            "PCS file does not contain valid YAML frontmatter."
        );
    }

    const parsed = yaml.load(match[1]);

    if (
        !parsed ||
        typeof parsed !== "object" ||
        Array.isArray(parsed)
    ) {
        throw new Error(
            "PCS YAML did not resolve to an object."
        );
    }

    return {
        data: parsed as Record<string, unknown>,
        notes: content
            .slice(match[0].length)
            .trim(),
    };
}

export function buildPCSFileContent(
    data: unknown,
    notes: string
): string {
    return (
        "---\n" +
        yaml.dump(data) +
        "---\n\n" +
        notes
    );
}

export const TAG_PCS_UPDATED_EVENT =
    "gardenofmars:pcs-tag-update";

export function dispatchPCSFileUpdate(
    path: string,
    content: string
): void {
    window.dispatchEvent(
        new CustomEvent(
            TAG_PCS_UPDATED_EVENT,
            {
                detail: {
                    path,
                    content,
                },
            }
        )
    );
}
