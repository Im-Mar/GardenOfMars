import type {
    SelectionExpression,
    VaultLikeItem,
} from "./types";


const SELECTION_STOP_WORDS =
    new Set([
        "a",
        "an",
        "the",
        "choose",
        "choice",
        "select",
        "selection",
        "option",
        "options",
        "additional",
        "another",
        "new",
        "known",
        "your",
        "one",
        "two",
        "three",
        "four",
        "five",
        "six",
        "seven",
        "eight",
        "nine",
        "ten",
    ]);


function normalizePath(
    value: string
): string {
    return value
        .replace(/\\/g, "/")
        .replace(/\/{2,}/g, "/")
        .replace(/^\/+|\/+$/g, "");
}


function basename(
    value: string
): string {
    const normalized = normalizePath(value);

    return (
        normalized.split("/").pop() ??
        normalized
    );
}


function parentPath(
    value: string
): string {
    const normalized = normalizePath(value);
    const slash = normalized.lastIndexOf("/");

    return slash >= 0
        ? normalized.slice(0, slash)
        : "";
}


function singularizeWord(
    value: string
): string {
    if (
        value.length > 4 &&
        value.endsWith("ies")
    ) {
        return `${value.slice(0, -3)}y`;
    }

    if (
        value.length > 4 &&
        (
            value.endsWith("sses") ||
            value.endsWith("shes") ||
            value.endsWith("ches") ||
            value.endsWith("xes") ||
            value.endsWith("zes")
        )
    ) {
        return value.slice(0, -2);
    }

    if (
        value.length > 3 &&
        value.endsWith("s") &&
        !value.endsWith("ss")
    ) {
        return value.slice(0, -1);
    }

    return value;
}


function words(
    value: string
): string[] {
    return value
        .toLowerCase()
        .replace(/[’']/g, "")
        .replace(/[^a-z0-9]+/g, " ")
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map(singularizeWord);
}


function normalizedFeatureName(
    value: string,
    className: string
): string {
    const classWords =
        new Set(
            words(className)
        );

    return words(value)
        .filter(
            word =>
                !SELECTION_STOP_WORDS.has(word) &&
                !classWords.has(word)
        )
        .join(" ");
}


function getSourceClassName(
    sourcePath?: string
): string | null {
    if (!sourcePath) {
        return null;
    }

    const segments =
        normalizePath(sourcePath)
            .split("/");

    const classIndex =
        segments.findIndex(
            segment =>
                segment.toLowerCase() ===
                "classes"
        );

    if (
        classIndex < 0 ||
        !segments[classIndex + 1]
    ) {
        return null;
    }

    return segments[classIndex + 1];
}


type FeatureFolderCandidate = {
    folder: string;
    depth: number;
};


function collectFeatureFolders(
    vault: VaultLikeItem[],
    className: string
): FeatureFolderCandidate[] {
    const found =
        new Map<
            string,
            FeatureFolderCandidate
        >();

    const wantedClass =
        className.toLowerCase();

    for (const item of vault) {
        const itemPath =
            normalizePath(item.path);

        if (
            !/\.md$/i.test(itemPath) ||
            /(?:^|\/)z migration logs(?:\/|$)/i.test(
                itemPath
            )
        ) {
            continue;
        }

        const segments =
            itemPath.split("/");

        const classIndex =
            segments.findIndex(
                segment =>
                    segment.toLowerCase() ===
                    "classes"
            );

        if (
            classIndex < 0 ||
            segments[classIndex + 1]
                ?.toLowerCase() !==
                wantedClass
        ) {
            continue;
        }

        const fileParent =
            parentPath(itemPath);
        const parentSegments =
            fileParent.split("/");

        /*
         * Register every ancestor below Classes/<Class>.  Folder
         * selections are recursive, so an outer collection remains
         * discoverable even when all of its actual option pages live
         * in nested subfolders.
         */
        for (
            let end = classIndex + 2;
            end < parentSegments.length + 1;
            end += 1
        ) {
            const folder =
                parentSegments
                    .slice(0, end)
                    .join("/");

            if (!folder) {
                continue;
            }

            const key =
                folder.toLowerCase();

            found.set(
                key,
                {
                    folder,
                    depth:
                        end -
                        (classIndex + 2),
                }
            );
        }
    }

    return [...found.values()];
}


export function findClassFeatureFolder(
    prompt: string,
    vault: VaultLikeItem[],
    sourcePath?: string
): string | null {
    const className =
        getSourceClassName(sourcePath);

    if (!className) {
        return null;
    }

    const wanted =
        normalizedFeatureName(
            prompt,
            className
        );

    if (!wanted) {
        return null;
    }

    const matches =
        collectFeatureFolders(
            vault,
            className
        )
            .filter(
                candidate =>
                    normalizedFeatureName(
                        basename(
                            candidate.folder
                        ),
                        className
                    ) === wanted
            )
            .sort(
                (left, right) =>
                    left.depth - right.depth ||
                    left.folder.localeCompare(
                        right.folder
                    )
            );

    return matches[0]?.folder ?? null;
}


export function hydrateClassFeatureTextSelection(
    selection: SelectionExpression,
    vault: VaultLikeItem[],
    sourcePath?: string
): SelectionExpression {
    if (
        selection.mode !== "text" ||
        !selection.prompt
    ) {
        return selection;
    }

    const folder =
        findClassFeatureFolder(
            selection.prompt,
            vault,
            sourcePath
        );

    if (!folder) {
        return selection;
    }

    return {
        ...selection,
        mode: "vault",
        folder,
        scope: "recursive",
        extensions: ["md"],
        options: [],
        optionLabels: {},
    };
}
