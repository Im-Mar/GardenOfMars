import {
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    useRoll,
} from "../context/RollContext";

import {
    useCombat,
} from "../context/CombatContext";

import {
    useTagPCS,
} from "../tags/TagPCSContext";

import {
    buildPCSFileContent,
    dispatchPCSFileUpdate,
    parsePCSFileContent,
} from "../tags/tagPCSFile";

import {
    getStoredTagChoice,
    hasActiveRuntimeState,
    isTagSourceActive,
    makeTagChoiceId,
    setStoredTagChoice,
} from "../tags/tagState";

import {
    executeTagAction,
} from "../tags/tagActionResolver";

import {
    describeRollPlan,
    evaluateTagCondition,
    planTagRoll,
    previewRollPlan,
    rollPlanNeedsPCS,
} from "../tags/tagExpressions";

import {
    parseSelectionExpression,
    parseTag,
} from "../tags/tagParser";

import {
    displayReferenceName,
    resolveVaultReference,
} from "../tags/tagVaultResolver";

import {
    getVaultChildSelection,
    getVaultFastIndex,
    getVaultFolderSelection,
} from "../tags/vaultFastIndex";

import {
    hydrateSpellTextSelection,
} from "../spells/spellSystem";

import {
    hydrateClassFeatureTextSelection,
} from "../tags/classFeatureSelections";

import type {
    ParsedTag,
    SelectionExpression,
    TagActionResolution,
    VaultLikeItem,
} from "../tags/types";

import TagActionDialog, {
    type TagSelectionRequest,
} from "./tags/TagActionDialog";

import "./tags/tag.css";


const STANDARD_DAMAGE_TYPES =
    new Set([
        "acid",
        "bludgeoning",
        "cold",
        "fire",
        "force",
        "lightning",
        "necrotic",
        "piercing",
        "poison",
        "psychic",
        "radiant",
        "slashing",
        "thunder",
    ]);


const WARNED_TAG_MESSAGES =
    new Set<string>();


function warnTagOnce(
    key: string,
    message: string,
    details?: unknown
) {

    if (
        WARNED_TAG_MESSAGES.has(
            key
        )
    ) {

        return;

    }


    WARNED_TAG_MESSAGES.add(
        key
    );


    if (
        details !==
        undefined
    ) {

        console.warn(
            message,
            details
        );

        return;

    }


    console.warn(
        message
    );

}


const RECHARGE_LABELS:
    Record<string, string> = {
    am: "dawn",
    pm: "dusk",
    "00": "midnight",
    "12": "noon",
    na: "never",
    "??": "consult feature text",
    turn: "turn",
    shortrest: "short rest",
    longrest: "long rest",
};


type Props = {
    raw: string;

    vault: VaultLikeItem[];

    followThread: (
        name: string
    ) => void;

    sourcePath?: string;
};


type LoadedPC = {
    path?: string;

    name?: string;

    data?: unknown;

    notes?: string;

    live: boolean;
};


function getPCSName(
    path: string
): string {
    return displayReferenceName(path);
}


function tagHasAction(
    parsed: ParsedTag
): boolean {
    return parsed.modifiers.some(
        modifier =>
            [
                "atk",
                "dmg",
                "action",
                "bonusaction",
                "reaction",
                "movement",
                "objectinteraction",
                "cost",
                "state",
                "clearstate",
            ].includes(
                modifier.key
            )
    );
}


function subjectMustResolve(
    parsed: ParsedTag
): boolean {

    if (!parsed.subject) {

        return false;

    }


    /*
     * Mechanical tags are allowed to use a subject as a label:
     *
     * <Longsword, Atk:STR, ...>
     * <Superior Strike, action:1, ...>
     *
     * A subject-only tag, a qualified path, or an explicit
     * filename is a true vault reference and should resolve.
     */
    return (
        parsed.modifiers.length ===
            0 ||
        /[\\/]/.test(
            parsed.subject
        ) ||
        /\.[a-z0-9]+$/i.test(
            parsed.subject
        )
    );

}


function numberLabel(
    value: string | undefined,
    singular: string,
    plural: string = singular
): string {
    const number = Number(value);

    if (Number.isFinite(number)) {
        return `${value} ${
            number === 1
                ? singular
                : plural
        }`;
    }

    return `${value ?? "?"} ${plural}`;
}


const PERSISTENT_SOURCE_EFFECT_KEYS =
    new Set([
        "profadd",
        "profexpertise",
        "profhalf",
        "choice",

        "abilitybonus",
        "abilitybonusbytier",
        "skillbonus",
        "skillbonusbytier",
        "savebonus",
        "savebonusbytier",
        "speed",
        "speedbonus",
        "movementmode",
        "acbase",
        "hpbonusperlevel",
        "size",
        "language",
        "sense",
        "resistance",
        "immunity",
    ]);


