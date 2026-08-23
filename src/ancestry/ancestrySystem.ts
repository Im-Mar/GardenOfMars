import {
    getActiveTagChoices,
} from "../tags/tagState";

import {
    displayReferenceName,
    resolveVaultReference,
} from "../tags/tagVaultResolver";

import type {
    VaultLikeItem,
} from "../tags/types";


export type AncestryOption = {
    name: string;
    path: string;
};


export type ActiveAncestrySource = {
    name: string;
    path: string;
    item: VaultLikeItem;
    depth: number;
};


export type ActiveSubclassSource = {
    className: string;
    name: string;
    path: string;
    item: VaultLikeItem;
};


const ANCESTRY_OPTIONS_CACHE =
    new WeakMap<
        object,
        AncestryOption[]
    >();


function normalizePath(
    value: string
): string {
    return value
        .replace(
            /\\/g,
            "/"
        )
        .replace(
            /\/+/g,
            "/"
        );
}


function stripExtension(
    value: string
): string {
    return value.replace(
        /\.[^/.]+$/,
        ""
    );
}


function ancestryRelativePath(
    value: string
): string | null {
    const path =
        normalizePath(
            value
        );

    const lower =
        path.toLowerCase();

    const marker =
        "/ancestries/";

    const index =
        lower.lastIndexOf(
            marker
        );

    if (index >= 0) {
        return path.slice(
            index +
            marker.length
        );
    }

    if (
        lower.startsWith(
            "ancestries/"
        )
    ) {
        return path.slice(
            "ancestries/".length
        );
    }

    return null;
}


function subclassClassFromPath(
    value: string,
    classNames: string[]
): string | null {
    const normalized =
        normalizePath(
            value
        ).toLowerCase();

    for (
        const className
        of classNames
    ) {
        const wanted =
            `/classes/${
                className
                    .trim()
                    .toLowerCase()
            }/`;

        if (
            normalized.includes(
                wanted
            ) &&
            normalized.includes(
                "subclass"
            )
        ) {
            return className;
        }
    }

    return null;
}


export function getAncestryOptions(
    vault: VaultLikeItem[]
): AncestryOption[] {
    const cached =
        ANCESTRY_OPTIONS_CACHE.get(
            vault as object
        );

    if (cached) {
        return cached;
    }

    const options:
        AncestryOption[] = [];

    const seen =
        new Set<string>();

    for (
        const item
        of vault
    ) {
        if (
            item.type !==
            "file" ||
            !item.name
                .toLowerCase()
                .endsWith(
                    ".md"
                )
        ) {
            continue;
        }

        const relative =
            ancestryRelativePath(
                item.path
            );

        if (!relative) {
            continue;
        }

        const parts =
            relative.split(
                "/"
            );

        if (
            parts.length !==
            2 ||
            parts[0]
                .trim()
                .toLowerCase()
                .startsWith(
                    "z "
                )
        ) {
            continue;
        }

        const folderName =
            parts[0];

        const pageName =
            stripExtension(
                parts[1]
            );

        if (
            folderName
                .trim()
                .toLowerCase() !==
            pageName
                .trim()
                .toLowerCase()
        ) {
            continue;
        }

        const key =
            folderName
                .trim()
                .toLowerCase();

        if (
            seen.has(
                key
            )
        ) {
            continue;
        }

        seen.add(
            key
        );

        options.push({
            name:
                folderName,
            path:
                item.path,
        });
    }

    const sorted =
        options.sort(
            (a, b) =>
                a.name.localeCompare(
                    b.name
                )
        );

    ANCESTRY_OPTIONS_CACHE.set(
        vault as object,
        sorted
    );

    return sorted;
}


export function getActiveAncestrySources(
    pcsData: unknown,
    vault: VaultLikeItem[],
    ancestryName?: string
): ActiveAncestrySource[] {
    if (!ancestryName) {
        return [];
    }

    const wantedAncestry =
        ancestryName
            .trim()
            .toLowerCase();

    const results:
        ActiveAncestrySource[] = [];

    const seen =
        new Set<string>();

    for (
        const choice
        of getActiveTagChoices(
            pcsData
        )
    ) {
        if (
            choice.modifier !==
            "choice"
        ) {
            continue;
        }

        for (
            const value
            of choice.values
        ) {
            const resolution =
                resolveVaultReference(
                    value,
                    vault,
                    [
                        "md",
                        "pdf",
                    ]
                );

            if (
                resolution.status !==
                    "resolved" ||
                !resolution.item
            ) {
                continue;
            }

            const relative =
                ancestryRelativePath(
                    resolution.item.path
                );

            if (!relative) {
                continue;
            }

            const parts =
                relative.split(
                    "/"
                );

            if (
                parts.length <
                    2 ||
                parts[0]
                    .trim()
                    .toLowerCase() !==
                    wantedAncestry
            ) {
                continue;
            }

            const pathKey =
                normalizePath(
                    resolution.item.path
                ).toLowerCase();

            if (
                seen.has(
                    pathKey
                )
            ) {
                continue;
            }

            seen.add(
                pathKey
            );

            results.push({
                name:
                    displayReferenceName(
                        resolution.item.name
                    ),
                path:
                    resolution.item.path,
                item:
                    resolution.item,
                depth:
                    Math.max(
                        1,
                        (
                            stripExtension(
                                parts[
                                    parts.length -
                                    1
                                ]
                            )
                                .trim()
                                .toLowerCase() ===
                            parts[
                                parts.length -
                                2
                            ]
                                ?.trim()
                                .toLowerCase()
                                ? parts.length -
                                    2
                                : parts.length -
                                    1
                        )
                    ),
            });
        }
    }

    return results.sort(
        (a, b) =>
            a.depth -
                b.depth ||
            a.path.localeCompare(
                b.path
            )
    );
}


