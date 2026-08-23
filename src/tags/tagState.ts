export type StoredTagChoice = {
    id: string;

    source: string;

    sourceName: string;

    tag: string;

    /**
     * Friendly mechanical tag subject, e.g. "Profession Tier".
     * Older PCS files may omit this field; the engine falls back
     * to parsing the tag subject from `tag`.
     */
    tagName?: string;

    modifier: string;

    values: string[];

    conditions?: string[];

    /**
     * Retained source effects remain active after their granting
     * source is no longer active (e.g. Profession Persisting Benefits).
     */
    retained?: boolean;
};


export type RuntimeTagState = {
    id: string;

    name: string;

    source: string;

    sourceName: string;

    activatedAt: string;

    duration?: string;
};


export type StoredTagState = {
    choices?: Record<
        string,
        StoredTagChoice
    >;

    states?: Record<
        string,
        RuntimeTagState
    >;
};


type UnknownRecord =
    Record<
        string,
        unknown
    >;


function asRecord(
    value: unknown
): UnknownRecord | null {

    if (
        !value ||
        typeof value !==
            "object" ||
        Array.isArray(
            value
        )
    ) {
        return null;
    }

    return value as
        UnknownRecord;
}


function asString(
    value: unknown
): string | null {

    return typeof value ===
        "string"
        ? value
        : null;
}


function asFiniteNumber(
    value: unknown
): number | null {

    const number =
        Number(
            value
        );

    return Number.isFinite(
        number
    )
        ? number
        : null;
}


function normalize(
    value: string
): string {

    return value
        .trim()
        .toLowerCase()
        .replace(
            /[\s_\-./\\]+/g,
            ""
        );
}


function canonicalProficiencyTarget(
    value: string
): string {

    const normalized =
        normalize(
            value
        );


    const aliases:
        Record<
            string,
            string
        > = {

        strsave:
            "strsave",
        strst:
            "strsave",
        strengthsave:
            "strsave",
        strengthsavingthrow:
            "strsave",

        dexsave:
            "dexsave",
        dexst:
            "dexsave",
        dexteritysave:
            "dexsave",
        dexteritysavingthrow:
            "dexsave",

        consave:
            "consave",
        const:
            "consave",
        constitutionsave:
            "consave",
        constitutionsavingthrow:
            "consave",

        intsave:
            "intsave",
        intst:
            "intsave",
        intelligencesave:
            "intsave",
        intelligencesavingthrow:
            "intsave",

        wissave:
            "wissave",
        wisst:
            "wissave",
        wisdomsave:
            "wissave",
        wisdomsavingthrow:
            "wissave",

        chasave:
            "chasave",
        chast:
            "chasave",
        charismasave:
            "chasave",
        charismasavingthrow:
            "chasave",
    };


    return (
        aliases[
            normalized
        ] ??
        normalized
    );

}


function basenameWithoutExtension(
    value: string
): string {

    const normalized =
        value.replace(
            /\\/g,
            "/"
        );

    const base =
        normalized
            .split("/")
            .pop() ??
        normalized;

    return base.replace(
        /\.[^/.]+$/,
        ""
    );
}


function hashString(
    value: string
): string {

    let hash =
        2166136261;

    for (
        let index = 0;
        index < value.length;
        index += 1
    ) {
        hash ^=
            value.charCodeAt(
                index
            );

        hash =
            Math.imul(
                hash,
                16777619
            );
    }

    return (
        hash >>> 0
    ).toString(
        36
    );
}



function getStoredChoiceTagName(
    choice: StoredTagChoice
): string {

    if (
        choice.tagName
            ?.trim()
    ) {

        return choice.tagName.trim();

    }


    const raw =
        choice.tag.trim();


    if (
        !raw.startsWith(
            "<"
        )
    ) {

        return "";

    }


    const body =
        raw
            .slice(
                1
            )
            .replace(
                />\s*$/,
                ""
            );


    const comma =
        body.indexOf(
            ","
        );


    return (
        comma >= 0
            ? body.slice(
                0,
                comma
            )
            : body
    ).trim();

}


