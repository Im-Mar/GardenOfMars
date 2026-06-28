import type {

    CharacterResource

} from "../../../resources/resourceCalculator";

import ResourceBar from "./ResourceBar";

import ResourceInput from "./ResourceInput";

type Props={

    resource: CharacterResource;

    onCommit:(

        amount:number

    )=>void;

};

export default function ResourceCard({

    resource,

    onCommit

}:Props){

    return(

        <div className="resource-card">

            <div className="resource-header">

                <span>

                    {resource.label}

                </span>

                <span>

                    {resource.current}

                    /

                    {resource.maximum}

                </span>

            </div>

            <div className="resource-source">

                {resource.source}

                {" • "}

                {

                    resource.restoresOn==="none"

                    ?"No Rest"

                    :resource.restoresOn==="short"

                    ?"Short Rest"

                    :"Long Rest"

                }

            </div>

            <ResourceBar

                current={resource.current}

                maximum={resource.maximum}

                color={resource.color}

            />

            <ResourceInput

                onCommit={onCommit}

            />

        </div>

    );

}