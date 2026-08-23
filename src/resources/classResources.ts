import {

    resourceRegistry

} from "./resourceRegistry";


import type {

    CharacterResource

} from "./resourceCalculator";


import type {

    ResourceValues

} from "./createResource";


export type CharacterClassResourceInput = {

    name?: string;

    level?: number;

};


export function getClassResources(

    cls:
        CharacterClassResourceInput,

    resources:
        ResourceValues

): CharacterResource[] {

    const level =
        cls.level ??
        0;


    const name =
        cls.name
            ?.toLowerCase() ??
        "";


    const builder =
        resourceRegistry[
            name
        ];


    if (!builder) {

        return [];

    }


    return builder(

        level,

        resources

    );

}
