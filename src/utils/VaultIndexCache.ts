import type {
    VaultItem,
} from "../types/VaultItem";


// ============================================================
// Cache Schema
// ============================================================

const DB_NAME =
    "garden-of-mars-cache";

const DB_VERSION =
    1;

const STORE_NAME =
    "vault-index";

const CACHE_SCHEMA =
    1;


// ============================================================
// Types
// ============================================================

type VaultIndexCacheRecord = {
    key: string;

    schema: number;

    savedAt: number;

    items: VaultItem[];
};


export type LoadedVaultIndexCache = {
    savedAt: number;

    items: VaultItem[];
};


// ============================================================
// Path Helpers
// ============================================================

function normalizedVaultKey(
    value: string
): string {
    return value
        .replace(/\\/g, "/")
        .replace(/\/+$/g, "")
        .toLowerCase();
}


function normalizedItemPath(
    value: string
): string {
    return value
        .replace(/\\/g, "/")
        .toLowerCase();
}


function isExcludedIndexPath(
    value: string
): boolean {
    const normalized =
        normalizedItemPath(
            value
        );


    /*
     * These are application metadata / historical backups rather
     * than live campaign content. Keeping them in the global index
     * makes startup/search/tag resolution progressively more
     * expensive every time another migration backup is created.
     */
    return (
        /(?:^|\/)z migration logs(?:\/|$)/.test(
            normalized
        ) ||
        /(?:^|\/)\.obsidian(?:\/|$)/.test(
            normalized
        )
    );
}


// ============================================================
// Public Index Helpers
// ============================================================

export function pruneVaultIndex(
    items: VaultItem[]
): VaultItem[] {
    return items.filter(
        item =>
            !isExcludedIndexPath(
                item.path
            )
    );
}


export function vaultIndexSignature(
    items: VaultItem[]
): string {
    /*
     * FNV-1a style rolling hash. This is intentionally cheap:
     * enough to avoid replacing React state when a freshness scan
     * is identical, without serializing the entire index twice.
     */
    let hash =
        2166136261;


    for (
        const item
        of items
    ) {
        const value =
            `${item.type}\0${item.path}\0${item.name}`;


        for (
            let index = 0;
            index < value.length;
            index += 1
        ) {
            hash ^=
                value.charCodeAt(
                    index
                );

            hash =
                Math.imul(
                    hash,
                    16777619
                );
        }
    }


    return (
        `${items.length}:${
            (
                hash >>>
                0
            ).toString(16)
        }`
    );
}


// ============================================================
// IndexedDB
// ============================================================

function openDatabase():
    Promise<IDBDatabase> {
    return new Promise(
        (
            resolve,
            reject
        ) => {
            const request =
                indexedDB.open(
                    DB_NAME,
                    DB_VERSION
                );


            request.onupgradeneeded =
                () => {
                    const database =
                        request.result;


                    if (
                        !database.objectStoreNames.contains(
                            STORE_NAME
                        )
                    ) {
                        database.createObjectStore(
                            STORE_NAME,
                            {
                                keyPath:
                                    "key",
                            }
                        );
                    }
                };


            request.onsuccess =
                () => {
                    resolve(
                        request.result
                    );
                };


            request.onerror =
                () => {
                    reject(
                        request.error ??
                        new Error(
                            "Unable to open vault index cache."
                        )
                    );
                };
        }
    );
}


export async function loadVaultIndexCache(
    vaultPath: string
): Promise<
    LoadedVaultIndexCache |
    null
> {
    try {
        const database =
            await openDatabase();


        try {
            return await new Promise(
                (
                    resolve,
                    reject
                ) => {
                    const transaction =
                        database.transaction(
                            STORE_NAME,
                            "readonly"
                        );


                    const store =
                        transaction.objectStore(
                            STORE_NAME
                        );


                    const request =
                        store.get(
                            normalizedVaultKey(
                                vaultPath
                            )
                        );


                    request.onsuccess =
                        () => {
                            const record =
                                request.result as
                                    VaultIndexCacheRecord |
                                    undefined;


                            if (
                                !record ||
                                record.schema !==
                                    CACHE_SCHEMA ||
                                !Array.isArray(
                                    record.items
                                )
                            ) {
                                resolve(
                                    null
                                );

                                return;
                            }


                            resolve({
                                savedAt:
                                    record.savedAt,

                                items:
                                    record.items,
                            });
                        };


                    request.onerror =
                        () => {
                            reject(
                                request.error ??
                                new Error(
                                    "Unable to read vault index cache."
                                )
                            );
                        };
                }
            );
        }
        finally {
            database.close();
        }
    }
    catch (error) {
        console.warn(
            "Vault index cache unavailable:",
            error
        );

        return null;
    }
}


export async function saveVaultIndexCache(
    vaultPath: string,
    items: VaultItem[]
): Promise<void> {
    try {
        const database =
            await openDatabase();


        try {
            await new Promise<void>(
                (
                    resolve,
                    reject
                ) => {
                    const transaction =
                        database.transaction(
                            STORE_NAME,
                            "readwrite"
                        );


                    const store =
                        transaction.objectStore(
                            STORE_NAME
                        );


                    const record:
                        VaultIndexCacheRecord = {
                        key:
                            normalizedVaultKey(
                                vaultPath
                            ),

                        schema:
                            CACHE_SCHEMA,

                        savedAt:
                            Date.now(),

                        items:
                            pruneVaultIndex(
                                items
                            ),
                    };


                    store.put(
                        record
                    );


                    transaction.oncomplete =
                        () => {
                            resolve();
                        };


                    transaction.onerror =
                        () => {
                            reject(
                                transaction.error ??
                                new Error(
                                    "Unable to save vault index cache."
                                )
                            );
                        };


                    transaction.onabort =
                        () => {
                            reject(
                                transaction.error ??
                                new Error(
                                    "Vault index cache write was aborted."
                                )
                            );
                        };
                }
            );
        }
        finally {
            database.close();
        }
    }
    catch (error) {
        /*
         * Caching is an optimization only. Never break the vault
         * because IndexedDB is unavailable or a quota is reached.
         */
        console.warn(
            "Unable to save vault index cache:",
            error
        );
    }
}
