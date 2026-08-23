import {
    createContext,
    useCallback,
    useContext,
    useState,
    type ReactNode,
} from "react";

import {
    performRoll,
} from "../components/Roller/rollEngine";

import {
    resolveModifierExpression,
} from "../components/Roller/pcsRollVariables";

import type {
    RollOptions,
    RollResult,
} from "../components/Roller/types";


// ============================================================
// Types
// ============================================================

export type RollHistory = RollResult[];


type RollContextValue = {

    history: RollHistory;

    roll: (
        options: RollOptions
    ) => Promise<RollResult>;

    clearHistory: () => Promise<void>;

    refreshHistory: () => Promise<void>;

    rollWindowOpen: boolean;

    rollDraft: RollOptions;

    updateRollDraft: (
        updates: Partial<RollOptions>
    ) => void;

    openRollWindow: (
        prefill?: Partial<RollOptions>
    ) => void;

    closeRollWindow: () => void;

};


// ============================================================
// Defaults
// ============================================================

const DEFAULT_ROLL_DRAFT: RollOptions = {

    dice:
        "d20",

    modifier:
        0,

    modifierExpression:
        "",

    mode:
        "normal",

    label:
        "Roll",

};


// ============================================================
// Context
// ============================================================

const RollContext =
    createContext<
        RollContextValue | undefined
    >(undefined);


// ============================================================
// Provider
// ============================================================

type RollProviderProps = {
    children: ReactNode;
};


export function RollProvider({
    children,
}: RollProviderProps) {

    const [
        history,
        setHistory,
    ] = useState<RollHistory>([]);


    const [
        rollWindowOpen,
        setRollWindowOpen,
    ] = useState(false);


    const [
        rollDraft,
        setRollDraft,
    ] = useState<RollOptions>(
        DEFAULT_ROLL_DRAFT
    );


    // ========================================================
    // Roll Draft
    // ========================================================

    const updateRollDraft =
        useCallback(
            (
                updates:
                    Partial<RollOptions>
            ) => {

                setRollDraft(
                    previous => ({
                        ...previous,
                        ...updates,
                    })
                );

            },
            []
        );


    // ========================================================
    // Open / Close Roll Window
    // ========================================================

    const openRollWindow =
        useCallback(
            (
                prefill?:
                    Partial<RollOptions>
            ) => {

                setRollDraft({
                    ...DEFAULT_ROLL_DRAFT,
                    ...prefill,
                });

                setRollWindowOpen(
                    true
                );

            },
            []
        );


    const closeRollWindow =
        useCallback(() => {

            setRollWindowOpen(
                false
            );

        }, []);


    // ========================================================
    // Refresh History
    // ========================================================

    const refreshHistory =
        useCallback(
            async () => {

                try {

                    const stored =
                        await window
                            .gardenOfMars
                            .getRollHistory();


                    setHistory(
                        (stored ?? []) as
                            RollHistory
                    );

                }

                catch (error) {

                    console.error(
                        "Failed to load roll history",
                        error
                    );

                }

            },
            []
        );


    // ========================================================
    // Roll
    // ========================================================

    const roll =
        useCallback(
            async (
                options:
                    RollOptions
            ) => {

                const baseModifier =
                    options.modifier ??
                    0;


                const expression =
                    await resolveModifierExpression({

                        expression:
                            options.modifierExpression,

                        pcPath:
                            options.pcPath,

                        pcData:
                            options.pcData,

                    });


                const expressionModifier =
                    expression?.value ??
                    0;


                const finalModifier =
                    baseModifier +
                    expressionModifier;


                const result =
                    performRoll({

                        ...options,

                        /*
                         * Never persist the live PCS snapshot.
                         */
                        pcData:
                            undefined,

                        modifier:
                            finalModifier,

                        baseModifier,

                        expressionModifier,

                        resolvedModifierExpression:
                            expression?.display,

                        resolvedVariables:
                            expression?.variables,

                        pcName:
                            options.pcName ??
                            expression?.pcName,

                    });


                try {

                    await window
                        .gardenOfMars
                        .addRollHistory(
                            result
                        );

                }

                catch (error) {

                    console.error(
                        "Failed to save roll history",
                        error
                    );

                }


                setHistory(
                    previous => [
                        result,
                        ...previous,
                    ]
                );


                return result;

            },
            []
        );


    // ========================================================
    // Clear History
    // ========================================================

    const clearHistory =
        useCallback(
            async () => {

                try {

                    await window
                        .gardenOfMars
                        .clearRollHistory();

                }

                catch (error) {

                    console.error(
                        "Failed to clear roll history",
                        error
                    );

                }


                setHistory([]);

            },
            []
        );


    // ========================================================
    // Provider
    // ========================================================

    return (

        <RollContext.Provider
            value={{

                history,

                roll,

                clearHistory,

                refreshHistory,

                rollWindowOpen,

                rollDraft,

                updateRollDraft,

                openRollWindow,

                closeRollWindow,

            }}
        >

            {children}

        </RollContext.Provider>

    );

}


// ============================================================
// Hook
// ============================================================

// eslint-disable-next-line react-refresh/only-export-components
export function useRoll() {

    const context =
        useContext(
            RollContext
        );


    if (!context) {

        throw new Error(
            "useRoll must be used within a RollProvider"
        );

    }


    return context;

}
