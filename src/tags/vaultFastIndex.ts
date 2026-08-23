import type {
    VaultLikeItem,
    VaultResolution,
} from "./types";


type SearchEntry<T extends VaultLikeItem> = {
    item: T;
    nameLower: string;
};


export type FolderSelectionIndex = {
    options: string[];

    optionLabels:
        Record<
            string,
            string
        >;
};


export type VaultFastIndex<
    T extends VaultLikeItem
> = {
    files: T[];

    markdownFiles: T[];

    pcsFiles: T[];

    byPath:
        Map<
            string,
            T
        >;

    byNameStem:
        Map<
            string,
            T[]
        >;

    byQualifiedStem:
        Map<
            string,
            T[]
        >;

    searchEntries:
        SearchEntry<T>[];

    folderSelectionCache:
        Map<
            string,
            FolderSelectionIndex
        >;
};


const CACHE =
    new WeakMap<
        object,
        VaultFastIndex<VaultLikeItem>
    >();


export function normalizeVaultPathKey(
    value: string
): string {

    return value
        .trim()
        .replace(
            /\\/g,
            "/"
        )
        .replace(
            /^\.?\//,
            ""
        )
        .replace(
            /\/+/g,
            "/"
        )
        .toLowerCase();

}


function stripExtension(
    value: string
): string {

    return value.replace(
        /\.[^/.]+$/,
        ""
    );

}


function basename(
    value: string
): string {

    const normalized =
        value.replace(
            /\\/g,
            "/"
        );


    return normalized
        .split("/")
        .pop() ??
        normalized;

}


function extension(
    value: string
): string {

    const match =
        value.match(
            /\.([^./\\]+)$/
        );


    return (
        match?.[
            1
        ]?.toLowerCase() ??
        ""
    );

}


function displayName(
    value: string
): string {

    return stripExtension(
        basename(
            value
        )
    );

}


function addMapValue<T>(
    map: Map<string, T[]>,
    key: string,
    value: T
) {

    const previous =
        map.get(
            key
        );


    if (previous) {

        previous.push(
            value
        );

        return;

    }


    map.set(
        key,
        [
            value,
        ]
    );

}


export function getVaultFastIndex<
    T extends VaultLikeItem
>(
    vault: T[]
): VaultFastIndex<T> {

    const cached =
        CACHE.get(
            vault
        );


    if (cached) {

        return cached as
            VaultFastIndex<T>;

    }


    /*
     * Deduplicate once at the vault boundary for every indexed
     * consumer. The first path wins.
     */
    const seenPaths =
        new Set<string>();


    const files:
        T[] = [];


    const markdownFiles:
        T[] = [];


    const pcsFiles:
        T[] = [];


    const byPath =
        new Map<
            string,
            T
        >();


    const byNameStem =
        new Map<
            string,
            T[]
        >();


    const byQualifiedStem =
        new Map<
            string,
            T[]
        >();


    const searchEntries:
        SearchEntry<T>[] = [];


    for (
        const item
        of vault
    ) {

        if (
            item.type !==
            "file"
        ) {

            continue;

        }


        const normalizedPath =
            normalizeVaultPathKey(
                item.path
            );


        if (
            seenPaths.has(
                normalizedPath
            )
        ) {

            continue;

        }


        seenPaths.add(
            normalizedPath
        );


        files.push(
            item
        );


        byPath.set(
            normalizedPath,
            item
        );


        const itemExtension =
            extension(
                item.name
            );


        if (
            itemExtension ===
            "md"
        ) {

            markdownFiles.push(
                item
            );

        }


        if (
            itemExtension ===
            "pcs"
        ) {

            pcsFiles.push(
                item
            );

        }


        const nameStem =
            stripExtension(
                normalizeVaultPathKey(
                    item.name
                )
            );


        addMapValue(
            byNameStem,
            nameStem,
            item
        );


        const pathStem =
            stripExtension(
                normalizedPath
            );


        const parts =
            pathStem.split(
                "/"
            );


        /*
         * Pre-index every path suffix so qualified references
         * like Reference/Spells/Fireball resolve without
         * scanning the full vault.
         */
        for (
            let index = 0;
            index <
                parts.length;
            index += 1
        ) {

            const suffix =
                parts
                    .slice(
                        index
                    )
                    .join(
                        "/"
                    );


            addMapValue(
                byQualifiedStem,
                suffix,
                item
            );

        }


        searchEntries.push({
            item,

            nameLower:
                item.name
                    .toLowerCase(),
        });

    }


    pcsFiles.sort(
        (
            left,
            right
        ) =>
            left.name.localeCompare(
                right.name
            )
    );


    const result:
        VaultFastIndex<T> = {
        files,
        markdownFiles,
        pcsFiles,
        byPath,
        byNameStem,
        byQualifiedStem,
        searchEntries,
        folderSelectionCache:
            new Map(),
    };


    CACHE.set(
        vault,
        result as
            VaultFastIndex<VaultLikeItem>
    );


    return result;

}