function getStoredChoiceNumericValue(
    pcsData: unknown,
    variableName: string
): number | null {

    const wanted =
        normalize(
            variableName
        );


    const choices =
        Object.values(
            getTagState(
                pcsData
            ).choices ??
            {}
        );


    const activeSources =
        collectActiveSourceNames(
            pcsData,
            false
        );


    for (
        const choice
        of choices
    ) {

        if (
            choice.modifier !==
                "choice"
        ) {

            continue;

        }


        if (
            normalize(
                getStoredChoiceTagName(
                    choice
                )
            ) !==
            wanted
        ) {

            continue;

        }


        if (
            choice.source !==
                "__pcs__" &&
            !activeSources.has(
                normalize(
                    choice.source
                )
            ) &&
            !activeSources.has(
                normalize(
                    basenameWithoutExtension(
                        choice.source
                    )
                )
            )
        ) {

            continue;

        }


        const value =
            Number(
                choice.values[
                    0
                ]
            );


        if (
            Number.isFinite(
                value
            )
        ) {

            return value;

        }

    }


    return null;

}


export function getStoredChoiceValue(
    pcsData: unknown,
    variableName: string
): string | null {

    const wanted =
        normalize(
            variableName
        );


    const active =
        collectActiveSourceNames(
            pcsData
        );


    for (
        const choice
        of Object.values(
            getTagState(
                pcsData
            ).choices ??
            {}
        )
    ) {

        if (
            choice.modifier !==
                "choice"
        ) {

            continue;

        }


        if (
            normalize(
                getStoredChoiceTagName(
                    choice
                )
            ) !==
            wanted
        ) {

            continue;

        }


        if (
            choice.source !==
                "__pcs__" &&
            !active.has(
                normalize(
                    choice.source
                )
            ) &&
            !active.has(
                normalize(
                    basenameWithoutExtension(
                        choice.source
                    )
                )
            )
        ) {

            continue;

        }


        return (
            choice.values[
                0
            ] ??
            null
        );

    }


    return null;

}



export function getStoredChoiceValueForSource(
    pcsData: unknown,
    source: string,
    variableName: string
): string | null {

    const wantedSource =
        normalize(
            source
        );


    const wantedSourceName =
        normalize(
            basenameWithoutExtension(
                source
            )
        );


    const wantedVariable =
        normalize(
            variableName
        );


    for (
        const choice
        of Object.values(
            getTagState(
                pcsData
            ).choices ??
            {}
        )
    ) {

        if (
            choice.modifier !==
                "choice"
        ) {

            continue;

        }


        const choiceSource =
            normalize(
                choice.source
            );


        const choiceSourceName =
            normalize(
                basenameWithoutExtension(
                    choice.source
                )
            );


        if (
            choiceSource !==
                wantedSource &&
            choiceSourceName !==
                wantedSourceName
        ) {

            continue;

        }


        if (
            normalize(
                getStoredChoiceTagName(
                    choice
                )
            ) !==
            wantedVariable
        ) {

            continue;

        }


        return (
            choice.values[
                0
            ] ??
            null
        );

    }


    return null;

}


function isStoredTagChoice(
    value: unknown
): value is StoredTagChoice {

    const record =
        asRecord(
            value
        );

    if (!record) {
        return false;
    }

    const conditions =
        record.conditions;

    const validConditions =
        conditions ===
            undefined ||
        (
            Array.isArray(
                conditions
            ) &&
            conditions.every(
                item =>
                    typeof item ===
                    "string"
            )
        );

    return (
        typeof record.id ===
            "string" &&
        typeof record.source ===
            "string" &&
        typeof record.sourceName ===
            "string" &&
        typeof record.tag ===
            "string" &&
        (
            record.tagName ===
                undefined ||
            typeof record.tagName ===
                "string"
        ) &&
        typeof record.modifier ===
            "string" &&
        Array.isArray(
            record.values
        ) &&
        record.values.every(
            item =>
                typeof item ===
                "string"
        ) &&
        (
            record.retained ===
                undefined ||
            typeof record.retained ===
                "boolean"
        ) &&
        validConditions
    );
}


