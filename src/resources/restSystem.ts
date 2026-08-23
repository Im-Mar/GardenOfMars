import {
    resourceCalculator,
} from "./resourceCalculator";

import {
    classHitDice,
} from "./hitDice";

import type {
    CharacterResource,
} from "./resourceCalculator";


// ============================================================
// Types
// ============================================================

export type RestType =
    | "short"
    | "long";


export type RestPCSClass = {
    name?: string;

    level?: number;
};


export type HitDiePool = {
    id: string;

    className: string;

    die: number;

    current: number;

    maximum: number;
};


// ============================================================
// Helpers
// ============================================================

function normalizeClassKey(
    className: string
): string {

    return className
        .trim()
        .toLowerCase()
        .replace(
            /[^a-z0-9]+/g,
            "_"
        )
        .replace(
            /^_+|_+$/g,
            ""
        );

}


export function getHitDieResourceId(
    className: string
): string {

    return `hitDice_${normalizeClassKey(
        className
    )}`;

}


export function getHitDicePools(
    classes:
        RestPCSClass[],

    resources:
        Record<
            string,
            number
        >
): HitDiePool[] {

    return classes
        .filter(
            cls =>
                Boolean(
                    cls.name
                ) &&
                (
                    cls.level ??
                    0
                ) >
                0
        )
        .map(
            cls => {

                const className =
                    cls.name ??
                    "Unknown Class";


                const maximum =
                    Math.max(
                        0,
                        cls.level ??
                        0
                    );


                const die =
                    classHitDice[
                        className
                            .toLowerCase()
                    ] ??
                    6;


                const id =
                    getHitDieResourceId(
                        className
                    );


                const stored =
                    resources[
                        id
                    ];


                const current =
                    stored ===
                    undefined

                        ? maximum

                        : Math.min(
                            maximum,
                            Math.max(
                                0,
                                stored
                            )
                        );


                return {
                    id,

                    className,

                    die,

                    current,

                    maximum,
                };

            }
        );

}


// ============================================================
// Rest Rules
// ============================================================

export function resourceRestoresOn(
    resource:
        CharacterResource,

    restType:
        RestType
): boolean {

    if (
        restType ===
        "short"
    ) {

        return (
            resource.restoresOn ===
            "short"
        );

    }


    /*
     * Long Rest refreshes both resources that normally restore
     * on a Long Rest and resources that already restore on a
     * Short Rest.
     */
    return (
        resource.restoresOn ===
        "short" ||
        resource.restoresOn ===
        "long"
    );

}


// ============================================================
// Apply Rest
// ============================================================

export function applyRestToResources(
    pcsData: any,
    restType:
        RestType
): Record<
    string,
    number
> {

    const previousResources:
        Record<
            string,
            number
        > = {

        ...(
            pcsData?.resources ??
            {}
        ),
    };


    const calculatedResources =
        resourceCalculator(
            pcsData
        );


    const nextResources = {
        ...previousResources,
    };


    // --------------------------------------------------------
    // Character / class resource restoration
    // --------------------------------------------------------

    for (
        const resource
        of calculatedResources
    ) {

        if (
            !resourceRestoresOn(
                resource,
                restType
            )
        ) {

            continue;

        }


        nextResources[
            resource.id
        ] =
            resource.maximum;

    }


    // --------------------------------------------------------
    // Long Rest restores every class Hit Die pool.
    //
    // This is intentionally centralized here so changing the
    // recovery rule later requires changing only this block.
    // --------------------------------------------------------

    if (
        restType ===
        "long"
    ) {

        const hitDice =
            getHitDicePools(
                pcsData?.classes ??
                    [],
                previousResources
            );


        for (
            const pool
            of hitDice
        ) {

            nextResources[
                pool.id
            ] =
                pool.maximum;

        }

    }


    return nextResources;

}


// ============================================================
// Rest Preview
// ============================================================

export function getRestoredResourceLabels(
    pcsData: any,
    restType:
        RestType
): string[] {

    const labels =
        resourceCalculator(
            pcsData
        )
            .filter(
                resource =>
                    resourceRestoresOn(
                        resource,
                        restType
                    )
            )
            .map(
                resource =>
                    resource.label
            );


    if (
        restType ===
        "long" &&
        (
            pcsData?.classes ??
            []
        ).length >
        0
    ) {

        labels.push(
            "Hit Dice"
        );

    }


    return [
        ...new Set(
            labels
        ),
    ];

}
