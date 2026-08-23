import {
    getActiveRuntimeStates,
} from "../../../tags/tagState";

import "./activeStates.css";


type Props = {
    pcsData: unknown;
};


export default function PCSActiveStates({
    pcsData,
}: Props) {

    const states =
        getActiveRuntimeStates(
            pcsData
        );


    if (
        states.length ===
        0
    ) {

        return (
            <p
                className="pcs-active-state-empty"
            >
                No active temporary effects.
            </p>
        );

    }


    return (
        <div
            className="pcs-active-state-list"
        >
            {
                states.map(
                    state => (
                        <div
                            key={
                                state.id
                            }
                            className="pcs-active-state-row"
                        >
                            <div>
                                <strong>
                                    {
                                        state.name
                                    }
                                </strong>

                                {
                                    state.duration && (
                                        <span>
                                            Duration: {
                                                state.duration
                                            }
                                        </span>
                                    )
                                }
                            </div>

                            <small>
                                Source: {
                                    state.sourceName
                                }
                            </small>
                        </div>
                    )
                )
            }
        </div>
    );
}