function getClassEntries(
    pcsData: unknown
): UnknownRecord[] {

    const pcs =
        asRecord(
            pcsData
        );

    if (
        !Array.isArray(
            pcs?.classes
        )
    ) {
        return [];
    }

    return pcs.classes
        .map(
            value =>
                asRecord(
                    value
                )
        )
        .filter(
            (
                value
            ): value is UnknownRecord =>
                value !== null
        );
}


function getClassLevel(
    pcsData: unknown,
    className: string
): number {

    const wanted =
        normalize(
            className
        );

    const match =
        getClassEntries(
            pcsData
        ).find(
            cls =>
                normalize(
                    asString(
                        cls.name
                    ) ??
                    ""
                ) ===
                wanted
        );

    return (
        asFiniteNumber(
            match?.level
        ) ??
        0
    );
}


function getTotalLevel(
    pcsData: unknown
): number {

    return getClassEntries(
        pcsData
    ).reduce(
        (
            total,
            cls
        ) =>
            total +
            (
                asFiniteNumber(
                    cls.level
                ) ??
                0
            ),
        0
    );
}


function getPrimaryLevel(
    pcsData: unknown
): number {

    return getClassEntries(
        pcsData
    ).reduce(
        (
            highest,
            cls
        ) =>
            Math.max(
                highest,
                asFiniteNumber(
                    cls.level
                ) ??
                0
            ),
        0
    );
}


function resolveConditionValue(
    pcsData: unknown,
    token: string
): number | null {

    const trimmed =
        token.trim();

    const numeric =
        Number(
            trimmed
        );

    if (
        Number.isFinite(
            numeric
        )
    ) {
        return numeric;
    }

    const normalized =
        normalize(
            trimmed
        );

    if (
        normalized ===
        "tlvl"
    ) {
        return getTotalLevel(
            pcsData
        );
    }

    if (
        normalized ===
        "plvl"
    ) {
        return getPrimaryLevel(
            pcsData
        );
    }

    if (
        normalized ===
        "pb"
    ) {

        const level =
            getPrimaryLevel(
                pcsData
            );


        if (
            level >= 17
        ) return 6;

        if (
            level >= 13
        ) return 5;

        if (
            level >= 9
        ) return 4;

        if (
            level >= 5
        ) return 3;


        return 2;

    }


    const abilityAliases:
        Record<
            string,
            string
        > = {

        strscore:
            "str",

        strengthscore:
            "str",

        dexscore:
            "dex",

        dexterityscore:
            "dex",

        conscore:
            "con",

        constitutionscore:
            "con",

        intscore:
            "int",

        intelligencescore:
            "int",

        wisscore:
            "wis",

        wisdomscore:
            "wis",

        chascore:
            "cha",

        charismascore:
            "cha",
    };


    const ability =
        abilityAliases[
            normalized
        ];


    if (
        ability
    ) {

        const pcs =
            asRecord(
                pcsData
            );


        const stats =
            asRecord(
                pcs?.stats
            );


        return (
            asFiniteNumber(
                stats?.[
                    ability
                ]
            ) ??
            10
        );

    }


    if (
        normalized.endsWith(
            "lvl"
        )
    ) {
        const className =
            normalized.slice(
                0,
                -3
            );

        if (!className) {
            return null;
        }

        return getClassLevel(
            pcsData,
            className
        );
    }


    /*
     * Persistent numeric choices are also usable as condition
     * variables. This is how the Profession system exposes:
     *
     *   <Profession Tier, choice:sel(1/2/3/4/5)>
     *
     * to conditions such as:
     *
     *   when:ProfessionTier>=3
     */
    return getStoredChoiceNumericValue(
        pcsData,
        trimmed
    );
}


export function evaluateStoredTagCondition(
    pcsData: unknown,
    expression: string
): boolean {

    const comparison =
        expression
            .trim()
            .match(
                /^(.*?)\s*(>=|<=|==|!=|>|<)\s*(.*?)$/
            );

    if (!comparison) {
        return false;
    }

    const left =
        resolveConditionValue(
            pcsData,
            comparison[1]
        );

    const right =
        resolveConditionValue(
            pcsData,
            comparison[3]
        );

    if (
        left === null ||
        right === null
    ) {
        return false;
    }

    switch (
        comparison[2]
    ) {
        case ">=":
            return left >= right;

        case "<=":
            return left <= right;

        case ">":
            return left > right;

        case "<":
            return left < right;

        case "==":
            return left === right;

        case "!=":
            return left !== right;

        default:
            return false;
    }
}


