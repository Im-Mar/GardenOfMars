import {
    getActiveTagChoices,
} from "../../../tags/tagState";

import "./tagChoices.css";


type Props = {
    pcsData: unknown;
};


function displayStoredValue(
    value: string
): string {

    if (
        /(?:^|[\/])Spells(?:[\/]|$)/i.test(
            value
        )
    ) {

        return (
            value
                .replace(
                    /\\/g,
                    "/"
                )
                .split(
                    "/"
                )
                .pop() ??
            value
        ).replace(
            /\.md$/i,
            ""
        );
    }


    return value;
}


function modifierLabel(
    modifier: string
): string {

    switch (
        modifier
    ) {
        case "profadd":
            return "Proficiency";

        case "profexpertise":
            return "Expertise";

        case "profhalf":
            return "Half Proficiency";

        case "choice":
            return "Choice";

        case "abilitybonus":
            return "Ability Bonus";

        case "abilitybonusbytier":
            return "Tiered Ability Bonus";

        case "skillbonus":
            return "Skill Bonus";

        case "skillbonusbytier":
            return "Tiered Skill Bonus";

        case "savebonus":
            return "Save Bonus";

        case "savebonusbytier":
            return "Tiered Save Bonus";

        case "speed":
            return "Speed";

        case "speedbonus":
            return "Speed Bonus";

        case "hpbonusperlevel":
            return "HP per Level";

        case "size":
            return "Size";

        case "language":
            return "Language";

        case "sense":
            return "Sense";

        case "resistance":
            return "Resistance";

        case "immunity":
            return "Immunity";

        case "resource":
            return "Resource";

        case "max":
            return "Resource Maximum";

        case "recharge":
            return "Recharge";

        default:
            return modifier;
    }
}


export default function PCSTagChoices({
    pcsData,
}: Props) {

    const choices =
        getActiveTagChoices(
            pcsData
        );


    if (
        choices.length ===
        0
    ) {
        return (
            <p
                className="pcs-tag-choice-empty"
            >
                No saved source-based choices yet. Use Choose or Apply on tags in Ancestry, Profession, Class Setup, or Class Features.
            </p>
        );
    }


    return (
        <div
            className="pcs-tag-choice-list"
        >
            {
                choices.map(
                    choice => (
                        <div
                            key={choice.id}
                            className="pcs-tag-choice-row"
                        >
                            <div>
                                <strong>
                                    {
                                        modifierLabel(
                                            choice.modifier
                                        )
                                    }
                                </strong>

                                <span>
                                    {
                                        choice.values
                                            .map(
                                                displayStoredValue
                                            )
                                            .join(
                                                ", "
                                            )
                                    }
                                </span>
                            </div>

                            <small>
                                Source: {
                                    choice.sourceName
                                }

                                {
                                    choice.retained
                                        ? " • Retained"
                                        : ""
                                }
                            </small>
                        </div>
                    )
                )
            }
        </div>
    );
}