function isPersistentTagModifier(
    parsed: ParsedTag,
    key: string
): boolean {

    if (
        PERSISTENT_SOURCE_EFFECT_KEYS.has(
            key
        )
    ) {

        return true;

    }


    /*
     * Resource / max / recharge become one persistent definition
     * only when the tag actually declares a resource.
     */
    const definesResource =
        parsed.modifiers.some(
            modifier =>
                modifier.key ===
                "resource"
        );


    return (
        definesResource &&
        (
            key ===
                "resource" ||
            key ===
                "max" ||
            key ===
                "min" ||
            key ===
                "recharge"
        )
    );
}


function hydrateVaultSelection(
    selection: SelectionExpression,
    vault: VaultLikeItem[],
    sourcePath?: string,
    pcsData?: unknown,
    sourceTagSubject?: string
): SelectionExpression {

    const spellSelection =
        hydrateSpellTextSelection(
            selection,
            vault,
            sourcePath,
            pcsData,
            sourceTagSubject
        );


    /*
     * Spell text selectors are a special case because their legal option
     * list is filtered by class, character level, and already-selected
     * spells.  Preserve that fully hydrated list exactly as returned.
     */
    if (
        selection.mode ===
            "text" &&
        spellSelection.mode ===
            "vault"
    ) {
        return spellSelection;
    }


    /*
     * Generic class-feature fallback.  A free-text selector whose prompt
     * matches a folder name beneath its own Classes/<Class> tree becomes
     * a recursive Markdown vault selector.  Examples:
     *
     *   seltext4(Artificer infusion)
     *       -> Classes/Artificer/Artificer Infusions
     *
     *   seltext2(Eldritch invocation)
     *       -> Classes/Warlock/.../Eldritch Invocations
     *
     * Matching is intentionally conservative: after stripping words such
     * as "additional" and normalizing singular/plural forms, the folder
     * basename must match the prompt.  Unrelated free-text choices remain
     * free text.
     */
    const hydratedSelection =
        hydrateClassFeatureTextSelection(
            spellSelection,
            vault,
            sourcePath
        );


    if (
        hydratedSelection.mode !==
            "vault" ||
        !hydratedSelection.folder
    ) {

        return hydratedSelection;

    }


    const indexed =
        hydratedSelection.scope ===
            "children"
            ? getVaultChildSelection(
                vault,
                hydratedSelection.folder,
                hydratedSelection.extensions
            )
            : getVaultFolderSelection(
                vault,
                hydratedSelection.folder,
                hydratedSelection.extensions
            );


    return {
        ...hydratedSelection,

        options:
            indexed.options,

        optionLabels:
            indexed.optionLabels,
    };

}


function describeSelection(
    selection: SelectionExpression
): string {

    if (
        selection.mode ===
            "text"
    ) {

        return (
            selection.prompt ??
            "text value"
        );

    }


    if (
        selection.mode ===
            "vault"
    ) {

        return `from ${
            selection.folder ??
            "vault folder"
        }`;

    }


    return selection.options.join(
        " / "
    );

}


function resolveSelectionRequests(
    parsed: ParsedTag,
    persistent: boolean,
    vault: VaultLikeItem[],
    sourcePath?: string,
    pcsData?: unknown
): TagSelectionRequest[] {
    return parsed.modifiers
        .map(
            modifier => {
                const parsedSelection =
                    parseSelectionExpression(
                        modifier.value
                    );


                const selection =
                    parsedSelection
                        ? hydrateVaultSelection(
                            parsedSelection,
                            vault,
                            sourcePath,
                            pcsData,
                            parsed.subject
                        )
                        : null;


                if (
                    !selection ||
                    isPersistentTagModifier(
                        parsed,
                        modifier.key
                    ) !== persistent
                ) {
                    return null;
                }

                return {
                    modifierIndex:
                        modifier.index,
                    label:
                        modifier.rawKey,
                    selection,
                };
            }
        )
        .filter(
            (
                value
            ): value is TagSelectionRequest =>
                value !== null
        );
}


function getExplicitPCS(
    parsed: ParsedTag,
    vault: VaultLikeItem[]
): VaultLikeItem | undefined {
    const candidates = [
        ...parsed.references,
    ];

    if (parsed.subject) {
        candidates.push(parsed.subject);
    }

    for (const candidate of candidates) {
        const resolved =
            resolveVaultReference(
                candidate,
                vault,
                ["pcs"]
            );

        if (
            resolved.status ===
            "resolved"
        ) {
            return resolved.item;
        }
    }

    return undefined;
}


function needsPCSForTag(
    parsed: ParsedTag
): boolean {
    if (
        parsed.modifiers.some(
            modifier =>
                [
                    "action",
                    "bonusaction",
                    "reaction",
                    "movement",
                    "objectinteraction",
                    "cost",
                    "requires",
                    "when",
                    "state",
                    "clearstate",
                ].includes(
                    modifier.key
                )
        )
    ) {
        return true;
    }

    for (const modifier of parsed.modifiers) {
        if (
            modifier.key !== "atk" &&
            modifier.key !== "dmg"
        ) {
            continue;
        }

        try {
            const plan =
                planTagRoll(
                    modifier.value ?? "",
                    modifier.key === "atk"
                        ? "attack"
                        : "damage"
                );

            if (rollPlanNeedsPCS(plan)) {
                return true;
            }
        }
        catch {
            return false;
        }
    }

    return false;
}