function makeRuntimeStateId(
    name: string
): string {

    return `runtime_${normalize(
        name
    )}`;

}


function isRuntimeTagState(
    value: unknown
): value is RuntimeTagState {

    const record =
        asRecord(
            value
        );


    if (!record) {

        return false;

    }


    return (
        typeof record.id ===
            "string" &&
        typeof record.name ===
            "string" &&
        typeof record.source ===
            "string" &&
        typeof record.sourceName ===
            "string" &&
        typeof record.activatedAt ===
            "string" &&
        (
            record.duration ===
                undefined ||
            typeof record.duration ===
                "string"
        )
    );

}


function getStoredRuntimeStates(
    pcsData: unknown
): Record<
    string,
    RuntimeTagState
> {

    const pcs =
        asRecord(
            pcsData
        );


    const state =
        asRecord(
            pcs?.tagState
        );


    const rawStates =
        asRecord(
            state?.states
        );


    if (!rawStates) {

        return {};

    }


    const states:
        Record<
            string,
            RuntimeTagState
        > = {};


    for (
        const [
            id,
            value,
        ]
        of Object.entries(
            rawStates
        )
    ) {

        if (
            isRuntimeTagState(
                value
            )
        ) {

            states[
                id
            ] =
                value;

        }

    }


    return states;

}


export function getActiveRuntimeStates(
    pcsData: unknown
): RuntimeTagState[] {

    return Object
        .values(
            getStoredRuntimeStates(
                pcsData
            )
        )
        .filter(
            state =>
                isTagSourceActive(
                    pcsData,
                    state.source
                )
        );

}


export function hasActiveRuntimeState(
    pcsData: unknown,
    name: string
): boolean {

    const wanted =
        normalize(
            name
        );


    return getActiveRuntimeStates(
        pcsData
    ).some(
        state =>
            normalize(
                state.name
            ) ===
            wanted
    );

}


export function setRuntimeTagState(
    pcsData: unknown,
    input: {
        name: string;
        source: string;
        sourceName: string;
        duration?: string;
    }
): UnknownRecord {

    const pcs =
        asRecord(
            pcsData
        ) ??
        {};


    const tagState =
        asRecord(
            pcs.tagState
        ) ??
        {};


    const rawStates =
        asRecord(
            tagState.states
        ) ??
        {};


    const id =
        makeRuntimeStateId(
            input.name
        );


    const state:
        RuntimeTagState = {
        id,

        name:
            input.name,

        source:
            input.source,

        sourceName:
            input.sourceName,

        activatedAt:
            new Date()
                .toISOString(),

        duration:
            input.duration,
    };


    return {
        ...pcs,

        tagState: {
            ...tagState,

            states: {
                ...rawStates,

                [id]:
                    state,
            },
        },
    };

}


export function clearRuntimeTagState(
    pcsData: unknown,
    name: string
): UnknownRecord {

    const pcs =
        asRecord(
            pcsData
        ) ??
        {};


    const tagState =
        asRecord(
            pcs.tagState
        ) ??
        {};


    const states = {
        ...getStoredRuntimeStates(
            pcsData
        ),
    };


    delete states[
        makeRuntimeStateId(
            name
        )
    ];


    return {
        ...pcs,

        tagState: {
            ...tagState,
            states,
        },
    };

}


export function makeTagChoiceId(
    source: string,
    rawTag: string,
    modifierIndex: number
): string {

    return `tagchoice_${hashString(
        [
            source,
            rawTag,
            modifierIndex,
        ].join(
            "::"
        )
    )}`;
}


export function getTagState(
    pcsData: unknown
): StoredTagState {

    const pcs =
        asRecord(
            pcsData
        );

    const state =
        asRecord(
            pcs?.tagState
        );

    const rawChoices =
        asRecord(
            state?.choices
        );

    if (!rawChoices) {
        return {};
    }

    const choices:
        Record<
            string,
            StoredTagChoice
        > = {};

    for (
        const [
            id,
            value,
        ]
        of Object.entries(
            rawChoices
        )
    ) {
        if (
            isStoredTagChoice(
                value
            )
        ) {
            choices[
                id
            ] =
                value;
        }
    }

    return {
        choices,
    };
}


