import {
    useMemo,
} from "react";

import {
    getCharacterTraitSummary,
} from "../../../tags/tagEffects";


type Props = {
    pcsData: unknown;
};


function formatSpeedName(
    value: string
): string {

    return value
        .replace(
            /([a-z])([A-Z])/g,
            "$1 $2"
        )
        .replace(
            /\b\w/g,
            letter =>
                letter.toUpperCase()
        );

}


function movementModeLabel(
    mode: {
        type: string;
        speed?: string;
        mode?: string;
        details:
            Record<string, string>;
        source: string;
    }
): string {

    const parts:
        string[] = [];


    if (mode.speed) {
        parts.push(
            `${mode.speed} ft`
        );
    }


    if (mode.mode) {
        parts.push(
            mode.mode
        );
    }


    for (
        const [
            key,
            value,
        ]
        of Object.entries(
            mode.details
        )
    ) {
        if (
            key ===
                "speed" ||
            key ===
                "mode"
        ) {
            continue;
        }

        parts.push(
            `${
                formatSpeedName(
                    key
                )
            }: ${value}`
        );
    }


    return `${
        formatSpeedName(
            mode.type
        )
    }${
        parts.length
            ? ` — ${parts.join(" • ")}`
            : ""
    }`;

}


export default function PCSCharacterTraits({
    pcsData,
}: Props) {

    const traits =
        useMemo(
            () =>
                getCharacterTraitSummary(
                    pcsData
                ),
            [pcsData]
        );


    const speedEntries =
        Object.entries(
            traits.speeds
        );


    const hasTraits =
        speedEntries.length >
            0 ||
        traits.armorClassBases.length >
            0 ||
        traits.movementModes.length >
            0 ||
        traits.sizes.length >
            0 ||
        traits.languages.length >
            0 ||
        traits.senses.length >
            0 ||
        traits.resistances.length >
            0 ||
        traits.immunities.length >
            0;


    if (
        !hasTraits
    ) {

        return (
            <p
                className="pcs-active-state-empty"
            >
                No applied source traits yet.
            </p>
        );

    }


    return (
        <div
            className="pcs-trait-summary"
        >
            {
                traits.armorClassBases.length >
                    0 && (
                    <div>
                        <strong>Base AC</strong>

                        <span>
                            {
                                traits.armorClassBases
                                    .map(
                                        option =>
                                            `${
                                                option.value ??
                                                option.formula
                                            }${
                                                option.value !==
                                                    null &&
                                                option.formula !==
                                                    String(
                                                        option.value
                                                    )
                                                    ? ` (${option.formula})`
                                                    : ""
                                            } — ${option.source}`
                                    )
                                    .join(
                                        " • "
                                    )
                            }
                        </span>
                    </div>
                )
            }

            {
                traits.sizes.length >
                    0 && (
                    <div>
                        <strong>Size</strong>
                        <span>
                            {traits.sizes.join(", ")}
                        </span>
                    </div>
                )
            }

            {
                speedEntries.length >
                    0 && (
                    <div>
                        <strong>Speeds</strong>
                        <span>
                            {
                                speedEntries
                                    .map(
                                        (
                                            [
                                                type,
                                                speed,
                                            ]
                                        ) =>
                                            `${
                                                formatSpeedName(
                                                    type
                                                )
                                            } ${speed} ft`
                                    )
                                    .join(" • ")
                            }
                        </span>
                    </div>
                )
            }

            {
                traits.movementModes.length >
                    0 && (
                    <div>
                        <strong>
                            Special Movement
                        </strong>

                        <span>
                            {
                                traits.movementModes
                                    .map(
                                        movementModeLabel
                                    )
                                    .join(
                                        " • "
                                    )
                            }
                        </span>
                    </div>
                )
            }

            {
                traits.senses.length >
                    0 && (
                    <div>
                        <strong>Senses</strong>
                        <span>
                            {traits.senses.join(", ")}
                        </span>
                    </div>
                )
            }

            {
                traits.languages.length >
                    0 && (
                    <div>
                        <strong>Languages</strong>
                        <span>
                            {traits.languages.join(", ")}
                        </span>
                    </div>
                )
            }

            {
                traits.resistances.length >
                    0 && (
                    <div>
                        <strong>Resistances</strong>
                        <span>
                            {traits.resistances.join(", ")}
                        </span>
                    </div>
                )
            }

            {
                traits.immunities.length >
                    0 && (
                    <div>
                        <strong>Immunities</strong>
                        <span>
                            {traits.immunities.join(", ")}
                        </span>
                    </div>
                )
            }
        </div>
    );
}
