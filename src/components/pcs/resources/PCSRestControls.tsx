import {
    useMemo,
} from "react";

import {
    getRestoredResourceLabels,
    type RestType,
} from "../../../resources/restSystem";

import "./rest.css";


// ============================================================
// Types
// ============================================================

type Props = {
    pcsData: any;

    onRest:
        (
            restType:
                RestType
        ) => void;
};


// ============================================================
// Component
// ============================================================

export default function PCSRestControls({
    pcsData,
    onRest,
}: Props) {

    const shortRestLabels =
        useMemo(
            () =>
                getRestoredResourceLabels(
                    pcsData,
                    "short"
                ),
            [
                pcsData,
            ]
        );


    const longRestLabels =
        useMemo(
            () =>
                getRestoredResourceLabels(
                    pcsData,
                    "long"
                ),
            [
                pcsData,
            ]
        );


    return (

        <section
            className="pcs-rest-panel"
        >

            <div
                className="pcs-rest-buttons"
            >

                <button
                    type="button"
                    className="pcs-rest-button"
                    onClick={() =>
                        onRest(
                            "short"
                        )
                    }
                    title={
                        shortRestLabels.length >
                        0

                            ? `Restores: ${shortRestLabels.join(
                                ", "
                            )}`

                            : "No current resources restore on a Short Rest."
                    }
                >
                    ☕ Short Rest
                </button>


                <button
                    type="button"
                    className="pcs-rest-button"
                    onClick={() =>
                        onRest(
                            "long"
                        )
                    }
                    title={
                        longRestLabels.length >
                        0

                            ? `Restores: ${longRestLabels.join(
                                ", "
                            )}`

                            : "Take a Long Rest."
                    }
                >
                    🌙 Long Rest
                </button>

            </div>


            <div
                className="pcs-rest-summary"
            >

                <div>

                    <strong>
                        Short Rest
                    </strong>

                    <span>
                        {
                            shortRestLabels.length >
                            0

                                ? shortRestLabels.join(
                                    ", "
                                )

                                : "No short-rest resources"
                        }
                    </span>

                </div>


                <div>

                    <strong>
                        Long Rest
                    </strong>

                    <span>
                        {
                            longRestLabels.join(
                                ", "
                            ) ||
                            "No long-rest resources"
                        }
                    </span>

                </div>

            </div>

        </section>

    );

}