export function resolveVaultReferenceFast(
    reference: string,
    vault: VaultLikeItem[],
    allowedExtensions?: string[]
): VaultResolution {

    const index =
        getVaultFastIndex(
            vault
        );


    const wanted =
        normalizeVaultPathKey(
            reference
        );


    const wantedStem =
        stripExtension(
            wanted
        );


    const qualified =
        wantedStem.includes(
            "/"
        );


    let matches =
        [
            ...(
                qualified
                    ? index
                        .byQualifiedStem
                        .get(
                            wantedStem
                        ) ??
                    []
                    : index
                        .byNameStem
                        .get(
                            basename(
                                wantedStem
                            )
                        ) ??
                    []
            ),
        ];


    if (
        allowedExtensions
    ) {

        const extensionSet =
            new Set(
                allowedExtensions.map(
                    item =>
                        item
                            .replace(
                                /^\./,
                                ""
                            )
                            .toLowerCase()
                )
            );


        matches =
            matches.filter(
                item =>
                    extensionSet.has(
                        extension(
                            item.name
                        )
                    )
            );

    }


    if (
        matches.length ===
        1
    ) {

        return {
            status:
                "resolved",

            item:
                matches[
                    0
                ],

            matches,
        };

    }


    if (
        matches.length >
        1
    ) {

        return {
            status:
                "ambiguous",

            matches,
        };

    }


    return {
        status:
            "missing",

        matches: [],
    };

}


function getParentPath(
    path: string
): string {

    const normalized =
        path
            .replace(
                /\\/g,
                "/"
            )
            .replace(
                /\/+/g,
                "/"
            );


    const slash =
        normalized.lastIndexOf(
            "/"
        );


    return slash >=
        0
        ? normalized.slice(
            0,
            slash
        )
        : "";

}


function pathIsInsideFolder(
    itemPath: string,
    folder: string
): boolean {

    const path =
        normalizeVaultPathKey(
            itemPath
        );


    const wanted =
        normalizeVaultPathKey(
            folder
        );


    return (
        path.startsWith(
            `${wanted}/`
        ) ||
        path.includes(
            `/${wanted}/`
        )
    );

}


function getRelativeParent(
    itemPath: string,
    folder: string
): string {

    const parent =
        getParentPath(
            itemPath
        )
            .replace(
                /\\/g,
                "/"
            );


    const normalizedParent =
        parent.toLowerCase();


    const normalizedFolder =
        folder
            .replace(
                /\\/g,
                "/"
            )
            .replace(
                /^\/+/,
                ""
            )
            .replace(
                /\/+$/,
                ""
            );


    const lowerFolder =
        normalizedFolder.toLowerCase();


    if (
        normalizedParent ===
        lowerFolder
    ) {

        return normalizedFolder;

    }


    const directPrefix =
        `${lowerFolder}/`;


    if (
        normalizedParent.startsWith(
            directPrefix
        )
    ) {

        return parent.slice(
            normalizedFolder.length +
            1
        );

    }


    const marker =
        `/${lowerFolder}/`;


    const markerIndex =
        normalizedParent.indexOf(
            marker
        );


    if (
        markerIndex >=
        0
    ) {

        return parent.slice(
            markerIndex +
            marker.length
        );

    }


    return parent;

}


function isFolderNote(
    item: VaultLikeItem
): boolean {

    const parentName =
        basename(
            getParentPath(
                item.path
            )
        );


    return (
        displayName(
            item.name
        )
            .trim()
            .toLowerCase() ===
        parentName
            .trim()
            .toLowerCase()
    );

}


