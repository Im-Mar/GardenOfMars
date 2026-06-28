import type {
    CharacterResource
} from "./resourceCalculator";

type RestoreType =
    | "none"
    | "short"
    | "long";

type Options = {

    id: string;

    label: string;

    level: number;

    table: Record<
        number,
        number
    >;

    resources: any;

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
        table[level] ?? 0;

    return {

        id,

        label,

        current:
            resources[id] ??
            maximum,

        maximum,

        editable: true,

        restoresOn:
            restore,

        source,

        color

    };

}