export function getActiveSubclassSources(
    pcsData: unknown,
    vault: VaultLikeItem[],
    classNames: string[]
): ActiveSubclassSource[] {
    const results:
        ActiveSubclassSource[] = [];

    const seen =
        new Set<string>();

    for (
        const choice
        of getActiveTagChoices(
            pcsData
        )
    ) {
        if (
            choice.modifier !==
            "choice"
        ) {
            continue;
        }

        for (
            const value
            of choice.values
        ) {
            const resolution =
                resolveVaultReference(
                    value,
                    vault,
                    [
                        "md",
                        "pdf",
                    ]
                );

            if (
                resolution.status !==
                    "resolved" ||
                !resolution.item
            ) {
                continue;
            }

            const className =
                subclassClassFromPath(
                    resolution.item.path,
                    classNames
                );

            if (!className) {
                continue;
            }

            const key =
                normalizePath(
                    resolution.item.path
                ).toLowerCase();

            if (
                seen.has(
                    key
                )
            ) {
                continue;
            }

            seen.add(
                key
            );

            results.push({
                className,
                name:
                    displayReferenceName(
                        resolution.item.name
                    ),
                path:
                    resolution.item.path,
                item:
                    resolution.item,
            });
        }
    }

    return results.sort(
        (a, b) =>
            a.className.localeCompare(
                b.className
            ) ||
            a.name.localeCompare(
                b.name
            )
    );
}

export function getDeepestActiveAncestrySource(
    sources: ActiveAncestrySource[]
): ActiveAncestrySource | null {

    if (
        sources.length ===
            0
    ) {

        return null;

    }


    return sources.reduce(
        (
            deepest,
            current
        ) =>
            (
                current.depth >
                    deepest.depth ||
                (
                    current.depth ===
                        deepest.depth &&
                    current.path.localeCompare(
                        deepest.path
                    ) >
                        0
                )
            )
                ? current
                : deepest
    );

}


export function extractAncestrySetupMarkdown(
    markdown: string
): string {

    const tags =
        markdown.match(
            /<[\s\S]*?>/g
        ) ??
        [];


    return tags
        .filter(
            tag =>
                /selvaultchildren/i.test(
                    tag
                ) ||
                /(?:^|,)\s*ancestrywide(?:\s*,|\s*>)/i.test(
                    tag
                )
        )
        .join(
            "\n\n"
        )
        .trim();

}


export function summarizeAncestryMarkdown(
    markdown: string,
    maximumLength:
        number = 420
): string {

    const withoutDataImages =
        markdown.replace(
            /!\[[^\]]*]\(data:[\s\S]*?\)/gi,
            " "
        );


    const cleaned =
        withoutDataImages
            .replace(
                /^---[\s\S]*?---\s*/m,
                " "
            )
            .replace(
                /<[\s\S]*?>/g,
                " "
            )
            .replace(
                /!\[[^\]]*]\([^)]+\)/g,
                " "
            )
            .replace(
                /\[([^\]]+)]\([^)]+\)/g,
                "$1"
            )
            .replace(
                /\[\[([^\]|]+)(?:\|([^\]]+))?]]/g,
                (
                    _match,
                    target:
                        string,
                    alias:
                        string | undefined
                ) =>
                    alias ??
                    target
            )
            .replace(
                /^#{1,6}\s+/gm,
                ""
            )
            .replace(
                /[*_~`>#|]/g,
                " "
            )
            .replace(
                /\s+/g,
                " "
            )
            .trim();


    if (
        cleaned.length <=
            maximumLength
    ) {

        return cleaned;

    }


    const slice =
        cleaned.slice(
            0,
            maximumLength
        );


    const lastSpace =
        slice.lastIndexOf(
            " "
        );


    return `${
        (
            lastSpace >
                maximumLength *
                    0.7
                ? slice.slice(
                    0,
                    lastSpace
                )
                : slice
        ).trim()
    }…`;

}

