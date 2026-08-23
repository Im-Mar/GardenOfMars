import type {
    CharacterResource
} from "./resourceCalculator";


export type RestoreType =
    | "none"
    | "short"
    | "long";


export type ResourceValues =
    Record<
        string,
        number | undefined
    >;


export type ResourceTable =
    Record<
        number,
        number
    >;


type Options = {

    id: string;

    label: string;

    level: number;

    table: ResourceTable;

    resources: ResourceValues;

    restore: RestoreType;

    source: string;

    color: string;

};


export function createResource({

    id,

    label,

    level,

    table,

    resources,

    restore,

    source,

    color

}: Options): CharacterResource {

    const maximum =
        table[level] ??
        0;


    return {

        id,

        label,

        current:
            resources[id] ??
            maximum,

        maximum,

        editable:
            true,

        restoresOn:
            restore,

        source,

        color

    };

}
