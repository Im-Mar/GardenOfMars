import {
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    useCombat,
} from "../../context/CombatContext";

import {
    useRoll,
} from "../../context/RollContext";

import {
    useArchivist,
} from "../../context/ArchivistContext";

import {
    resolveModifierExpression,
} from "../Roller/pcsRollVariables";

import type {
    InitiativeEntry,
} from "./combatTypes";

import "./combat.css";


// ============================================================
// Types
// ============================================================

type Props = {
    onClose: () => void;

    onOpenPCS?: (
        path: string
    ) => void;
};


type CombatVaultFile = {
    type: string;

    name: string;

    path: string;
};


// ============================================================
// Helpers
// ============================================================

function getPCSName(
    file:
        CombatVaultFile
): string {

    return file.name.replace(
        /\.pcs$/i,
        ""
    );

}


function parseNumber(
    value: string,
    fallback = 0
): number {

    const parsed =
        Number(
            value
        );


    return Number.isFinite(
        parsed
    )
        ? parsed
        : fallback;

}


// ============================================================
// Component
// ============================================================

export default function InitiativePage({
    onClose,
    onOpenPCS,
}: Props) {

    const {
        state,
        sortedEntries,
        activeEntry,
        addEntry,
        updateEntry,
        removeEntry,
        recordInitiativeRoll,
        startCombat,
        endCombat,
        endTurn,
        getTurnResources,
        getPCSResources,
    } = useCombat();


    const {
        roll,
    } = useRoll();


    const vaultIndex =
        useArchivist() as
            CombatVaultFile[];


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


    const [
        selectedPCSPath,
        setSelectedPCSPath,
    ] = useState("");


    const [
        manualName,
        setManualName,
    ] = useState("");


    const [
        manualInitiative,
        setManualInitiative,
    ] = useState("10");


    const [
        manualModifier,
        setManualModifier,
    ] = useState("0");


    const [
        manualMovement,
        setManualMovement,
    ] = useState("30");


    const [
        errorMessage,
        setErrorMessage,
    ] = useState<
        string |
        null
    >(null);


    // ========================================================
    // Escape to Close
    // ========================================================

    useEffect(() => {

        function handleKeyDown(
            event:
                KeyboardEvent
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
    // PCS Initiative
    // ========================================================

    async function rollPCSInitiative() {

        setErrorMessage(
            null
        );


        const file =
            pcsFiles.find(
                item =>
                    item.path ===
                    selectedPCSPath
            );


        if (!file) {

            setErrorMessage(
                "Select a PCS first."
            );

            return;

        }


        try {

            const movementModifier =
                await resolveModifierExpression({

                    expression:
                        "MovementSpeed",

                    pcPath:
                        file.path,

                });


            const movementSpeed =
                Math.max(
                    0,
                    30 +
                    (
                        movementModifier?.value ??
                        0
                    ) *
                    5
                );


            const result =
                await roll({

                    dice:
                        "d20",

                    modifierExpression:
                        "Initiative",

                    mode:
                        "normal",

                    pcName:
                        getPCSName(
                            file
                        ),

                    pcPath:
                        file.path,

                    label:
                        "Initiative",

                    purpose:
                        "initiative",

                    movementSpeed,

                });


            recordInitiativeRoll(
                result,
                movementSpeed
            );


            setSelectedPCSPath(
                ""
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
                "Failed to roll PCS initiative",
                error
            );


            setErrorMessage(
                message
            );

        }

    }


    // ========================================================
    // Manual Entry
    // ========================================================

    function addManualEntry() {

        const name =
            manualName.trim();


        if (!name) {

            setErrorMessage(
                "Manual initiative entries need a name."
            );

            return;

        }


        setErrorMessage(
            null
        );


        addEntry({

            name,

            initiative:
                parseNumber(
                    manualInitiative,
                    0
                ),

            initiativeModifier:
                parseNumber(
                    manualModifier,
                    0
                ),

            movementSpeed:
                Math.max(
                    0,
                    parseNumber(
                        manualMovement,
                        30
                    )
                ),

        });


        setManualName(
            ""
        );

        setManualInitiative(
            "10"
        );

        setManualModifier(
            "0"
        );

        setManualMovement(
            "30"
        );

    }


    // ========================================================
    // Reroll
    // ========================================================

    async function rerollEntry(
        entry:
            InitiativeEntry
    ) {

        setErrorMessage(
            null
        );


        try {

            if (
                entry.pcPath
            ) {

                const movementModifier =
                    await resolveModifierExpression({

                        expression:
                            "MovementSpeed",

                        pcPath:
                            entry.pcPath,

                    });


                const movementSpeed =
                    Math.max(
                        0,
                        30 +
                        (
                            movementModifier?.value ??
                            0
                        ) *
                        5
                    );


                const result =
                    await roll({

                        dice:
                            "d20",

                        modifierExpression:
                            "Initiative",

                        mode:
                            "normal",

                        pcName:
                            entry.name,

                        pcPath:
                            entry.pcPath,

                        label:
                            "Initiative",

                        purpose:
                            "initiative",

                        movementSpeed,

                    });


                updateEntry(
                    entry.id,
                    {
                        initiative:
                            result.total,

                        initiativeModifier:
                            result.modifier,

                        movementSpeed,

                        lastRoll:
                            result,
                    }
                );

                return;

            }


            const result =
                await roll({

                    dice:
                        "d20",

                    modifier:
                        entry.initiativeModifier,

                    mode:
                        "normal",

                    pcName:
                        entry.name,

                    label:
                        "Initiative",

                });


            updateEntry(
                entry.id,
                {
                    initiative:
                        result.total,

                    lastRoll:
                        result,
                }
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
                "Failed to reroll initiative",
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
            className="modal-backdrop combat-backdrop"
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
                className="create-modal initiative-window"
            >

                <div
                    className="combat-window-header"
                >

                    <div>

                        <h2>
                            ⚔ Initiative
                        </h2>

                        <div
                            className="combat-round-label"
                        >
                            {
                                state.active
                                    ? `Round ${state.round}`
                                    : "Combat not started"
                            }
                        </div>

                    </div>


                    <button
                        type="button"
                        onClick={
                            onClose
                        }
                        aria-label="Close Initiative"
                    >
                        ✕
                    </button>

                </div>


                {/* ==========================================
                    Add PCS
                ========================================== */}

                <section
                    className="combat-panel"
                >

                    <h3>
                        Roll PCS Initiative
                    </h3>

                    <div
                        className="combat-inline-row"
                    >

                        <select
                            value={
                                selectedPCSPath
                            }
                            onChange={(event) =>
                                setSelectedPCSPath(
                                    event.target.value
                                )
                            }
                        >

                            <option value="">
                                Select character...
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
                                                getPCSName(
                                                    file
                                                )
                                            }
                                        </option>

                                    )
                                )
                            }

                        </select>


                        <button
                            type="button"
                            onClick={() => {
                                void rollPCSInitiative();
                            }}
                        >
                            🎲 Roll Initiative
                        </button>

                    </div>

                </section>


                {/* ==========================================
                    Add Manual
                ========================================== */}

                <section
                    className="combat-panel"
                >

                    <h3>
                        Add Manual Entry
                    </h3>

                    <div
                        className="combat-manual-grid"
                    >

                        <label>
                            Name
                            <input
                                value={
                                    manualName
                                }
                                onChange={(event) =>
                                    setManualName(
                                        event.target.value
                                    )
                                }
                                placeholder="Goblin Captain"
                            />
                        </label>


                        <label>
                            Initiative
                            <input
                                type="number"
                                value={
                                    manualInitiative
                                }
                                onChange={(event) =>
                                    setManualInitiative(
                                        event.target.value
                                    )
                                }
                            />
                        </label>


                        <label>
                            Modifier
                            <input
                                type="number"
                                value={
                                    manualModifier
                                }
                                onChange={(event) =>
                                    setManualModifier(
                                        event.target.value
                                    )
                                }
                            />
                        </label>


                        <label>
                            Movement
                            <input
                                type="number"
                                value={
                                    manualMovement
                                }
                                onChange={(event) =>
                                    setManualMovement(
                                        event.target.value
                                    )
                                }
                            />
                        </label>

                    </div>


                    <button
                        type="button"
                        onClick={
                            addManualEntry
                        }
                    >
                        ＋ Add Entry
                    </button>

                </section>


                {
                    errorMessage && (

                        <div
                            className="combat-error"
                        >
                            {
                                errorMessage
                            }
                        </div>

                    )
                }


                {/* ==========================================
                    Initiative Controls
                ========================================== */}

                <div
                    className="combat-toolbar"
                >

                    {
                        state.active

                            ? (

                                <button
                                    type="button"
                                    onClick={
                                        endCombat
                                    }
                                >
                                    ■ End Combat
                                </button>

                            )

                            : (

                                <button
                                    type="button"
                                    disabled={
                                        sortedEntries.length ===
                                        0
                                    }
                                    onClick={
                                        startCombat
                                    }
                                >
                                    ▶ Start Combat
                                </button>

                            )
                    }


                    {
                        state.active &&
                        activeEntry && (

                            <button
                                type="button"
                                onClick={
                                    endTurn
                                }
                            >
                                End {activeEntry.name}'s Turn →
                            </button>

                        )
                    }

                </div>


                {/* ==========================================
                    Active Turn Resources
                ========================================== */}

                {
                    state.active &&
                    activeEntry && (() => {

                        const turn =
                            getTurnResources(
                                activeEntry.id
                            );


                        const pcs =
                            getPCSResources(
                                activeEntry.pcPath
                            );


                        return (

                            <section
                                className="active-combat-resource-card"
                            >

                                <div
                                    className="active-combat-resource-header"
                                >

                                    <div>

                                        <span>
                                            ACTIVE TURN
                                        </span>

                                        <strong>
                                            {
                                                activeEntry.name
                                            }
                                        </strong>

                                    </div>


                                    <span>
                                        Round {
                                            state.round
                                        }
                                    </span>

                                </div>


                                <div
                                    className="active-combat-resource-grid"
                                >

                                    <div
                                        className="active-combat-resource"
                                    >
                                        <span>
                                            HP
                                        </span>

                                        <strong>
                                            {
                                                pcs
                                                    ? pcs.hp
                                                    : "—"
                                            }
                                        </strong>
                                    </div>


                                    <div
                                        className="active-combat-resource"
                                    >
                                        <span>
                                            SP
                                        </span>

                                        <strong>
                                            {
                                                pcs
                                                    ? pcs.sp
                                                    : "—"
                                            }
                                        </strong>
                                    </div>


                                    <div
                                        className="active-combat-resource"
                                    >
                                        <span>
                                            Movement
                                        </span>

                                        <strong>
                                            {
                                                turn
                                                    ? `${turn.movementRemaining} / ${turn.movementMax} ft`
                                                    : "—"
                                            }
                                        </strong>
                                    </div>


                                    <div
                                        className="active-combat-resource"
                                    >
                                        <span>
                                            Action
                                        </span>

                                        <strong>
                                            {
                                                turn
                                                    ? `${turn.actions} / 1`
                                                    : "—"
                                            }
                                        </strong>
                                    </div>


                                    <div
                                        className="active-combat-resource"
                                    >
                                        <span>
                                            Bonus
                                        </span>

                                        <strong>
                                            {
                                                turn
                                                    ? `${turn.bonusActions} / 1`
                                                    : "—"
                                            }
                                        </strong>
                                    </div>


                                    <div
                                        className="active-combat-resource"
                                    >
                                        <span>
                                            Reaction
                                        </span>

                                        <strong>
                                            {
                                                turn
                                                    ? `${turn.reactions} / 1`
                                                    : "—"
                                            }
                                        </strong>
                                    </div>


                                    <div
                                        className="active-combat-resource"
                                    >
                                        <span>
                                            Object
                                        </span>

                                        <strong>
                                            {
                                                turn
                                                    ? turn.objectInteractions >
                                                        0

                                                        ? "Free"

                                                        : turn.actions >
                                                            0

                                                        ? "Costs Action"

                                                        : "Used"
                                                    : "—"
                                            }
                                        </strong>
                                    </div>

                                </div>


                                {
                                    activeEntry.pcPath &&
                                    !pcs && (

                                        <div
                                            className="active-combat-resource-note"
                                        >
                                            Open this PCS once to sync its live HP and SP into combat.
                                        </div>

                                    )
                                }

                            </section>

                        );

                    })()
                }


                {/* ==========================================
                    Initiative List
                ========================================== */}

                <div
                    className="initiative-list"
                >

                    {
                        sortedEntries.length ===
                        0

                            ? (

                                <p
                                    className="combat-empty"
                                >
                                    No initiative entries yet.
                                </p>

                            )

                            : (

                                sortedEntries.map(
                                    (
                                        entry,
                                        index
                                    ) => {

                                        const isActive =
                                            state.active &&
                                            entry.id ===
                                                state.activeEntryId;


                                        return (

                                            <div
                                                key={
                                                    entry.id
                                                }
                                                className={
                                                    `initiative-entry${
                                                        isActive
                                                            ? " initiative-entry-active"
                                                            : ""
                                                    }`
                                                }
                                            >

                                                <div
                                                    className="initiative-position"
                                                >
                                                    {
                                                        isActive
                                                            ? "▶"
                                                            : index +
                                                                1
                                                    }
                                                </div>


                                                <div
                                                    className="initiative-entry-main"
                                                >

                                                    <button
                                                        type="button"
                                                        className="initiative-name-button"
                                                        disabled={
                                                            !entry.pcPath ||
                                                            !onOpenPCS
                                                        }
                                                        onClick={() => {

                                                            if (
                                                                entry.pcPath &&
                                                                onOpenPCS
                                                            ) {

                                                                onOpenPCS(
                                                                    entry.pcPath
                                                                );

                                                            }

                                                        }}
                                                    >
                                                        {
                                                            entry.name
                                                        }
                                                    </button>


                                                    <div
                                                        className="initiative-edit-grid"
                                                    >

                                                        <label>
                                                            Initiative

                                                            <input
                                                                type="number"
                                                                value={
                                                                    entry.initiative
                                                                }
                                                                onChange={(event) =>
                                                                    updateEntry(
                                                                        entry.id,
                                                                        {
                                                                            initiative:
                                                                                parseNumber(
                                                                                    event.target.value,
                                                                                    0
                                                                                ),
                                                                        }
                                                                    )
                                                                }
                                                            />
                                                        </label>


                                                        <label>
                                                            Mod

                                                            <input
                                                                type="number"
                                                                value={
                                                                    entry.initiativeModifier
                                                                }
                                                                onChange={(event) =>
                                                                    updateEntry(
                                                                        entry.id,
                                                                        {
                                                                            initiativeModifier:
                                                                                parseNumber(
                                                                                    event.target.value,
                                                                                    0
                                                                                ),
                                                                        }
                                                                    )
                                                                }
                                                            />
                                                        </label>


                                                        <label>
                                                            Move

                                                            <input
                                                                type="number"
                                                                value={
                                                                    entry.movementSpeed
                                                                }
                                                                onChange={(event) =>
                                                                    updateEntry(
                                                                        entry.id,
                                                                        {
                                                                            movementSpeed:
                                                                                Math.max(
                                                                                    0,
                                                                                    parseNumber(
                                                                                        event.target.value,
                                                                                        30
                                                                                    )
                                                                                ),
                                                                        }
                                                                    )
                                                                }
                                                            />
                                                        </label>

                                                    </div>

                                                </div>


                                                <div
                                                    className="initiative-entry-actions"
                                                >

                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            void rerollEntry(
                                                                entry
                                                            );
                                                        }}
                                                        title="Reroll initiative"
                                                    >
                                                        🎲
                                                    </button>


                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            removeEntry(
                                                                entry.id
                                                            )
                                                        }
                                                        title="Remove entry"
                                                    >
                                                        ✕
                                                    </button>

                                                </div>

                                            </div>

                                        );

                                    }
                                )

                            )
                    }

                </div>

            </div>

        </div>

    );

}