export function getStoredTagChoice(
    pcsData: unknown,
    id: string
): StoredTagChoice | null {

    return (
        getTagState(
            pcsData
        ).choices?.[
            id
        ] ??
        null
    );
}


export function setStoredTagChoice(
    pcsData: unknown,
    choice:
        StoredTagChoice
): UnknownRecord {

    const pcs =
        asRecord(
            pcsData
        ) ??
        {};

    const tagState =
        asRecord(
            pcs.tagState
        ) ??
        {};

    const rawChoices =
        asRecord(
            tagState.choices
        ) ??
        {};

    return {
        ...pcs,

        tagState: {
            ...tagState,

            choices: {
                ...rawChoices,

                [choice.id]:
                    choice,
            },
        },
    };
}


function collectActiveSourceNames(
    pcsData: unknown,
    includeSelectedChoices:
        boolean = true
): Set<string> {

    const active =
        new Set<string>();

    const add =
        (
            value: unknown
        ) => {

            const text =
                asString(
                    value
                );

            if (
                !text ||
                !text.trim()
            ) {
                return;
            }

            active.add(
                normalize(
                    text
                )
            );

            active.add(
                normalize(
                    basenameWithoutExtension(
                        text
                    )
                )
            );
        };

    const pcs =
        asRecord(
            pcsData
        );

    const overview =
        asRecord(
            pcs?.overview
        );

    add(
        overview?.ancestry
    );

    add(
        overview?.race
    );

    add(
        overview?.profession
    );

    for (
        const classValue
        of (
            Array.isArray(
                pcs?.classes
            )
                ? pcs.classes
                : []
        )
    ) {
        const cls =
            asRecord(
                classValue
            );

        add(
            cls?.name
        );
    }

    for (
        const itemValue
        of (
            Array.isArray(
                pcs?.equipment
            )
                ? pcs.equipment
                : []
        )
    ) {
        if (
            typeof itemValue ===
            "string"
        ) {
            add(
                itemValue
            );
            continue;
        }

        const item =
            asRecord(
                itemValue
            );

        add(
            item?.name
        );

        add(
            item?.path
        );

        add(
            item?.source
        );
    }


    if (
        !includeSelectedChoices
    ) {

        return active;

    }


    /*
     * A vault-backed persistent choice is also an active source.
     *
     * This closes a major gap for:
     * - subclasses
     * - ancestry lineages
     * - profession specializations
     * - future feat/item/etc. source choices
     *
     * We iterate to a fixed point so a selected source can itself
     * expose another selected source.
     */
    const choices =
        Object.values(
            getTagState(
                pcsData
            ).choices ??
            {}
        );


    let changed =
        true;


    let safety =
        0;


    while (
        changed &&
        safety <
            16
    ) {

        changed =
            false;

        safety +=
            1;


        for (
            const choice
            of choices
        ) {

            if (
                choice.modifier !==
                    "choice"
            ) {

                continue;

            }


            const sourceActive =
                choice.source ===
                    "__pcs__" ||
                active.has(
                    normalize(
                        choice.source
                    )
                ) ||
                active.has(
                    normalize(
                        basenameWithoutExtension(
                            choice.source
                        )
                    )
                );


            if (
                !sourceActive
            ) {

                continue;

            }


            for (
                const value
                of choice.values
            ) {

                const before =
                    active.size;


                add(
                    value
                );


                if (
                    active.size >
                    before
                ) {

                    changed =
                        true;

                }

            }

        }

    }


    return active;
}


export function isTagSourceActive(
    pcsData: unknown,
    source: string
): boolean {

    if (
        !source ||
        source ===
            "__pcs__"
    ) {
        return true;
    }

    const active =
        collectActiveSourceNames(
            pcsData
        );

    const sourceName =
        basenameWithoutExtension(
            source
        );

    return (
        active.has(
            normalize(
                source
            )
        ) ||
        active.has(
            normalize(
                sourceName
            )
        )
    );
}