export function getVaultFolderSelection(
    vault: VaultLikeItem[],
    folder: string,
    allowedExtensions: string[] = [
        "md",
    ]
): FolderSelectionIndex {

    const index =
        getVaultFastIndex(
            vault
        );


    const extensionSet =
        new Set(
            allowedExtensions.map(
                item =>
                    item
                        .replace(
                            /^\./,
                            ""
                        )
                        .toLowerCase()
            )
        );


    const cacheKey =
        `${
            normalizeVaultPathKey(
                folder
            )
        }|recursive|${
            [
                ...extensionSet,
            ]
                .sort()
                .join(
                    ","
                )
        }`;


    const cached =
        index
            .folderSelectionCache
            .get(
                cacheKey
            );


    if (cached) {

        return cached;

    }


    const candidates =
        index
            .files
            .filter(
                item =>
                    extensionSet.has(
                        extension(
                            item.name
                        )
                    ) &&
                    pathIsInsideFolder(
                        item.path,
                        folder
                    ) &&
                    !isFolderNote(
                        item
                    )
            )
            .sort(
                (
                    left,
                    right
                ) => {

                    const nameCompare =
                        displayName(
                            left.name
                        ).localeCompare(
                            displayName(
                                right.name
                            )
                        );


                    return nameCompare !==
                        0
                        ? nameCompare
                        : left.path.localeCompare(
                            right.path
                        );

                }
            );


    const localNameCounts =
        new Map<
            string,
            number
        >();


    for (
        const item
        of candidates
    ) {

        const key =
            displayName(
                item.name
            )
                .trim()
                .toLowerCase();


        localNameCounts.set(
            key,
            (
                localNameCounts.get(
                    key
                ) ??
                0
            ) +
            1
        );

    }


    const options:
        string[] = [];


    const optionLabels:
        Record<
            string,
            string
        > = {};


    const seenOptions =
        new Set<string>();


    for (
        const item
        of candidates
    ) {

        const baseName =
            displayName(
                item.name
            );


        const globallyUnique =
            (
                index
                    .byNameStem
                    .get(
                        baseName
                            .trim()
                            .toLowerCase()
                    )
                    ?.length ??
                0
            ) ===
            1;


        const value =
            globallyUnique
                ? baseName
                : stripExtension(
                    item.path
                        .replace(
                            /\\/g,
                            "/"
                        )
                );


        if (
            seenOptions.has(
                value
            )
        ) {

            continue;

        }


        seenOptions.add(
            value
        );


        options.push(
            value
        );


        const localDuplicate =
            (
                localNameCounts.get(
                    baseName
                        .trim()
                        .toLowerCase()
                ) ??
                0
            ) >
            1;


        optionLabels[
            value
        ] =
            localDuplicate
                ? `${baseName} — ${getRelativeParent(
                    item.path,
                    folder
                )}`
                : baseName;

    }


    const result = {
        options,
        optionLabels,
    };


    index
        .folderSelectionCache
        .set(
            cacheKey,
            result
        );


    return result;

}


function getRelativePathInsideFolder(
    itemPath: string,
    folder: string
): string | null {

    const path =
        itemPath
            .replace(
                /\\/g,
                "/"
            )
            .replace(
                /\/+/g,
                "/"
            );

    const wanted =
        folder
            .replace(
                /\\/g,
                "/"
            )
            .replace(
                /^\/+|\/+$/g,
                ""
            );

    const lowerPath =
        path.toLowerCase();

    const lowerWanted =
        wanted.toLowerCase();

    if (
        lowerPath.startsWith(
            `${lowerWanted}/`
        )
    ) {
        return path.slice(
            wanted.length +
            1
        );
    }

    const marker =
        `/${lowerWanted}/`;

    const markerIndex =
        lowerPath.indexOf(
            marker
        );

    if (markerIndex < 0) {
        return null;
    }

    return path.slice(
        markerIndex +
        marker.length
    );
}


