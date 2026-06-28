import {

    resourceRegistry

} from "./resourceRegistry";

import type {

    CharacterResource

} from "./resourceCalculator";

export function getClassResources(

    cls: any,

    resources: any

): CharacterResource[] {

    const level =
        cls.level || 0;

    const name =
        cls.name?.toLowerCase() || "";

    const builder =
        resourceRegistry[name];

    if (!builder) {

        return [];

    }

    return builder(

        level,

        resources

    );

}