function storedTagHasAncestryWide(
    choice: StoredTagChoice
): boolean {

    const tag =
        choice.tag
            .replace(
                /\s+/g,
                ""
            )
            .toLowerCase();


    return /(?:^|,)ancestrywide(?:,|$)/.test(
        tag
    );

}


function isAncestryBranchChoice(
    choice: StoredTagChoice
): boolean {

    if (
        choice.modifier !==
            "choice"
    ) {

        return false;

    }


    const tag =
        choice.tag
            .toLowerCase();


    if (
        tag.includes(
            "selvaultchildren"
        )
    ) {

        return true;

    }


    return choice.values.some(
        value =>
            /(?:^|[\\/])ancestries(?:[\\/]|$)/i.test(
                value
            )
    );

}


type AncestryStructuralState = {
    rootAliases:
        Set<string>;

    structuralAliases:
        Set<string>;

    parentsWithSelectedChild:
        Set<string>;
};


function addSourceAliases(
    target: Set<string>,
    value: unknown
) {

    const text =
        asString(
            value
        );


    if (
        !text ||
        !text.trim()
    ) {

        return;

    }


    target.add(
        normalize(
            text
        )
    );

    target.add(
        normalize(
            basenameWithoutExtension(
                text
            )
        )
    );

}


function sourceMatchesAliases(
    aliases: Set<string>,
    value: string
): boolean {

    return (
        aliases.has(
            normalize(
                value
            )
        ) ||
        aliases.has(
            normalize(
                basenameWithoutExtension(
                    value
                )
            )
        )
    );

}


function getAncestryStructuralState(
    pcsData: unknown
): AncestryStructuralState {

    const rootAliases =
        new Set<string>();

    const structuralAliases =
        new Set<string>();

    const parentsWithSelectedChild =
        new Set<string>();


    const pcs =
        asRecord(
            pcsData
        );

    const overview =
        asRecord(
            pcs?.overview
        );

    const ancestry =
        overview?.ancestry ??
        overview?.race;


    addSourceAliases(
        rootAliases,
        ancestry
    );

    addSourceAliases(
        structuralAliases,
        ancestry
    );


    if (
        structuralAliases.size ===
            0
    ) {

        return {
            rootAliases,
            structuralAliases,
            parentsWithSelectedChild,
        };

    }


    const choices =
        Object.values(
            getTagState(
                pcsData
            ).choices ??
            {}
        );


    let changed =
        true;

    let safety =
        0;


    while (
        changed &&
        safety <
            16
    ) {

        changed =
            false;

        safety +=
            1;


        for (
            const choice
            of choices
        ) {

            if (
                !isAncestryBranchChoice(
                    choice
                ) ||
                !sourceMatchesAliases(
                    structuralAliases,
                    choice.source
                ) ||
                choice.values.length ===
                    0
            ) {

                continue;

            }


            addSourceAliases(
                parentsWithSelectedChild,
                choice.source
            );


            for (
                const value
                of choice.values
            ) {

                const before =
                    structuralAliases.size;


                addSourceAliases(
                    structuralAliases,
                    value
                );


                if (
                    structuralAliases.size >
                    before
                ) {

                    changed =
                        true;

                }

            }

        }

    }


    return {
        rootAliases,
        structuralAliases,
        parentsWithSelectedChild,
    };

}


function isStructuralOnlyAncestrySource(
    pcsData: unknown,
    source: string
): boolean {

    const state =
        getAncestryStructuralState(
            pcsData
        );


    if (
        !sourceMatchesAliases(
            state.structuralAliases,
            source
        )
    ) {

        return false;

    }


    /*
     * The ancestry root is always descriptive/structural unless a tag
     * explicitly opts into inheritance with `ancestrywide`.
     *
     * A selected lineage node also becomes structural while it has a
     * selected descendant. Therefore, in:
     *
     * Aarakocra -> The Flightless -> Kakapo
     *
     * Aarakocra and The Flightless are structural; Kakapo is the normal
     * mechanical source.
     */
    return (
        sourceMatchesAliases(
            state.rootAliases,
            source
        ) ||
        sourceMatchesAliases(
            state.parentsWithSelectedChild,
            source
        )
    );

}


