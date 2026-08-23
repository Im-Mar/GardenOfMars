import {
    createContext,
    useCallback,
    useContext,
    useMemo,
    useState,
    type ReactNode,
} from "react";

import type {
    RollResult,
} from "../components/Roller/types";

import type {
    CombatState,
    InitiativeEntry,
    InitiativeEntryInput,
    PCSCombatResources,
    TurnResources,
} from "../components/Combat/combatTypes";


// ============================================================
// Helpers
// ============================================================

function sortInitiative(
    entries: InitiativeEntry[]
): InitiativeEntry[] {

    return [
        ...entries,
    ].sort(
        (
            left,
            right
        ) => {

            if (
                right.initiative !==
                left.initiative
            ) {

                return (
                    right.initiative -
                    left.initiative
                );

            }


            return (
                left.createdAt -
                right.createdAt
            );

        }
    );

}


function createTurnResources(
    movementSpeed: number
): TurnResources {

    const movement =
        Math.max(
            0,
            Number.isFinite(
                movementSpeed
            )
                ? movementSpeed
                : 30
        );


    return {
        movementMax:
            movement,

        movementRemaining:
            movement,

        actions:
            1,

        bonusActions:
            1,

        reactions:
            1,

        objectInteractions:
            1,
    };

}


function createEmptyResources(
    movementSpeed: number
): TurnResources {

    const movement =
        Math.max(
            0,
            Number.isFinite(
                movementSpeed
            )
                ? movementSpeed
                : 30
        );


    return {
        movementMax:
            movement,

        movementRemaining:
            0,

        actions:
            0,

        bonusActions:
            0,

        reactions:
            0,

        objectInteractions:
            0,
    };

}


function getEntryAfterRemoval(
    before:
        InitiativeEntry[],
    removedId:
        string
): {
    nextId?: string;

    wrapped: boolean;
} {

    const sortedBefore =
        sortInitiative(
            before
        );

    const removedIndex =
        sortedBefore.findIndex(
            entry =>
                entry.id ===
                removedId
        );

    const remaining =
        sortedBefore.filter(
            entry =>
                entry.id !==
                removedId
        );


    if (
        remaining.length ===
        0
    ) {

        return {
            wrapped:
                false,
        };

    }


    if (
        removedIndex < 0
    ) {

        return {
            nextId:
                remaining[0].id,

            wrapped:
                false,
        };

    }


    /*
     * After deleting the current entry, the next combatant now
     * occupies the same index in the remaining list.
     */
    if (
        removedIndex <
        remaining.length
    ) {

        return {
            nextId:
                remaining[
                    removedIndex
                ].id,

            wrapped:
                false,
        };

    }


    return {
        nextId:
            remaining[0].id,

        wrapped:
            true,
    };

}


// ============================================================
// Context
// ============================================================

type CombatContextValue = {
    state: CombatState;

    sortedEntries:
        InitiativeEntry[];

    activeEntry:
        InitiativeEntry |
        null;

    initiativeWindowOpen:
        boolean;

    openInitiativeWindow:
        () => void;

    closeInitiativeWindow:
        () => void;

    addEntry:
        (
            input:
                InitiativeEntryInput
        ) => InitiativeEntry;

    updateEntry:
        (
            id: string,
            updates:
                Partial<
                    Pick<
                        InitiativeEntry,
                        | "name"
                        | "initiative"
                        | "initiativeModifier"
                        | "movementSpeed"
                        | "pcPath"
                        | "lastRoll"
                    >
                >
        ) => void;

    removeEntry:
        (
            id: string
        ) => void;

    recordInitiativeRoll:
        (
            result:
                RollResult,
            movementSpeed?:
                number
        ) => void;

    startCombat:
        () => void;

    endCombat:
        () => void;

    endTurn:
        () => void;

    spendMovement:
        (
            entryId:
                string,
            amount:
                number
        ) => void;

    spendAction:
        (
            entryId:
                string
        ) => void;

    spendBonusAction:
        (
            entryId:
                string
        ) => void;

    spendReaction:
        (
            entryId:
                string
        ) => void;

    spendObjectInteraction:
        (
            entryId:
                string
        ) => void;

    getTurnResources:
        (
            entryId:
                string
        ) =>
            TurnResources |
            null;

    syncPCSResources:
        (
            pcPath:
                string,
            resources:
                PCSCombatResources
        ) => void;

    getPCSResources:
        (
            pcPath?:
                string |
                null
        ) =>
            PCSCombatResources |
            null;

    isTurnForPCS:
        (
            pcPath?:
                string |
                null
        ) => boolean;
};


