import {
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    useRoll,
} from "../../context/RollContext";

import {
    useArchivist,
} from "../../context/ArchivistContext";

import {
    useCombat,
} from "../../context/CombatContext";

import {
    expressionNeedsPCS,
} from "./pcsRollVariables";

import type {
    RollMode,
    RollResult,
} from "./types";


// ============================================================
// Types
// ============================================================

type Props = {
    onClose: () => void;
};


type RollVaultFile = {
    type: string;

    name: string;

    path: string;
};


// ============================================================
// Helpers
// ============================================================

function formatMode(
    mode: RollMode
): string {

    switch (mode) {

        case "advantage":
            return "Advantage";

        case "disadvantage":
            return "Disadvantage";

        default:
            return "Normal";

    }

}


function formatSigned(
    value: number
): string {

    if (
        value > 0
    ) {

        return `+${value}`;

    }


    return String(
        value
    );

}


function formatModifier(
    modifier: number
): string {

    if (
        modifier > 0
    ) {

        return ` + ${modifier}`;

    }


    if (
        modifier < 0
    ) {

        return ` - ${Math.abs(
            modifier
        )}`;

    }


    return "";

}


function getRollTitle(
    result: RollResult
): string {

    const label =
        result.label?.trim() ||
        result.skill?.trim() ||
        result.dice;


    if (
        result.pcName?.trim()
    ) {

        return `${result.pcName.trim()} ${label}:${result.total}`;

    }


    return `${label}:${result.total}`;

}


function getRollWork(
    result: RollResult
): string {

    const rollWork =
        result.groups &&
        result.groups.length > 0

            ? result.groups
                .map(
                    group => {

                        if (
                            group.rolls.length >
                            1
                        ) {

                            return `[${
                                group.rolls.join(
                                    ", "
                                )
                            }] → ${
                                group.selected
                            }`;

                        }


                        return `${group.selected}`;

                    }
                )
                .join(
                    " + "
                )

            : result.rolls.length > 0

            ? result.rolls.join(
                " + "
            )

            : `${result.roll}`;


    /*
     * New expression-aware rolls retain both:
     *   - flat modifier
     *   - resolved modifier expression
     *
     * Old history falls back to result.modifier.
     */
    if (
        result.resolvedModifierExpression
    ) {

        const baseModifier =
            result.baseModifier ??
            0;


        const basePart =
            baseModifier !== 0

                ? formatModifier(
                    baseModifier
                )

                : "";


        return `${
            rollWork
        }${
            basePart
        } + (${
            result.resolvedModifierExpression
        }) = ${
            result.total
        }`;

    }


    return `${
        rollWork
    }${
        formatModifier(
            result.modifier
        )
    } = ${
        result.total
    }`;

}


function getPCSNameFromFile(
    file:
        RollVaultFile
): string {

    return file.name.replace(
        /\.pcs$/i,
        ""
    );

}


// ============================================================
// Component
// ============================================================