export default function TagRenderer({
    raw,
    vault,
    followThread,
    sourcePath,
}: Props) {
    const parsed =
        useMemo(
            () => parseTag(raw),
            [raw]
        );

    const livePCS =
        useTagPCS();

    const {
        roll,
    } = useRoll();

    const combat =
        useCombat();

    const pcsFiles =
        useMemo(
            () =>
                getVaultFastIndex(
                    vault
                ).pcsFiles,
            [vault]
        );

    const subjectResolution =
        useMemo(
            () =>
                parsed.subject
                    ? resolveVaultReference(
                        parsed.subject,
                        vault
                    )
                    : null,
            [
                parsed.subject,
                vault,
            ]
        );

    const explicitPCS =
        useMemo(
            () =>
                getExplicitPCS(
                    parsed,
                    vault
                ),
            [
                parsed,
                vault,
            ]
        );

    const runtimeSelectionRequests =
        useMemo(
            () =>
                resolveSelectionRequests(
                    parsed,
                    false,
                    vault,
                    sourcePath,
                    livePCS?.pcData
                ),
            [
                parsed,
                vault,
                sourcePath,
                livePCS?.pcData,
            ]
        );

    const persistentSelectionRequests =
        useMemo(
            () =>
                resolveSelectionRequests(
                    parsed,
                    true,
                    vault,
                    sourcePath,
                    livePCS?.pcData
                ),
            [
                parsed,
                vault,
                sourcePath,
                livePCS?.pcData,
            ]
        );

    const persistentModifiers =
        useMemo(
            () =>
                parsed.modifiers.filter(
                    modifier =>
                        isPersistentTagModifier(
                            parsed,
                            modifier.key
                        )
                ),
            [parsed]
        );

    const mechanical =
        tagHasAction(parsed);

    const needsPCS =
        needsPCSForTag(parsed);

    const [
        dialogOpen,
        setDialogOpen,
    ] = useState(false);

    const [
        selectedPCSPath,
        setSelectedPCSPath,
    ] = useState(
        explicitPCS?.path ?? ""
    );

    const [
        selections,
        setSelections,
    ] = useState<
        Record<number, string[]>
    >({});

    const [
        persistentChoiceOverrides,
        setPersistentChoiceOverrides,
    ] = useState<
        Record<number, string[]>
    >({});

    const [
        choosingPersistent,
        setChoosingPersistent,
    ] = useState(false);

    const [
        error,
        setError,
    ] = useState<
        string | null
    >(null);

    const [
        busy,
        setBusy,
    ] = useState(false);

    const [
        resolution,
        setResolution,
    ] = useState<
        TagActionResolution | null
    >(null);

    const [
        numericPreviews,
        setNumericPreviews,
    ] = useState<
        Record<number, string>
    >({});


    const storedPersistentChoiceDisplay =
        useMemo(
            () => {
                if (
                    !livePCS ||
                    persistentModifiers.length === 0
                ) {
                    return {};
                }

                const next:
                    Record<number, string[]> = {};

                for (
                    const modifier
                    of persistentModifiers
                ) {
                    const source =
                        sourcePath ??
                        "__pcs__";

                    const id =
                        makeTagChoiceId(
                            source,
                            parsed.raw,
                            modifier.index
                        );

                    const choice =
                        getStoredTagChoice(
                            livePCS.pcData,
                            id
                        );

                    if (choice) {
                        next[
                            modifier.index
                        ] =
                            choice.values;
                    }
                }

                return next;
            },
            [
                livePCS,
                parsed.raw,
                persistentModifiers,
                sourcePath,
            ]
        );


    const persistentChoiceDisplay = {
        ...storedPersistentChoiceDisplay,
        ...persistentChoiceOverrides,
    };


    useEffect(() => {
        if (
            parsed.subject &&
            subjectMustResolve(
                parsed
            ) &&
            subjectResolution?.status ===
                "ambiguous"
        ) {

            warnTagOnce(
                `subject:ambiguous:${parsed.subject}`,
                `🏷️ Ambiguous tag reference "${parsed.subject}". Use a parent folder to disambiguate.`,
                subjectResolution.matches
            );

        }

        if (
            parsed.subject &&
            subjectMustResolve(
                parsed
            ) &&
            subjectResolution?.status ===
                "missing"
        ) {

            warnTagOnce(
                `subject:missing:${parsed.subject}`,
                `🏷️ Could not resolve tag reference "${parsed.subject}".`
            );

        }

        for (
            const reference
            of parsed.references
        ) {
            const resolved =
                resolveVaultReference(
                    reference,
                    vault
                );

            if (
                resolved.status ===
                "missing"
            ) {
                warnTagOnce(
                    `reference:missing:${reference}`,
                    `🏷️ Could not resolve tag reference "${reference}".`
                );
            }

            if (
                resolved.status ===
                "ambiguous"
            ) {
                warnTagOnce(
                    `reference:ambiguous:${reference}`,
                    `🏷️ Ambiguous tag reference "${reference}".`,
                    resolved.matches
                );
            }
        }

        for (
            const modifier
            of parsed.modifiers
        ) {
            if (!modifier.known) {
                warnTagOnce(
                    `modifier:unknown:${modifier.rawKey.toLowerCase()}`,
                    `🏷️ Unknown tag modifier "${modifier.rawKey}"; ignoring.`
                );
            }
        }
    }, [
        parsed,
        subjectResolution,
        vault,
    ]);


    useEffect(() => {
        if (!livePCS) {
            return;
        }

        const pcData =
            livePCS.pcData;

        const pcPath =
            livePCS.pcPath ??
            undefined;

        let cancelled = false;

        async function buildPreviews() {
            const next:
                Record<number, string> = {};

            for (
                const modifier
                of parsed.modifiers
            ) {
                if (
                    modifier.key !==
                        "atk" &&
                    modifier.key !==
                        "dmg"
                ) {
                    continue;
                }

                try {
                    const plan =
                        planTagRoll(
                            modifier.value ??
                                "",
                            modifier.key ===
                                "atk"
                                ? "attack"
                                : "damage"
                        );

                    next[
                        modifier.index
                    ] =
                        await previewRollPlan(
                            plan,
                            pcData,
                            pcPath
                        );
                }
                catch {
                    // Keep descriptive preview.
                }
            }

            if (!cancelled) {
                setNumericPreviews(next);
            }
        }

        void buildPreviews();

        return () => {
            cancelled = true;
        };
    }, [
        livePCS,
        parsed,
    ]);


    const displayedNumericPreviews =
        livePCS
            ? numericPreviews
            : {};


    async function loadPC():
        Promise<LoadedPC> {
        if (
            livePCS &&
            (
                !selectedPCSPath ||
                livePCS.pcPath ===
                    selectedPCSPath
            )
        ) {
            return {
                path:
                    livePCS.pcPath ??
                    undefined,
                name:
                    livePCS.pcName,
                data:
                    livePCS.pcData,
                live:
                    true,
            };
        }

        const path =
            selectedPCSPath ||
            explicitPCS?.path;

        if (!path) {
            if (needsPCS) {
                throw new Error(
                    "Choose a character before using this tag."
                );
            }

            return {
                live: false,
            };
        }

        const content =
            await window
                .gardenOfMars
                .readFile(
                    path
                );

        const parsedFile =
            parsePCSFileContent(
                content
            );

        return {
            path,
            name:
                getPCSName(path),
            data:
                parsedFile.data,
            notes:
                parsedFile.notes,
            live:
                false,
        };
    }


    async function resolveAction() {
        setError(null);
        setBusy(true);

        try {
            for (
                const request
                of runtimeSelectionRequests
            ) {
                const chosen =
                    selections[
                        request.modifierIndex
                    ] ?? [];

                if (
                    chosen.length !==
                    request.selection.count
                ) {
                    throw new Error(
                        `${request.label} requires exactly ${request.selection.count} selection${
                            request.selection.count ===
                            1
                                ? ""
                                : "s"
                        }.`
                    );
                }
            }

            const pc =
                await loadPC();

            const result =
                await executeTagAction(
                    parsed,
                    {
                        pcData:
                            pc.data,
                        pcPath:
                            pc.path,
                        pcName:
                            pc.name,
                        sourcePath,
                        sourceName:
                            title,
                        selections,
                        roll,
                        combat: {
                            active:
                                combat
                                    .state
                                    .active,
                            activeEntryId:
                                combat
                                    .state
                                    .activeEntryId,
                            entries:
                                combat
                                    .sortedEntries,
                            getTurnResources:
                                combat
                                    .getTurnResources,
                            spendMovement:
                                combat
                                    .spendMovement,
                            spendAction:
                                combat
                                    .spendAction,
                            spendBonusAction:
                                combat
                                    .spendBonusAction,
                            spendReaction:
                                combat
                                    .spendReaction,
                            spendObjectInteraction:
                                combat
                                    .spendObjectInteraction,
                        },
                        commitPCSData:
                            async (
                                nextData
                            ) => {
                                if (
                                    pc.live &&
                                    livePCS
                                ) {
                                    livePCS
                                        .commitPCSData(
                                            nextData
                                        );

                                    return;
                                }

                                if (
                                    !pc.path ||
                                    pc.notes ===
                                        undefined
                                ) {
                                    throw new Error(
                                        "Cannot save PCS resource changes without a PCS file."
                                    );
                                }

                                const content =
                                    buildPCSFileContent(
                                        nextData,
                                        pc.notes
                                    );

                                await window
                                    .gardenOfMars
                                    .saveFile(
                                        pc.path,
                                        content
                                    );

                                dispatchPCSFileUpdate(
                                    pc.path,
                                    content
                                );
                            },
                    }
                );

            setResolution(result);
            setDialogOpen(false);
        }
        catch (actionError) {
            const message =
                actionError instanceof
                    Error
                    ? actionError.message
                    : String(
                        actionError
                    );

            setError(message);

            if (!dialogOpen) {
                setDialogOpen(true);
            }
        }
        finally {
            setBusy(false);
        }
    }


    async function savePersistentChoices() {
        setError(null);
        setBusy(true);

        try {
            for (
                const request
                of persistentSelectionRequests
            ) {
                const chosen =
                    selections[
                        request.modifierIndex
                    ] ?? [];

                const normalizedChosen =
                    chosen
                        .map(
                            value =>
                                value.trim()
                        )
                        .filter(
                            Boolean
                        );

                if (
                    normalizedChosen.length !==
                    request.selection.count
                ) {
                    throw new Error(
                        `${request.selection.prompt ?? request.label} requires exactly ${request.selection.count} selection${
                            request.selection.count === 1
                                ? ""
                                : "s"
                        }.`
                    );
                }

                if (
                    request.selection.mode !==
                        "text" &&
                    new Set(
                        normalizedChosen
                    ).size !==
                        normalizedChosen.length
                ) {
                    throw new Error(
                        `${request.label} selections must be unique.`
                    );
                }


                if (
                    request.selection.mode ===
                        "vault" &&
                    normalizedChosen.some(
                        value =>
                            !request.selection.options.includes(
                                value
                            )
                    )
                ) {

                    throw new Error(
                        `${request.label} contains a choice that is no longer available under ${
                            request.selection.folder ??
                            "the configured vault folder"
                        }. Choose again.`
                    );

                }

            }

            const pc =
                await loadPC();

            if (!pc.data) {
                throw new Error(
                    "Choose a character before saving this build choice."
                );
            }

            const source =
                sourcePath ??
                "__pcs__";

            if (
                source !== "__pcs__" &&
                !isTagSourceActive(
                    pc.data,
                    source
                )
            ) {
                throw new Error(
                    "This source is not currently active on the selected character."
                );
            }

            const conditions =
                parsed.modifiers
                    .filter(
                        modifier =>
                            modifier.key ===
                                "when" &&
                            modifier.value
                    )
                    .map(
                        modifier =>
                            modifier.value!
                    );

            const retained =
                parsed.modifiers.some(
                    modifier =>
                        modifier.key ===
                            "retain"
                );


            for (
                const condition
                of conditions
            ) {
                const allowed =
                    await evaluateTagCondition(
                        condition,
                        pc.data,
                        pc.path
                    );

                if (!allowed) {
                    throw new Error(
                        `${title} is not available yet (${condition}).`
                    );
                }
            }

            let nextData =
                structuredClone(
                    pc.data
                );

            const nextDisplay:
                Record<number, string[]> = {
                    ...persistentChoiceDisplay,
                };

            for (
                const modifier
                of persistentModifiers
            ) {
                const selection =
                    parseSelectionExpression(
                        modifier.value
                    );

                const values =
                    selection
                        ? (
                            selections[
                                modifier.index
                            ] ??
                            []
                        )
                            .map(
                                value =>
                                    value.trim()
                            )
                            .filter(
                                Boolean
                            )
                        : (
                            modifier.value
                                ?.trim()
                                ? [
                                    modifier
                                        .value
                                        .trim(),
                                ]
                                : []
                        );

                if (
                    values.length ===
                    0
                ) {
                    continue;
                }

                const id =
                    makeTagChoiceId(
                        source,
                        parsed.raw,
                        modifier.index
                    );

                nextData =
                    setStoredTagChoice(
                        nextData,
                        {
                            id,
                            source,
                            sourceName:
                                sourcePath
                                    ? displayReferenceName(
                                        sourcePath
                                    )
                                    : "Character",
                            tag:
                                parsed.raw,
                            tagName:
                                title,
                            modifier:
                                modifier.key,
                            values,
                            conditions,
                            retained,
                        }
                    );

                nextDisplay[
                    modifier.index
                ] =
                    values;
            }

            if (
                pc.live &&
                livePCS
            ) {
                livePCS.commitPCSData(
                    nextData
                );
            }
            else {
                if (
                    !pc.path ||
                    pc.notes === undefined
                ) {
                    throw new Error(
                        "Cannot save this build choice without a PCS file."
                    );
                }

                const content =
                    buildPCSFileContent(
                        nextData,
                        pc.notes
                    );

                await window
                    .gardenOfMars
                    .saveFile(
                        pc.path,
                        content
                    );

                dispatchPCSFileUpdate(
                    pc.path,
                    content
                );
            }

            setPersistentChoiceOverrides(
                nextDisplay
            );

            setChoosingPersistent(false);
            setDialogOpen(false);
        }
        catch (choiceError) {
            setError(
                choiceError instanceof Error
                    ? choiceError.message
                    : String(choiceError)
            );

            setDialogOpen(true);
        }
        finally {
            setBusy(false);
        }
    }


    function startPersistentChoice() {
        setError(null);

        const initial:
            Record<number, string[]> = {};

        for (
            const request
            of persistentSelectionRequests
        ) {
            initial[
                request.modifierIndex
            ] =
                persistentChoiceDisplay[
                    request.modifierIndex
                ] ?? [];
        }

        setSelections(initial);
        setChoosingPersistent(true);
        setDialogOpen(true);
    }


    function startUse() {
        setChoosingPersistent(false);
        setSelections({});
        setError(null);

        const shouldChoosePCS =
            needsPCS &&
            !livePCS &&
            !explicitPCS;

        const shouldChoose =
            shouldChoosePCS ||
            runtimeSelectionRequests.length > 0;

        if (shouldChoose) {
            setDialogOpen(true);
            return;
        }

        void resolveAction();
    }


    const details: string[] = [];

    for (
        const modifier
        of parsed.modifiers
    ) {
        switch (modifier.key) {
            case "range":
                details.push(
                    `Range: ${modifier.value} ft`
                );
                break;

            case "uses":
                details.push(
                    numberLabel(
                        modifier.value,
                        "use",
                        "uses"
                    )
                );
                break;

            case "recharge": {
                const rawRecharge =
                    modifier.value
                        ?.toLowerCase() ??
                    "";

                details.push(
                    `Recharges: ${
                        RECHARGE_LABELS[
                            rawRecharge
                        ] ??
                        modifier.value ??
                        "?"
                    }`
                );
                break;
            }

            case "concentration":
                details.push(
                    "Concentration"
                );
                break;

            case "ritual":
                details.push(
                    "Ritual"
                );
                break;

            case "weight":
                details.push(
                    `${modifier.value} lb`
                );
                break;

            case "category":
                details.push(
                    modifier.value ?? ""
                );
                break;

            case "profreq":
                details.push(
                    `Requires proficiency: ${modifier.value}`
                );
                break;

            case "requires":
                details.push(
                    `Requires: ${modifier.value}`
                );
                break;

            case "when":
                details.push(
                    `When: ${modifier.value}`
                );
                break;

            case "action":
                details.push(
                    numberLabel(
                        modifier.value,
                        "Action",
                        "Actions"
                    )
                );
                break;

            case "bonusaction":
                details.push(
                    numberLabel(
                        modifier.value,
                        "Bonus Action",
                        "Bonus Actions"
                    )
                );
                break;

            case "reaction":
                details.push(
                    numberLabel(
                        modifier.value,
                        "Reaction",
                        "Reactions"
                    )
                );
                break;

            case "movement":
                details.push(
                    `${modifier.value} ft movement`
                );
                break;

            case "objectinteraction":
                details.push(
                    numberLabel(
                        modifier.value,
                        "Object Interaction",
                        "Object Interactions"
                    )
                );
                break;

            case "cost":
                details.push(
                    `Cost: ${modifier.value}`
                );
                break;

            case "atk": {

                const selection =
                    parseSelectionExpression(
                        modifier.value
                    );

                if (selection) {
                    details.push(
                        `Attack: choose ${
                            describeSelection(
                                selection
                            )
                        }`
                    );

                    break;
                }

                try {
                    const plan =
                        planTagRoll(
                            modifier.value ?? "",
                            "attack"
                        );

                    details.push(
                        `Attack: ${
                            displayedNumericPreviews[
                                modifier.index
                            ] ??
                            describeRollPlan(
                                plan
                            )
                        }`
                    );
                }
                catch {
                    details.push(
                        `Attack: ${modifier.value}`
                    );
                }

                break;
            }

            case "dmg": {

                const selection =
                    parseSelectionExpression(
                        modifier.value
                    );

                if (selection) {
                    details.push(
                        `Damage: choose ${
                            describeSelection(
                                selection
                            )
                        }`
                    );

                    break;
                }

                try {
                    const plan =
                        planTagRoll(
                            modifier.value ?? "",
                            "damage"
                        );

                    details.push(
                        `Damage: ${
                            displayedNumericPreviews[
                                modifier.index
                            ] ??
                            describeRollPlan(
                                plan
                            )
                        }`
                    );
                }
                catch {
                    details.push(
                        `Damage: ${modifier.value}`
                    );
                }

                break;
            }

            case "versatile":
                details.push(
                    `Versatile (${modifier.value ?? "alternate damage"})`
                );
                break;

            case "dmgtype": {
                const selection =
                    parseSelectionExpression(
                        modifier.value
                    );

                if (selection) {
                    details.push(
                        `Damage Type: choose ${
                            describeSelection(
                                selection
                            )
                        }`
                    );
                    break;
                }

                const value =
                    modifier.value
                        ?.trim() ??
                    "";

                if (
                    STANDARD_DAMAGE_TYPES.has(
                        value.toLowerCase()
                    )
                ) {
                    details.push(
                        `${value} Damage`
                    );
                    break;
                }

                const custom =
                    resolveVaultReference(
                        value,
                        vault
                    );

                if (
                    custom.status ===
                    "resolved"
                ) {
                    details.push(
                        `${displayReferenceName(
                            value
                        )} Damage`
                    );
                }
                else if (value) {
                    console.warn(
                        `🏷️ Unknown value "${value}" for Dmgtype; ignoring.`
                    );
                }

                break;
            }

            case "state": {

                const value =
                    modifier.value
                        ?.trim() ??
                    "";

                const active =
                    value &&
                    livePCS
                        ? hasActiveRuntimeState(
                            livePCS.pcData,
                            value
                        )
                        : false;

                details.push(
                    active
                        ? `State: ${value} (active)`
                        : `Activates: ${value}`
                );

                break;
            }


            case "clearstate":

                details.push(
                    `Ends: ${modifier.value}`
                );

                break;


            case "duration":

                details.push(
                    `Duration: ${modifier.value}`
                );

                break;


            case "bonus":
                details.push(
                    `Bonus: ${modifier.value}`
                );
                break;

            case "profadd":
            case "profexpertise":
            case "profhalf": {
                const selection =
                    parseSelectionExpression(
                        modifier.value
                    );

                const chosen =
                    persistentChoiceDisplay[
                        modifier.index
                    ];


                const effectLabel =
                    modifier.key ===
                        "profexpertise"
                        ? "Expertise"
                        : modifier.key ===
                            "profhalf"
                            ? "Half Proficiency"
                            : "Proficiency";


                if (selection) {
                    const choiceLabel =
                        selection.mode ===
                            "text"
                            ? selection.prompt
                            : selection.options.join(
                                " / "
                            );

                    const countLabel =
                        selection.count ===
                            1
                            ? effectLabel
                            : `${effectLabel} choices`;

                    details.push(
                        chosen?.length
                            ? `${effectLabel}: ${chosen.join(
                                ", "
                            )}`
                            : `Choose ${selection.count} ${countLabel.toLowerCase()}: ${choiceLabel}`
                    );

                    break;
                }


                details.push(
                    chosen?.length
                        ? `${effectLabel}: ${chosen.join(
                            ", "
                        )}`
                        : `${effectLabel}: ${modifier.value}`
                );

                break;
            }

            case "choice": {
                const selection =
                    parseSelectionExpression(
                        modifier.value
                    );

                const chosen =
                    persistentChoiceDisplay[
                        modifier.index
                    ];

                if (selection) {
                    const choiceLabel =
                        selection.mode ===
                            "text"
                            ? selection.prompt
                            : selection.options.join(
                                " / "
                            );

                    details.push(
                        chosen?.length
                            ? `Choice: ${chosen.join(
                                ", "
                            )}`
                            : `Choose ${selection.count}: ${choiceLabel}`
                    );

                    break;
                }

                details.push(
                    chosen?.length
                        ? `Choice: ${chosen.join(
                            ", "
                        )}`
                        : `Choice: ${modifier.value}`
                );
                break;
            }

            case "abilitybonus":
                details.push(
                    `Ability Bonus: ${
                        persistentChoiceDisplay[
                            modifier.index
                        ]?.join(
                            ", "
                        ) ??
                        modifier.value
                    }`
                );
                break;

            case "abilitybonusbytier":
                details.push(
                    `Ability Bonus by Profession Tier: ${modifier.value}`
                );
                break;

            case "skillbonus":
                details.push(
                    `Skill Bonus: ${modifier.value}`
                );
                break;

            case "skillbonusbytier":
                details.push(
                    `Skill Bonus by Profession Tier: ${modifier.value}`
                );
                break;

            case "savebonus":
                details.push(
                    `Save Bonus: ${modifier.value}`
                );
                break;

            case "savebonusbytier":
                details.push(
                    `Save Bonus by Profession Tier: ${modifier.value}`
                );
                break;

            case "speed":
                details.push(
                    `Speed: ${modifier.value}`
                );
                break;

            case "speedbonus":
                details.push(
                    `Speed Bonus: ${modifier.value}`
                );
                break;

            case "hpbonusperlevel":
                details.push(
                    `HP per Level: ${modifier.value}`
                );
                break;


            case "size":
                details.push(
                    `Size: ${modifier.value}`
                );
                break;

            case "language":
                details.push(
                    `Language: ${
                        persistentChoiceDisplay[
                            modifier.index
                        ]?.join(
                            ", "
                        ) ??
                        modifier.value
                    }`
                );
                break;

            case "sense":
                details.push(
                    `Sense: ${modifier.value}`
                );
                break;

            case "resistance":
                details.push(
                    `Resistance: ${modifier.value}`
                );
                break;

            case "immunity":
                details.push(
                    `Immunity: ${modifier.value}`
                );
                break;


            case "ancestrywide":
                details.push(
                    "Shared by all descendant lineages"
                );
                break;


            case "retain":
                details.push(
                    "Retained after source removal"
                );
                break;


            case "min":
                details.push(
                    `Minimum: ${modifier.value}`
                );
                break;


            case "attunementmax":
                details.push(
                    `Attunement maximum: ${modifier.value}`
                );
                break;

            case "grant":
                details.push(
                    `Grants: ${modifier.value}`
                );
                break;

            case "resource":
                details.push(
                    `Resource: ${modifier.value}`
                );
                break;

            default:
                if (
                    modifier.value &&
                    modifier.known
                ) {
                    details.push(
                        `${modifier.rawKey}: ${modifier.value}`
                    );
                }
                else if (
                    modifier.known
                ) {
                    details.push(
                        modifier.rawKey
                    );
                }
                break;
        }
    }

    const title =
        parsed.subject
            ? displayReferenceName(
                parsed.subject
            )
            : "Action";


    return (
        <span
            className="gom-tag"
            data-tag-source={
                sourcePath
            }
        >
            <span
                className="gom-tag-header"
            >
                {
                    parsed.subject &&
                    subjectResolution?.status ===
                        "resolved" &&
                    subjectResolution.item
                        ? (
                            <button
                                type="button"
                                className="gom-tag-subject"
                                onClick={() => {
                                    followThread(
                                        subjectResolution.item!.path
                                    );
                                }}
                            >
                                {title}
                            </button>
                        )
                        : (
                            <span
                                className="gom-tag-title"
                            >
                                {title}
                            </span>
                        )
                }

                {
                    (
                        mechanical ||
                        persistentModifiers.length > 0
                    ) && (
                        <span
                            className="gom-tag-actions"
                        >
                            {
                                persistentModifiers.length > 0 && (
                                    <button
                                        type="button"
                                        className="gom-tag-use"
                                        onClick={
                                            startPersistentChoice
                                        }
                                    >
                                        {
                                            Object.keys(
                                                persistentChoiceDisplay
                                            ).length > 0
                                                ? "Change"
                                                : persistentSelectionRequests.length > 0
                                                    ? "Choose"
                                                    : "Apply"
                                        }
                                    </button>
                                )
                            }

                            {
                                mechanical && (
                                    <button
                                        type="button"
                                        className="gom-tag-use"
                                        onClick={
                                            startUse
                                        }
                                    >
                                        Use
                                    </button>
                                )
                            }
                        </span>
                    )
                }
            </span>

            {details.length > 0 && (
                <span
                    className="gom-tag-details"
                >
                    {details.map(
                        (
                            detail,
                            index
                        ) => (
                            <span
                                key={
                                    `${detail}-${index}`
                                }
                                className="gom-tag-detail"
                            >
                                {detail}
                            </span>
                        )
                    )}
                </span>
            )}

            {resolution && (
                <span
                    className="gom-tag-result"
                >
                    {resolution.rolls.map(
                        (
                            resolvedRoll,
                            index
                        ) => (
                            <span
                                key={
                                    `${resolvedRoll.kind}-${index}`
                                }
                                className="gom-tag-roll-result"
                            >
                                <strong>
                                    {
                                        resolvedRoll.label
                                    }
                                    :
                                    {" "}
                                    {
                                        resolvedRoll.total
                                    }
                                </strong>

                                <span
                                    className="gom-tag-work"
                                >
                                    {
                                        resolvedRoll.work
                                    }
                                </span>
                            </span>
                        )
                    )}

                    {
                        resolution
                            .stateChanges
                            ?.map(
                                (
                                    state,
                                    index
                                ) => (
                                    <span
                                        key={
                                            `${state.name}-${state.active}-${index}`
                                        }
                                        className="gom-tag-state-result"
                                    >
                                        {
                                            state.active
                                                ? `${state.name} activated`
                                                : `${state.name} ended`
                                        }
                                    </span>
                                )
                            )
                    }


                    {
                        resolution.damageType &&
                        resolution.rolls.some(
                            item =>
                                item.kind ===
                                "damage"
                        ) && (
                            <span
                                className="gom-tag-damage-type"
                            >
                                {
                                    resolution.rolls
                                        .filter(
                                            item =>
                                                item.kind ===
                                                "damage"
                                        )
                                        .map(
                                            item =>
                                                item.total
                                        )
                                        .join(
                                            ", "
                                        )
                                }
                                {" "}
                                {
                                    resolution.damageType
                                }
                                {" Damage"}
                            </span>
                        )
                    }
                </span>
            )}

            {
                error &&
                !dialogOpen && (
                    <span
                        className="gom-tag-warning"
                    >
                        {error}
                    </span>
                )
            }

            <TagActionDialog
                open={dialogOpen}
                title={
                    choosingPersistent
                        ? `Choose for ${title}`
                        : `Use ${title}`
                }
                needsPCS={
                    (
                        choosingPersistent ||
                        needsPCS
                    ) &&
                    !livePCS &&
                    !explicitPCS
                }
                pcsFiles={pcsFiles}
                selectedPCSPath={
                    selectedPCSPath
                }
                setSelectedPCSPath={
                    setSelectedPCSPath
                }
                selectionRequests={
                    choosingPersistent
                        ? persistentSelectionRequests
                        : runtimeSelectionRequests
                }
                selections={selections}
                setSelections={
                    setSelections
                }
                error={error}
                busy={busy}
                onCancel={() => {
                    if (!busy) {
                        setDialogOpen(false);
                        setError(null);
                    }
                }}
                confirmLabel={
                    choosingPersistent
                        ? "Save choices"
                        : "Use"
                }
                onConfirm={() => {
                    if (
                        choosingPersistent
                    ) {
                        void savePersistentChoices();
                        return;
                    }

                    void resolveAction();
                }}
            />
        </span>
    );
}