function isStoredChoiceActive(
    pcsData: unknown,
    choice:
        StoredTagChoice
): boolean {

    if (
        !choice.retained &&
        isStructuralOnlyAncestrySource(
            pcsData,
            choice.source
        )
    ) {

        const allowedStructuralChoice =
            isAncestryBranchChoice(
                choice
            );


        const explicitlyInherited =
            storedTagHasAncestryWide(
                choice
            );


        if (
            !allowedStructuralChoice &&
            !explicitlyInherited
        ) {

            return false;

        }

    }


    if (
        !choice.retained &&
        !isTagSourceActive(
            pcsData,
            choice.source
        )
    ) {
        return false;
    }

    return (
        choice.conditions ??
        []
    ).every(
        condition =>
            evaluateStoredTagCondition(
                pcsData,
                condition
            )
    );
}


export function getActiveTagChoices(
    pcsData: unknown
): StoredTagChoice[] {

    return Object
        .values(
            getTagState(
                pcsData
            ).choices ??
            {}
        )
        .filter(
            choice =>
                isStoredChoiceActive(
                    pcsData,
                    choice
                )
        );
}


function getActiveProficiencyEffectValues(
    pcsData: unknown,
    modifier: string
): string[] {

    return [
        ...new Set(
            getActiveTagChoices(
                pcsData
            )
                .filter(
                    choice =>
                        choice.modifier ===
                        modifier
                )
                .flatMap(
                    choice =>
                        choice.values
                )
        ),
    ];

}


export function getActiveGrantedExpertise(
    pcsData: unknown
): string[] {

    return getActiveProficiencyEffectValues(
        pcsData,
        "profexpertise"
    );

}


export function getActiveGrantedHalfProficiencies(
    pcsData: unknown
): string[] {

    return getActiveProficiencyEffectValues(
        pcsData,
        "profhalf"
    );

}


function matchesProficiencyTarget(
    values: string[],
    target: string
): boolean {

    const wanted =
        canonicalProficiencyTarget(
            target
        );


    return values.some(
        value =>
            canonicalProficiencyTarget(
                value
            ) ===
            wanted
    );

}


function isHalfProficiencyEligibleTarget(
    target: string
): boolean {

    const normalized =
        canonicalProficiencyTarget(
            target
        );


    if (
        normalized ===
            "savingthrow" ||
        normalized.endsWith(
            "save"
        )
    ) {

        return false;

    }


    return ![
        "maxhp",
        "maximumhp",
        "damagereduction",
        "movementspeed",
    ].includes(
        normalized
    );

}


function hasUniversalHalfProficiency(
    pcsData: unknown
): boolean {

    return getActiveGrantedHalfProficiencies(
        pcsData
    ).some(
        value =>
            normalize(
                value
            ) ===
            "allchecks"
    );

}


export function getActiveGrantedProficiencies(
    pcsData: unknown
): string[] {

    return getActiveProficiencyEffectValues(
        pcsData,
        "profadd"
    );
}


export function hasActiveGrantedProficiency(
    pcsData: unknown,
    target: string
): boolean {

    const wanted =
        canonicalProficiencyTarget(
            target
        );


    return getActiveGrantedProficiencies(
        pcsData
    ).some(
        value =>
            canonicalProficiencyTarget(
                value
            ) ===
            wanted
    );
}


export function applyGrantedProficiency(
    pcsData: unknown,
    target: string,
    current: string
): string {

    if (
        current ===
        "expertise"
    ) {

        return current;

    }


    if (
        matchesProficiencyTarget(
            getActiveGrantedExpertise(
                pcsData
            ),
            target
        )
    ) {

        return "expertise";

    }


    if (
        hasActiveGrantedProficiency(
            pcsData,
            target
        )
    ) {

        return "proficient";

    }


    if (
        current ===
            "none" &&
        isHalfProficiencyEligibleTarget(
            target
        ) &&
        (
            hasUniversalHalfProficiency(
                pcsData
            ) ||
            matchesProficiencyTarget(
                getActiveGrantedHalfProficiencies(
                    pcsData
                ),
                target
            )
        )
    ) {

        return "half";

    }


    return current;
}