export default function RollWindow({
    onClose,
}: Props) {

    const {
        roll,
        history,
        rollDraft,
        updateRollDraft,
    } = useRoll();


    const {
        recordInitiativeRoll,
    } = useCombat();


    const vaultIndex =
        useArchivist() as
            RollVaultFile[];


    const pcsFiles =
        useMemo(
            () =>
                vaultIndex
                    .filter(
                        item =>
                            item.type ===
                                "file" &&
                            item.name
                                .toLowerCase()
                                .endsWith(
                                    ".pcs"
                                )
                    )
                    .sort(
                        (
                            left,
                            right
                        ) =>
                            left.name.localeCompare(
                                right.name
                            )
                    ),
            [
                vaultIndex,
            ]
        );


    const needsPCS =
        expressionNeedsPCS(
            rollDraft.modifierExpression
        );


    const hasPCSContext =
        Boolean(
            rollDraft.pcData ||
            rollDraft.pcPath
        );


    const [
        lastResult,
        setLastResult,
    ] = useState<
        RollResult |
        null
    >(null);


    const [
        errorMessage,
        setErrorMessage,
    ] = useState<
        string |
        null
    >(null);


    // ========================================================
    // Close With Escape
    // ========================================================

    useEffect(() => {

        function handleKeyDown(
            event: KeyboardEvent
        ) {

            if (
                event.key ===
                "Escape"
            ) {

                onClose();

            }

        }


        window.addEventListener(
            "keydown",
            handleKeyDown
        );


        return () => {

            window.removeEventListener(
                "keydown",
                handleKeyDown
            );

        };

    }, [
        onClose,
    ]);


    // ========================================================
    // Roll
    // ========================================================

    async function handleRoll() {

        setErrorMessage(
            null
        );


        if (
            needsPCS &&
            !hasPCSContext
        ) {

            setErrorMessage(
                "This modifier expression uses character variables. Select a PCS before rolling."
            );

            return;

        }


        try {

            const result =
                await roll(
                    rollDraft
                );


            if (
                result.purpose ===
                "initiative"
            ) {

                recordInitiativeRoll(
                    result,
                    result.movementSpeed ??
                    30
                );

            }


            setLastResult(
                result
            );

        }

        catch (error) {

            const message =
                error instanceof
                    Error

                    ? error.message

                    : String(
                        error
                    );


            console.error(
                "Roll failed",
                error
            );


            setErrorMessage(
                message
            );

        }

    }


    // ========================================================
    // Render
    // ========================================================

    return (

        <div
            className="modal-backdrop roll-backdrop"
            onMouseDown={(event) => {

                if (
                    event.target ===
                    event.currentTarget
                ) {

                    onClose();

                }

            }}
        >

            <div
                className="create-modal roll-window"
            >

                <div
                    className="roll-window-header"
                >

                    <h2>
                        🎲 Dice Roller
                    </h2>

                    <button
                        type="button"
                        onClick={onClose}
                    >
                        ✕
                    </button>

                </div>


                {/* ==========================================
                    PCS Source
                ========================================== */}

                {
                    rollDraft.pcName && (
                        <div
                            className="roll-source"
                        >
                            Character:{" "}
                            <strong>
                                {
                                    rollDraft.pcName
                                }
                            </strong>
                        </div>
                    )
                }


                {/* ==========================================
                    Dice
                ========================================== */}

                <label>

                    Dice

                    <input
                        type="text"
                        value={
                            rollDraft.dice ??
                            "d20"
                        }
                        onChange={(event) =>
                            updateRollDraft({
                                dice:
                                    event.target.value,
                            })
                        }
                        placeholder="d20"
                    />

                </label>


                {/* ==========================================
                    Flat Modifier
                ========================================== */}

                <label>

                    Flat Modifier

                    <input
                        type="number"
                        value={
                            rollDraft.modifier ??
                            0
                        }
                        onChange={(event) =>
                            updateRollDraft({
                                modifier:
                                    Number(
                                        event.target.value
                                    ) || 0,
                            })
                        }
                    />

                </label>


                {/* ==========================================
                    Modifier Expression
                ========================================== */}

                <label>

                    Modifier Expression

                    <input
                        type="text"
                        value={
                            rollDraft.modifierExpression ??
                            ""
                        }
                        onChange={(event) =>
                            updateRollDraft({
                                modifierExpression:
                                    event.target.value,
                            })
                        }
                        placeholder="3-STR, PB+DEX, Athletics+2"
                    />

                </label>

                <small>
                    Supports +, -, *, /, parentheses, PCS stats,
                    saves, skills, PB, Plvl, Tlvl, and ClassLvl.
                </small>


                {/* ==========================================
                    PCS Selector
                ========================================== */}

                {
                    needsPCS && (

                        <label>

                            Character Reference

                            <select
                                value={
                                    rollDraft.pcPath ??
                                    ""
                                }
                                onChange={(event) => {

                                    const path =
                                        event.target.value;


                                    if (!path) {

                                        updateRollDraft({
                                            pcPath:
                                                undefined,

                                            pcName:
                                                undefined,

                                            pcData:
                                                undefined,
                                        });

                                        return;

                                    }


                                    const file =
                                        pcsFiles.find(
                                            item =>
                                                item.path ===
                                                path
                                        );


                                    updateRollDraft({
                                        pcPath:
                                            path,

                                        pcName:
                                            file

                                                ? getPCSNameFromFile(
                                                    file
                                                )

                                                : rollDraft.pcName,

                                        /*
                                         * Selecting a file manually
                                         * means future resolution reads
                                         * the chosen file from disk.
                                         */
                                        pcData:
                                            undefined,
                                    });

                                }}
                            >

                                <option value="">
                                    Select a PCS...
                                </option>

                                {
                                    pcsFiles.map(
                                        file => (

                                            <option
                                                key={
                                                    file.path
                                                }
                                                value={
                                                    file.path
                                                }
                                            >
                                                {
                                                    getPCSNameFromFile(
                                                        file
                                                    )
                                                }
                                            </option>

                                        )
                                    )
                                }

                            </select>

                        </label>

                    )
                }


                {/* ==========================================
                    Mode
                ========================================== */}

                <label>

                    Roll Mode

                    <select
                        value={
                            rollDraft.mode ??
                            "normal"
                        }
                        onChange={(event) =>
                            updateRollDraft({
                                mode:
                                    event.target
                                        .value as
                                        RollMode,
                            })
                        }
                    >

                        <option value="normal">
                            Normal
                        </option>

                        <option value="advantage">
                            Advantage
                        </option>

                        <option value="disadvantage">
                            Disadvantage
                        </option>

                    </select>

                </label>


                {/* ==========================================
                    Label
                ========================================== */}

                <label>

                    Label

                    <input
                        type="text"
                        value={
                            rollDraft.label ??
                            ""
                        }
                        onChange={(event) =>
                            updateRollDraft({
                                label:
                                    event.target.value,
                            })
                        }
                    />

                </label>


                {/* ==========================================
                    Error
                ========================================== */}

                {
                    errorMessage && (

                        <div
                            className="roll-error"
                        >
                            {
                                errorMessage
                            }
                        </div>

                    )
                }


                {/* ==========================================
                    Roll Button
                ========================================== */}

                <button
                    type="button"
                    onClick={() => {
                        void handleRoll();
                    }}
                >
                    🎲 Roll
                </button>


                {/* ==========================================
                    Result
                ========================================== */}

                {
                    lastResult && (

                        <div
                            className="roll-result"
                        >

                            <h3>
                                {
                                    getRollTitle(
                                        lastResult
                                    )
                                }
                            </h3>

                            <div>
                                {
                                    formatMode(
                                        lastResult.mode
                                    )
                                }
                            </div>


                            {
                                lastResult.modifierExpression && (

                                    <div
                                        className="roll-modifier-resolution"
                                    >
                                        Modifier:{" "}
                                        {
                                            lastResult.modifierExpression
                                        }
                                        {" → "}
                                        {
                                            lastResult.resolvedModifierExpression ??
                                            "unresolved"
                                        }
                                        {" = "}
                                        {
                                            formatSigned(
                                                lastResult.expressionModifier ??
                                                0
                                            )
                                        }
                                    </div>

                                )
                            }


                            <div
                                className="roll-result-work"
                            >
                                {
                                    getRollWork(
                                        lastResult
                                    )
                                }
                            </div>

                            <strong>
                                Total:{" "}
                                {
                                    lastResult.total
                                }
                            </strong>

                        </div>

                    )
                }


                {/* ==========================================
                    History
                ========================================== */}

                <div
                    className="roll-history"
                >

                    <h3>
                        Recent Rolls
                    </h3>

                    {

                        history.length === 0

                            ? (

                                <p>
                                    No rolls yet.
                                </p>

                            )

                            : (

                                history
                                    .slice(
                                        0,
                                        10
                                    )
                                    .map(
                                        result => (

                                            <div
                                                key={
                                                    result.id
                                                }
                                                className="roll-history-item"
                                            >

                                                <div>

                                                    <div
                                                        className="roll-history-title"
                                                    >
                                                        {
                                                            getRollTitle(
                                                                result
                                                            )
                                                        }
                                                    </div>

                                                    <div
                                                        className="roll-history-mode"
                                                    >
                                                        {
                                                            formatMode(
                                                                result.mode
                                                            )
                                                        }
                                                    </div>

                                                    <div
                                                        className="roll-history-work"
                                                    >
                                                        {
                                                            getRollWork(
                                                                result
                                                            )
                                                        }
                                                    </div>

                                                </div>

                                            </div>

                                        )
                                    )

                            )

                    }

                </div>

            </div>

        </div>

    );

}
