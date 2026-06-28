import type {

    CharacterResource

} from "../../../resources/resourceCalculator";

import ResourceCard from "./ResourceCard";

type Props = {

    resources: CharacterResource[];

    commitResource: (

        id: string,

        amount: number

    ) => void;

};

export default function PCSResources({

    resources,

    commitResource

}: Props) {

    return (

        <section className="pcs-section">

            <h2>

                Resources

            </h2>

            {

                resources.map(

                    resource => (

                        <ResourceCard

                            key={resource.id}

                            resource={resource}

                            onCommit={(amount)=>

                                commitResource(

                                    resource.id,

                                    amount

                                )

                            }

                        />

                    )

                )

            }

        </section>

    );

}