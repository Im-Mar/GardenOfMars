import {
    useCombat,
} from "../../context/CombatContext";

import "./combat.css";


// ============================================================
// Types
// ============================================================

type Props = {
    pcPath?:
        string |
        null;
};


// ============================================================
// Component
// ============================================================

export default function TurnTracker({
    pcPath,
}: Props) {

    const {
        state,
        activeEntry,
        spendMovement,
        spendAction,
        spendBonusAction,
        spendReaction,
        spendObjectInteraction,
        getTurnResources,
        endTurn,
    } = useCombat();


    if (
        !state.active ||
        !pcPath ||
        !activeEntry ||
        activeEntry.pcPath !==
            pcPath
    ) {

        return null;

    }


    const resources =
        getTurnResources(
            activeEntry.id
        );


    if (!resources) {

        return null;

    }


    return (

        <section
            className="pcs-turn-tracker"
        >

            <div
                className="pcs-turn-header"
            >

                <div>

                    <strong>
                        ⚔ YOUR TURN
                    </strong>

                    <span>
                        Round {
                            state.round
                        }
                    </span>

                </div>


                <button
                    type="button"
                    className="end-turn-button"
                    onClick={
                        endTurn
                    }
                >
                    End Turn →
                </button>

            </div>


            <div
                className="turn-resource-grid"
            >

                <div
                    className="turn-resource"
                >
                    <span>
                        Movement
                    </span>

                    <strong>
                        {
                            resources.movementRemaining
                        }
                        {" / "}
                        {
                            resources.movementMax
                        }
                        {" ft"}
                    </strong>

                    <button
                        type="button"
                        disabled={
                            resources.movementRemaining <
                            5
                        }
                        onClick={() =>
                            spendMovement(
                                activeEntry.id,
                                5
                            )
                        }
                    >
                        Use 5 ft
                    </button>
                </div>


                <div
                    className="turn-resource"
                >
                    <span>
                        Action
                    </span>

                    <strong>
                        {
                            resources.actions
                        }
                        {" / 1"}
                    </strong>

                    <button
                        type="button"
                        disabled={
                            resources.actions <=
                            0
                        }
                        onClick={() =>
                            spendAction(
                                activeEntry.id
                            )
                        }
                    >
                        Use
                    </button>
                </div>


                <div
                    className="turn-resource"
                >
                    <span>
                        Bonus Action
                    </span>

                    <strong>
                        {
                            resources.bonusActions
                        }
                        {" / 1"}
                    </strong>

                    <button
                        type="button"
                        disabled={
                            resources.bonusActions <=
                            0
                        }
                        onClick={() =>
                            spendBonusAction(
                                activeEntry.id
                            )
                        }
                    >
                        Use
                    </button>
                </div>


                <div
                    className="turn-resource"
                >
                    <span>
                        Reaction
                    </span>

                    <strong>
                        {
                            resources.reactions
                        }
                        {" / 1"}
                    </strong>

                    <button
                        type="button"
                        disabled={
                            resources.reactions <=
                            0
                        }
                        onClick={() =>
                            spendReaction(
                                activeEntry.id
                            )
                        }
                    >
                        Use
                    </button>
                </div>


                <div
                    className="turn-resource"
                >
                    <span>
                        Object Interaction
                    </span>

                    <strong>
                        {
                            resources.objectInteractions >
                            0
                                ? "Free interaction available"
                                : resources.actions >
                                    0
                                ? "Next costs 1 Action"
                                : "Unavailable"
                        }
                    </strong>

                    <button
                        type="button"
                        disabled={
                            resources.objectInteractions <=
                                0 &&
                            resources.actions <=
                                0
                        }
                        onClick={() =>
                            spendObjectInteraction(
                                activeEntry.id
                            )
                        }
                    >
                        Interact
                    </button>
                </div>

            </div>


            <div
                className="turn-free-note"
            >
                Dropping an item is free and does not spend any turn resource.
            </div>

        </section>

    );

}