const CombatContext =
    createContext<
        CombatContextValue |
        undefined
    >(undefined);


// ============================================================
// Provider
// ============================================================

type CombatProviderProps = {
    children: ReactNode;
};


const INITIAL_STATE:
    CombatState = {

    active:
        false,

    round:
        0,

    initiative:
        [],

    resources:
        {},

    pcsResources:
        {},
};


export function CombatProvider({
    children,
}: CombatProviderProps) {

    const [
        state,
        setState,
    ] = useState<
        CombatState
    >(
        INITIAL_STATE
    );


    const [
        initiativeWindowOpen,
        setInitiativeWindowOpen,
    ] = useState(
        false
    );


    const sortedEntries =
        useMemo(
            () =>
                sortInitiative(
                    state.initiative
                ),
            [
                state.initiative,
            ]
        );


    const activeEntry =
        useMemo(
            () =>
                sortedEntries.find(
                    entry =>
                        entry.id ===
                        state.activeEntryId
                ) ??
                null,
            [
                sortedEntries,
                state.activeEntryId,
            ]
        );


    // ========================================================
    // Window
    // ========================================================

    const openInitiativeWindow =
        useCallback(() => {

            setInitiativeWindowOpen(
                true
            );

        }, []);


    const closeInitiativeWindow =
        useCallback(() => {

            setInitiativeWindowOpen(
                false
            );

        }, []);


    // ========================================================
    // Initiative Entries
    // ========================================================

    const addEntry =
        useCallback(
            (
                input:
                    InitiativeEntryInput
            ): InitiativeEntry => {

                const entry:
                    InitiativeEntry = {

                    id:
                        crypto.randomUUID(),

                    name:
                        input.name,

                    initiative:
                        input.initiative,

                    initiativeModifier:
                        input.initiativeModifier ??
                        0,

                    movementSpeed:
                        input.movementSpeed ??
                        30,

                    pcPath:
                        input.pcPath,

                    createdAt:
                        Date.now(),

                    lastRoll:
                        input.lastRoll,
                };


                setState(
                    previous => ({

                        ...previous,

                        initiative: [
                            ...previous.initiative,
                            entry,
                        ],

                        resources: {
                            ...previous.resources,

                            [entry.id]:
                                createEmptyResources(
                                    entry.movementSpeed
                                ),
                        },

                    })
                );


                return entry;

            },
            []
        );


    const updateEntry =
        useCallback(
            (
                id: string,
                updates:
                    Partial<
                        Pick<
                            InitiativeEntry,
                            | "name"
                            | "initiative"
                            | "initiativeModifier"
                            | "movementSpeed"
                            | "pcPath"
                            | "lastRoll"
                        >
                    >
            ) => {

                setState(
                    previous => {

                        const nextInitiative =
                            previous.initiative.map(
                                entry =>
                                    entry.id ===
                                        id

                                        ? {
                                            ...entry,
                                            ...updates,
                                        }

                                        : entry
                            );


                        const updatedEntry =
                            nextInitiative.find(
                                entry =>
                                    entry.id ===
                                    id
                            );


                        let resources =
                            previous.resources;


                        if (
                            updatedEntry &&
                            updates.movementSpeed !==
                                undefined
                        ) {

                            const existing =
                                previous.resources[
                                    id
                                ];


                            resources = {
                                ...previous.resources,

                                [id]: {
                                    ...(
                                        existing ??
                                        createEmptyResources(
                                            updatedEntry.movementSpeed
                                        )
                                    ),

                                    movementMax:
                                        updatedEntry.movementSpeed,

                                    movementRemaining:
                                        previous.activeEntryId ===
                                            id

                                            ? Math.min(
                                                existing?.movementRemaining ??
                                                    updatedEntry.movementSpeed,
                                                updatedEntry.movementSpeed
                                            )

                                            : existing?.movementRemaining ??
                                                0,
                                },
                            };

                        }


                        return {
                            ...previous,

                            initiative:
                                nextInitiative,

                            resources,
                        };

                    }
                );

            },
            []
        );


    const removeEntry =
        useCallback(
            (
                id: string
            ) => {

                setState(
                    previous => {

                        const wasActive =
                            previous.active &&
                            previous.activeEntryId ===
                                id;


                        const initiative =
                            previous.initiative.filter(
                                entry =>
                                    entry.id !==
                                    id
                            );


                        const resources = {
                            ...previous.resources,
                        };

                        delete resources[
                            id
                        ];


                        if (
                            !wasActive
                        ) {

                            return {
                                ...previous,

                                initiative,

                                resources,
                            };

                        }


                        const next =
                            getEntryAfterRemoval(
                                previous.initiative,
                                id
                            );


                        if (
                            !next.nextId
                        ) {

                            return {
                                ...previous,

                                active:
                                    false,

                                round:
                                    0,

                                activeEntryId:
                                    undefined,

                                initiative,

                                resources,
                            };

                        }


                        const nextEntry =
                            initiative.find(
                                entry =>
                                    entry.id ===
                                    next.nextId
                            );


                        if (
                            nextEntry
                        ) {

                            resources[
                                nextEntry.id
                            ] =
                                createTurnResources(
                                    nextEntry.movementSpeed
                                );

                        }


                        return {
                            ...previous,

                            initiative,

                            resources,

                            activeEntryId:
                                next.nextId,

                            round:
                                previous.round +
                                (
                                    next.wrapped
                                        ? 1
                                        : 0
                                ),
                        };

                    }
                );

            },
            []
        );


    const recordInitiativeRoll =
        useCallback(
            (
                result:
                    RollResult,
                movementSpeed =
                    30
            ) => {

                setState(
                    previous => {

                        const matching =
                            result.pcPath

                                ? previous.initiative.find(
                                    entry =>
                                        entry.pcPath ===
                                        result.pcPath
                                )

                                : undefined;


                        if (
                            matching
                        ) {

                            return {
                                ...previous,

                                initiative:
                                    previous.initiative.map(
                                        entry =>
                                            entry.id ===
                                                matching.id

                                                ? {
                                                    ...entry,

                                                    name:
                                                        result.pcName ??
                                                        entry.name,

                                                    initiative:
                                                        result.total,

                                                    initiativeModifier:
                                                        result.modifier,

                                                    movementSpeed,

                                                    lastRoll:
                                                        result,
                                                }

                                                : entry
                                    ),

                                resources: {
                                    ...previous.resources,

                                    [matching.id]: {
                                        ...(
                                            previous.resources[
                                                matching.id
                                            ] ??
                                            createEmptyResources(
                                                movementSpeed
                                            )
                                        ),

                                        movementMax:
                                            movementSpeed,
                                    },
                                },
                            };

                        }


                        const entry:
                            InitiativeEntry = {

                            id:
                                crypto.randomUUID(),

                            name:
                                result.pcName ??
                                result.label ??
                                "Initiative",

                            initiative:
                                result.total,

                            initiativeModifier:
                                result.modifier,

                            movementSpeed,

                            pcPath:
                                result.pcPath,

                            createdAt:
                                Date.now(),

                            lastRoll:
                                result,
                        };


                        return {
                            ...previous,

                            initiative: [
                                ...previous.initiative,
                                entry,
                            ],

                            resources: {
                                ...previous.resources,

                                [entry.id]:
                                    createEmptyResources(
                                        movementSpeed
                                    ),
                            },
                        };

                    }
                );

            },
            []
        );


    // ========================================================
    // Combat Flow
    // ========================================================

    const startCombat =
        useCallback(() => {

            setState(
                previous => {

                    const sorted =
                        sortInitiative(
                            previous.initiative
                        );


                    if (
                        sorted.length ===
                        0
                    ) {

                        return previous;

                    }


                    const first =
                        sorted[0];


                    const resources:
                        Record<
                            string,
                            TurnResources
                        > = {};


                    for (
                        const entry
                        of previous.initiative
                    ) {

                        resources[
                            entry.id
                        ] =
                            createEmptyResources(
                                entry.movementSpeed
                            );

                    }


                    resources[
                        first.id
                    ] =
                        createTurnResources(
                            first.movementSpeed
                        );


                    return {
                        ...previous,

                        active:
                            true,

                        round:
                            1,

                        activeEntryId:
                            first.id,

                        resources,
                    };

                }
            );

        }, []);


    const endCombat =
        useCallback(() => {

            setState(
                previous => {

                    const resources:
                        Record<
                            string,
                            TurnResources
                        > = {};


                    for (
                        const entry
                        of previous.initiative
                    ) {

                        resources[
                            entry.id
                        ] =
                            createEmptyResources(
                                entry.movementSpeed
                            );

                    }


                    return {
                        ...previous,

                        active:
                            false,

                        round:
                            0,

                        activeEntryId:
                            undefined,

                        resources,
                    };

                }
            );

        }, []);


    const endTurn =
        useCallback(() => {

            setState(
                previous => {

                    if (
                        !previous.active ||
                        !previous.activeEntryId
                    ) {

                        return previous;

                    }


                    const sorted =
                        sortInitiative(
                            previous.initiative
                        );


                    if (
                        sorted.length ===
                        0
                    ) {

                        return {
                            ...previous,

                            active:
                                false,

                            round:
                                0,

                            activeEntryId:
                                undefined,
                        };

                    }


                    const currentIndex =
                        sorted.findIndex(
                            entry =>
                                entry.id ===
                                previous.activeEntryId
                        );


                    const safeIndex =
                        currentIndex >=
                            0

                            ? currentIndex

                            : 0;


                    const wrapped =
                        safeIndex >=
                        sorted.length -
                            1;


                    const nextIndex =
                        wrapped

                            ? 0

                            : safeIndex +
                                1;


                    const next =
                        sorted[
                            nextIndex
                        ];


                    return {
                        ...previous,

                        activeEntryId:
                            next.id,

                        round:
                            previous.round +
                            (
                                wrapped
                                    ? 1
                                    : 0
                            ),

                        resources: {
                            ...previous.resources,

                            [next.id]:
                                createTurnResources(
                                    next.movementSpeed
                                ),
                        },
                    };

                }
            );

        }, []);


    // ========================================================
    // Turn Resource Spending
    // ========================================================

    const spendMovement =
        useCallback(
            (
                entryId:
                    string,
                amount:
                    number
            ) => {

                const spend =
                    Math.max(
                        0,
                        amount
                    );


                setState(
                    previous => {

                        const current =
                            previous.resources[
                                entryId
                            ];


                        if (
                            !current ||
                            spend <=
                                0 ||
                            current.movementRemaining <
                                spend
                        ) {

                            return previous;

                        }


                        return {
                            ...previous,

                            resources: {
                                ...previous.resources,

                                [entryId]: {
                                    ...current,

                                    movementRemaining:
                                        current.movementRemaining -
                                        spend,
                                },
                            },
                        };

                    }
                );

            },
            []
        );


    const spendAction =
        useCallback(
            (
                entryId:
                    string
            ) => {

                setState(
                    previous => {

                        const current =
                            previous.resources[
                                entryId
                            ];


                        if (
                            !current ||
                            current.actions <=
                                0
                        ) {

                            return previous;

                        }


                        return {
                            ...previous,

                            resources: {
                                ...previous.resources,

                                [entryId]: {
                                    ...current,

                                    actions:
                                        current.actions -
                                        1,
                                },
                            },
                        };

                    }
                );

            },
            []
        );


    const spendBonusAction =
        useCallback(
            (
                entryId:
                    string
            ) => {

                setState(
                    previous => {

                        const current =
                            previous.resources[
                                entryId
                            ];


                        if (
                            !current ||
                            current.bonusActions <=
                                0
                        ) {

                            return previous;

                        }


                        return {
                            ...previous,

                            resources: {
                                ...previous.resources,

                                [entryId]: {
                                    ...current,

                                    bonusActions:
                                        current.bonusActions -
                                        1,
                                },
                            },
                        };

                    }
                );

            },
            []
        );


    const spendReaction =
        useCallback(
            (
                entryId:
                    string
            ) => {

                setState(
                    previous => {

                        const current =
                            previous.resources[
                                entryId
                            ];


                        if (
                            !current ||
                            current.reactions <=
                                0
                        ) {

                            return previous;

                        }


                        return {
                            ...previous,

                            resources: {
                                ...previous.resources,

                                [entryId]: {
                                    ...current,

                                    reactions:
                                        current.reactions -
                                        1,
                                },
                            },
                        };

                    }
                );

            },
            []
        );


    const spendObjectInteraction =
        useCallback(
            (
                entryId:
                    string
            ) => {

                setState(
                    previous => {

                        const current =
                            previous.resources[
                                entryId
                            ];


                        if (!current) {

                            return previous;

                        }


                        /*
                         * First object interaction is free.
                         * Further object interactions consume a
                         * normal Action if one remains.
                         */
                        if (
                            current.objectInteractions >
                            0
                        ) {

                            return {
                                ...previous,

                                resources: {
                                    ...previous.resources,

                                    [entryId]: {
                                        ...current,

                                        objectInteractions:
                                            current.objectInteractions -
                                            1,
                                    },
                                },
                            };

                        }


                        if (
                            current.actions >
                            0
                        ) {

                            return {
                                ...previous,

                                resources: {
                                    ...previous.resources,

                                    [entryId]: {
                                        ...current,

                                        actions:
                                            current.actions -
                                            1,
                                    },
                                },
                            };

                        }


                        return previous;

                    }
                );

            },
            []
        );


    // ========================================================
    // PCS Resource Sync
    // ========================================================

    const syncPCSResources =
        useCallback(
            (
                pcPath:
                    string,
                resources:
                    PCSCombatResources
            ) => {

                setState(
                    previous => {

                        const existing =
                            previous.pcsResources[
                                pcPath
                            ];


                        if (
                            existing &&
                            existing.hp ===
                                resources.hp &&
                            existing.sp ===
                                resources.sp &&
                            existing.movementSpeed ===
                                resources.movementSpeed
                        ) {

                            return previous;

                        }


                        const matchingEntry =
                            previous.initiative.find(
                                entry =>
                                    entry.pcPath ===
                                    pcPath
                            );


                        let turnResources =
                            previous.resources;


                        if (
                            matchingEntry &&
                            matchingEntry.movementSpeed !==
                                resources.movementSpeed
                        ) {

                            const existingTurn =
                                previous.resources[
                                    matchingEntry.id
                                ];


                            turnResources = {
                                ...previous.resources,

                                [matchingEntry.id]: {
                                    ...(
                                        existingTurn ??
                                        createEmptyResources(
                                            resources.movementSpeed
                                        )
                                    ),

                                    movementMax:
                                        resources.movementSpeed,

                                    movementRemaining:
                                        previous.activeEntryId ===
                                            matchingEntry.id

                                            ? Math.min(
                                                existingTurn?.movementRemaining ??
                                                    resources.movementSpeed,
                                                resources.movementSpeed
                                            )

                                            : existingTurn?.movementRemaining ??
                                                0,
                                },
                            };

                        }


                        return {
                            ...previous,

                            initiative:
                                matchingEntry

                                    ? previous.initiative.map(
                                        entry =>
                                            entry.id ===
                                                matchingEntry.id

                                                ? {
                                                    ...entry,

                                                    movementSpeed:
                                                        resources.movementSpeed,
                                                }

                                                : entry
                                    )

                                    : previous.initiative,

                            resources:
                                turnResources,

                            pcsResources: {
                                ...previous.pcsResources,

                                [pcPath]:
                                    resources,
                            },
                        };

                    }
                );

            },
            []
        );


    // ========================================================
    // Queries
    // ========================================================

    const getTurnResources =
        useCallback(
            (
                entryId:
                    string
            ) =>
                state.resources[
                    entryId
                ] ??
                null,
            [
                state.resources,
            ]
        );


    const getPCSResources =
        useCallback(
            (
                pcPath?:
                    string |
                    null
            ) => {

                if (!pcPath) {

                    return null;

                }


                return (
                    state.pcsResources[
                        pcPath
                    ] ??
                    null
                );

            },
            [
                state.pcsResources,
            ]
        );


    const isTurnForPCS =
        useCallback(
            (
                pcPath?:
                    string |
                    null
            ) => {

                if (
                    !pcPath ||
                    !state.active ||
                    !activeEntry
                ) {

                    return false;

                }


                return (
                    activeEntry.pcPath ===
                    pcPath
                );

            },
            [
                state.active,
                activeEntry,
            ]
        );


    // ========================================================
    // Provider
    // ========================================================

    return (

        <CombatContext.Provider
            value={{

                state,

                sortedEntries,

                activeEntry,

                initiativeWindowOpen,

                openInitiativeWindow,

                closeInitiativeWindow,

                addEntry,

                updateEntry,

                removeEntry,

                recordInitiativeRoll,

                startCombat,

                endCombat,

                endTurn,

                spendMovement,

                spendAction,

                spendBonusAction,

                spendReaction,

                spendObjectInteraction,

                getTurnResources,

                syncPCSResources,

                getPCSResources,

                isTurnForPCS,

            }}
        >

            {children}

        </CombatContext.Provider>

    );

}


// ============================================================
// Hook
// ============================================================

// eslint-disable-next-line react-refresh/only-export-components
export function useCombat() {

    const context =
        useContext(
            CombatContext
        );


    if (!context) {

        throw new Error(
            "useCombat must be used within a CombatProvider"
        );

    }


    return context;

}