export function getVaultChildSelection(
    vault: VaultLikeItem[],
    folder: string,
    allowedExtensions: string[] = [
        "md",
        "pdf",
    ]
): FolderSelectionIndex {

    const index =
        getVaultFastIndex(
            vault
        );

    const extensionSet =
        new Set(
            allowedExtensions.map(
                item =>
                    item
                        .replace(
                            /^\./,
                            ""
                        )
                        .toLowerCase()
            )
        );

    const cacheKey =
        `${
            normalizeVaultPathKey(
                folder
            )
        }|children|${
            [
                ...extensionSet,
            ]
                .sort()
                .join(
                    ","
                )
        }`;

    const cached =
        index
            .folderSelectionCache
            .get(
                cacheKey
            );

    if (cached) {
        return cached;
    }

    const candidates =
        index
            .files
            .filter(
                item => {
                    if (
                        !extensionSet.has(
                            extension(
                                item.name
                            )
                        )
                    ) {
                        return false;
                    }

                    const relative =
                        getRelativePathInsideFolder(
                            item.path,
                            folder
                        );

                    if (!relative) {
                        return false;
                    }

                    const parts =
                        relative.split(
                            "/"
                        );

                    if (
                        parts.length ===
                        1
                    ) {
                        return !isFolderNote(
                            item
                        );
                    }

                    if (
                        parts.length ===
                        2 &&
                        extension(
                            item.name
                        ) ===
                            "md"
                    ) {
                        const folderName =
                            parts[0];

                        return (
                            displayName(
                                item.name
                            )
                                .trim()
                                .toLowerCase() ===
                            folderName
                                .trim()
                                .toLowerCase()
                        );
                    }

                    return false;
                }
            )
            .sort(
                (
                    left,
                    right
                ) =>
                    displayName(
                        left.name
                    ).localeCompare(
                        displayName(
                            right.name
                        )
                    ) ||
                    left.path.localeCompare(
                        right.path
                    )
            );

    const localNameCounts =
        new Map<
            string,
            number
        >();

    for (
        const item
        of candidates
    ) {
        const key =
            displayName(
                item.name
            )
                .trim()
                .toLowerCase();

        localNameCounts.set(
            key,
            (
                localNameCounts.get(
                    key
                ) ??
                0
            ) +
            1
        );
    }

    const options:
        string[] = [];

    const optionLabels:
        Record<
            string,
            string
        > = {};

    for (
        const item
        of candidates
    ) {
        const baseName =
            displayName(
                item.name
            );

        const globallyUnique =
            (
                index
                    .byNameStem
                    .get(
                        baseName
                            .trim()
                            .toLowerCase()
                    )
                    ?.length ??
                0
            ) ===
            1;

        const value =
            globallyUnique
                ? baseName
                : stripExtension(
                    item.path
                        .replace(
                            /\\/g,
                            "/"
                        )
                );

        options.push(
            value
        );

        const relative =
            getRelativePathInsideFolder(
                item.path,
                folder
            ) ??
            baseName;

        const localDuplicate =
            (
                localNameCounts.get(
                    baseName
                        .trim()
                        .toLowerCase()
                ) ??
                0
            ) >
            1;

        optionLabels[
            value
        ] =
            localDuplicate
                ? `${baseName} — ${relative}`
                : baseName;
    }

    const result = {
        options,
        optionLabels,
    };

    index
        .folderSelectionCache
        .set(
            cacheKey,
            result
        );

    return result;
}


export function searchVaultByName<
    T extends VaultLikeItem
>(
    vault: T[],
    query: string,
    limit: number = 50
): T[] {

    const needle =
        query
            .trim()
            .toLowerCase();


    if (!needle) {

        return [];

    }


    const index =
        getVaultFastIndex(
            vault
        );


    const best:
        Array<{
            item: T;
            score: number;
        }> = [];


    function insert(
        item: T,
        score: number
    ) {

        let position =
            best.findIndex(
                candidate =>
                    score >
                    candidate.score
            );


        if (
            position <
            0
        ) {

            position =
                best.length;

        }


        best.splice(
            position,
            0,
            {
                item,
                score,
            }
        );


        if (
            best.length >
            limit
        ) {

            best.pop();

        }

    }


    for (
        const entry
        of index.searchEntries
    ) {

        const name =
            entry.nameLower;


        let score:
            number;


        if (
            name ===
            needle
        ) {

            score =
                100;

        }

        else if (
            name.startsWith(
                needle
            )
        ) {

            score =
                75;

        }

        else if (
            name.includes(
                needle
            )
        ) {

            score =
                50;

        }

        else {

            continue;

        }


        if (
            entry.item
                .name
                .toLowerCase()
                .endsWith(
                    ".md"
                )
        ) {

            score +=
                15;

        }


        insert(
            entry.item as T,
            score
        );

    }


    return best.map(
        result =>
            result.item
    );

}
