import type { VaultItem } from "../context/ArchivistContext";

type ParsedReference = {
    lookup: string;
    numericSuffix?: number;
};

export function resolveTagFiles(
    tagName: string,
    values: string[],
    vault: VaultItem[]
): VaultItem[] {

    const normalizedTag =
        normalizeName(tagName);

    if (values.length === 0) {
        return [];
    }

    /*
     * Find the collection folder anywhere in
     * the vault.
     */
    const matchingFolder =
        vault.find(
            item =>
                item.type === "folder" &&
                normalizeName(item.name) ===
                    normalizedTag
        );

    console.debug(
        "🏷️ Tag Resolver:",
        {
            tagName: normalizedTag,
            values,
            matchingFolder,
        }
    );

    if (!matchingFolder) {

        console.warn(
            `🏷️ Tag collection not found: ${tagName}`
        );

        return [];
    }

    /*
     * Normalize the collection folder path.
     *
     * This allows us to find files anywhere
     * underneath the folder, even when the
     * vault is represented as a flat array.
     */
    const folderPath =
        normalizePath(
            matchingFolder.path
        );

    /*
     * Find every file whose path is underneath
     * the collection folder.
     *
     * Example:
     *
     * Senses
     * ├── Visual
     * │   └── Darkvision.md
     * └── Senses.md
     *
     * Both are visible from the flat vault list.
     */
    const collectionFiles =
        vault.filter(
            item => {

                if (
                    item.type === "folder"
                ) {
                    return false;
                }

                const itemPath =
                    normalizePath(
                        item.path
                    );

                return (
                    itemPath.startsWith(
                        folderPath + "\\"
                    ) ||
                    itemPath.startsWith(
                        folderPath + "/"
                    )
                );
            }
        );

    console.debug(
        "🏷️ Collection files:",
        {
            collection: matchingFolder.name,
            count: collectionFiles.length,
            files: collectionFiles.slice(0, 20),
        }
    );

    const resolved: VaultItem[] = [];

    for (const rawValue of values) {

        const parsed =
            parseReferenceValue(
                rawValue
            );

        const match =
            collectionFiles.find(
                file =>
                    normalizeName(
                        removeExtension(
                            file.name
                        )
                    ) === parsed.lookup
            );

        if (match) {

            resolved.push(match);

            console.debug(
                "🏷️ Tag resolved:",
                {
                    tag: `${tagName}|${rawValue}`,
                    file: match.path,
                    numericSuffix:
                        parsed.numericSuffix,
                }
            );

        } else {

            console.warn(
                "🏷️ Tag value not found:",
                {
                    tagName,
                    requested: rawValue,
                    lookup: parsed.lookup,
                    collection:
                        matchingFolder.path,
                    availableFiles:
                        collectionFiles.map(
                            file =>
                                file.name
                        ),
                }
            );
        }
    }

    return resolved;
}


/*
 * Parse a tag value.
 *
 * Examples:
 *
 * common
 *     -> common
 *
 * poisoned
 *     -> poisoned
 *
 * darkvision60
 *     -> darkvision + 60
 *
 * darkvision120
 *     -> darkvision + 120
 */
function parseReferenceValue(
    value: string
): ParsedReference {

    const normalized =
        normalizeName(value);

    const match =
        normalized.match(
            /^(.+?)(\d+(?:\.\d+)?)$/
        );

    if (
        match &&
        match[1]
    ) {

        return {
            lookup: match[1],
            numericSuffix:
                Number(match[2]),
        };

    }

    return {
        lookup: normalized,
    };
}


/*
 * Normalize a filename/folder name for
 * case-insensitive matching.
 *
 * Spaces, underscores, and hyphens are ignored
 * so all of these match:
 *
 * Darkvision
 * darkvision
 * Dark-Vision
 * dark_vision
 */
function normalizeName(
    value: string
): string {

    return value
        .trim()
        .toLowerCase()
        .replace(
            /[\s_-]+/g,
            ""
        );
}


/*
 * Normalize Windows / Unix paths so the
 * comparison works regardless of slash style.
 */
function normalizePath(
    value: string
): string {

    return value
        .replace(
            /[\\/]+/g,
            "\\"
        )
        .replace(
            /\\$/,
            ""
        )
        .toLowerCase();
}


/*
 * Remove a file extension.
 */
function removeExtension(
    filename: string
): string {

    return filename.replace(
        /\.[^/.]+$/,
        ""
    );
}