import {
    resourceCalculator,
} from "../resources/resourceCalculator";

import {
    resolveModifierExpression,
} from "../components/Roller/pcsRollVariables";

import type {
    RollOptions,
    RollResult,
} from "../components/Roller/types";

import {
    evaluateTagCondition,
    planTagRoll,
} from "./tagExpressions";

import {
    parseSelectionExpression,
} from "./tagParser";

import {
    clearRuntimeTagState,
    hasActiveRuntimeState,
    setRuntimeTagState,
} from "./tagState";

import type {
    ParsedTag,
    TagActionResolution,
    TagResolvedRoll,
    TagStateChange,
} from "./types";


export type TagCombatAdapter = {
    active: boolean;

    activeEntryId?: string;

    entries: {
        id: string;
        pcPath?: string;
    }[];

    getTurnResources: (
        entryId: string
    ) => {
        movementRemaining: number;
        actions: number;
        bonusActions: number;
        reactions: number;
        objectInteractions: number;
    } | null;

    spendMovement: (
        entryId: string,
        amount: number
    ) => void;

    spendAction: (
        entryId: string
    ) => void;

    spendBonusAction: (
        entryId: string
    ) => void;

    spendReaction: (
        entryId: string
    ) => void;

    spendObjectInteraction: (
        entryId: string
    ) => void;
};


function numericModifier(
    parsed: ParsedTag,
    key: string
): number {
    const modifier =
        parsed.modifiers.find(
            item => item.key === key
        );

    if (!modifier?.value) {
        return 0;
    }

    const value = Number(modifier.value);

    if (
        !Number.isFinite(value) ||
        value < 0
    ) {
        throw new Error(
            `${modifier.rawKey} must be a non-negative number.`
        );
    }

    return value;
}

function getPCSResources(
    pcData: any
): Record<string, number> {
    return pcData?.resources ?? {};
}

function resolveResourceId(
    requested: string,
    pcData: any
): string {
    const normalized = requested
        .trim()
        .toLowerCase()
        .replace(/[\s_-]+/g, "");

    const aliases: Record<string, string> = {
        sp: "spellPoints",
        spellpoint: "spellPoints",
        spellpoints: "spellPoints",
        warlocksp: "warlockSpellPoints",
        warlockspellpoints: "warlockSpellPoints",
        ki: "ki",
        hp: "hp",
    };

    if (aliases[normalized]) {
        return aliases[normalized];
    }

    const resources =
        getPCSResources(pcData);

    const direct =
        Object.keys(resources).find(
            key =>
                key
                    .toLowerCase()
                    .replace(/[\s_-]+/g, "") ===
                normalized
        );

    if (direct) {
        return direct;
    }

    const calculated =
        resourceCalculator(pcData);

    const calculatedMatch =
        calculated.find(
            resource =>
                resource.id
                    .toLowerCase()
                    .replace(/[\s_-]+/g, "") ===
                    normalized ||
                resource.label
                    .toLowerCase()
                    .replace(/[\s_-]+/g, "") ===
                    normalized
        );

    return calculatedMatch?.id ?? requested.trim();
}

async function parseResourceCosts(
    parsed: ParsedTag,
    pcData: any,
    pcPath?: string
): Promise<
    {
        id: string;
        requested: string;
        amount: number;
    }[]
> {
    const costs = parsed.modifiers.filter(
        modifier => modifier.key === "cost"
    );

    const result: {
        id: string;
        requested: string;
        amount: number;
    }[] = [];

    for (const cost of costs) {
        const raw = cost.value ?? "";
        const separator = raw.indexOf(":");

        if (separator <= 0) {
            throw new Error(
                `Invalid cost "${raw}". Use cost:SP:3 or cost:KI:1.`
            );
        }

        const requested =
            raw.slice(0, separator).trim();

        const amountExpression =
            raw.slice(separator + 1).trim();

        const resolved =
            await resolveModifierExpression({
                expression: amountExpression,
                pcData,
                pcPath,
            });

        const amount = resolved?.value ?? 0;

        if (
            !Number.isFinite(amount) ||
            amount < 0
        ) {
            throw new Error(
                `Invalid resource cost amount "${amountExpression}".`
            );
        }

        result.push({
            id: resolveResourceId(
                requested,
                pcData
            ),
            requested,
            amount,
        });
    }

    return result;
}

function currentResourceValue(
    id: string,
    pcData: any
): number {
    const stored =
        getPCSResources(pcData)[id];

    if (stored !== undefined) {
        return stored;
    }

    const calculated =
        resourceCalculator(pcData)
            .find(
                resource =>
                    resource.id === id
            );

    return calculated?.current ?? 0;
}

function formatRollWork(
    result: RollResult
): string {
    const die = result.dice.toLowerCase();
    const groups = result.groups ?? [];

    const dieLabel =
        die.replace(/^\d+/, "");

    const diceWork = groups
        .map(
            group =>
                `${group.selected}(${dieLabel})`
        )
        .join(" + ");

    const modifier =
        result.resolvedModifierExpression ??
        (
            result.modifier !== 0
                ? String(result.modifier)
                : ""
        );

    if (diceWork && modifier) {
        return `${diceWork} + ${modifier} = ${result.total}`;
    }

    if (diceWork) {
        return `${diceWork} = ${result.total}`;
    }

    return String(result.total);
}


export async function executeTagAction(
    parsed: ParsedTag,
    options: {
        pcData?: any;
        pcPath?: string;
        pcName?: string;
        sourcePath?: string;
        sourceName?: string;
        selections: Record<number, string[]>;
        roll: (
            options: RollOptions
        ) => Promise<RollResult>;
        combat: TagCombatAdapter;
        commitPCSData: (
            nextData: any
        ) => Promise<void> | void;
    }
): Promise<TagActionResolution> {
    const {
        pcData,
        pcPath,
        pcName,
        sourcePath,
        sourceName,
        selections,
        roll,
        combat,
        commitPCSData,
    } = options;

    const conditions =
        parsed.modifiers.filter(
            modifier =>
                (
                    modifier.key === "when" ||
                    modifier.key === "requires"
                ) &&
                modifier.value
        );

    for (const condition of conditions) {
        if (!pcData) {
            throw new Error(
                `${condition.rawKey} requires a PCS context.`
            );
        }

        const okay =
            await evaluateTagCondition(
                condition.value!,
                pcData,
                pcPath
            );

        if (!okay) {
            throw new Error(
                `${condition.rawKey} not satisfied: ${condition.value}`
            );
        }
    }

    const activateStates =
        parsed.modifiers
            .filter(
                modifier =>
                    modifier.key ===
                        "state" &&
                    modifier.value
            )
            .map(
                modifier =>
                    modifier.value!.trim()
            )
            .filter(
                Boolean
            );


    const clearStates =
        parsed.modifiers
            .filter(
                modifier =>
                    modifier.key ===
                        "clearstate" &&
                    modifier.value
            )
            .map(
                modifier =>
                    modifier.value!.trim()
            )
            .filter(
                Boolean
            );


    if (
        (
            activateStates.length >
                0 ||
            clearStates.length >
                0
        ) &&
        !pcData
    ) {

        throw new Error(
            "State changes require a PCS context."
        );

    }


    for (
        const state
        of activateStates
    ) {

        if (
            hasActiveRuntimeState(
                pcData,
                state
            )
        ) {

            throw new Error(
                `${state} is already active.`
            );

        }

    }


    for (
        const state
        of clearStates
    ) {

        if (
            !hasActiveRuntimeState(
                pcData,
                state
            )
        ) {

            throw new Error(
                `${state} is not currently active.`
            );

        }

    }


    const actionCost =
        numericModifier(parsed, "action");

    const bonusActionCost =
        numericModifier(parsed, "bonusaction");

    const reactionCost =
        numericModifier(parsed, "reaction");

    const movementCost =
        numericModifier(parsed, "movement");

    const objectInteractionCost =
        numericModifier(
            parsed,
            "objectinteraction"
        );

    const hasCombatCost =
        actionCost > 0 ||
        bonusActionCost > 0 ||
        reactionCost > 0 ||
        movementCost > 0 ||
        objectInteractionCost > 0;

    let combatEntry:
        {
            id: string;
            pcPath?: string;
        } | undefined;

    let turnResources:
        ReturnType<
            TagCombatAdapter[
                "getTurnResources"
            ]
        > = null;

    /*
     * Turn economy only exists while combat is active.
     *
     * Outside combat, the game is intentionally open-ended:
     * every PCS is treated as having the turn, so action,
     * bonus-action, reaction, movement, and object-interaction
     * costs neither block nor consume combat resources.
     *
     * Resource costs such as SP, KI, HP, Rage, etc. are still
     * validated and spent below.
     */
    if (
        hasCombatCost &&
        combat.active
    ) {
        if (!pcPath) {
            throw new Error(
                "This action has turn costs and requires a PCS."
            );
        }

        combatEntry =
            combat.entries.find(
                entry =>
                    entry.pcPath === pcPath
            );

        if (!combatEntry) {
            throw new Error(
                "This character is not currently in initiative."
            );
        }

        turnResources =
            combat.getTurnResources(
                combatEntry.id
            );

        if (!turnResources) {
            throw new Error(
                "No turn resources are available for this character."
            );
        }

        const activeTurn =
            combat.activeEntryId ===
                combatEntry.id;

        if (
            (
                actionCost > 0 ||
                bonusActionCost > 0 ||
                movementCost > 0 ||
                objectInteractionCost > 0
            ) &&
            !activeTurn
        ) {
            throw new Error(
                "This action can only be used on this character's active turn."
            );
        }

        if (
            turnResources.actions <
            actionCost
        ) {
            throw new Error(
                `Not enough Actions. Need ${actionCost}, have ${turnResources.actions}.`
            );
        }

        if (
            turnResources.bonusActions <
            bonusActionCost
        ) {
            throw new Error(
                `Not enough Bonus Actions. Need ${bonusActionCost}, have ${turnResources.bonusActions}.`
            );
        }

        if (
            turnResources.reactions <
            reactionCost
        ) {
            throw new Error(
                `Not enough Reactions. Need ${reactionCost}, have ${turnResources.reactions}.`
            );
        }

        if (
            turnResources.movementRemaining <
            movementCost
        ) {
            throw new Error(
                `Not enough movement. Need ${movementCost} ft, have ${turnResources.movementRemaining} ft.`
            );
        }

        if (objectInteractionCost > 0) {
            const freeInteractions =
                turnResources.objectInteractions;

            const extraObjectActions =
                Math.max(
                    0,
                    objectInteractionCost -
                    freeInteractions
                );

            if (
                turnResources.actions -
                    actionCost <
                extraObjectActions
            ) {
                throw new Error(
                    "Not enough Actions for the requested object interactions."
                );
            }
        }
    }

    const resourceCosts =
        parsed.modifiers.some(
            modifier =>
                modifier.key === "cost"
        )
            ? (
                pcData
                    ? await parseResourceCosts(
                        parsed,
                        pcData,
                        pcPath
                    )
                    : (() => {
                        throw new Error(
                            "Resource costs require a PCS context."
                        );
                    })()
            )
            : [];

    const aggregatedCosts =
        new Map<
            string,
            {
                requested: string;
                amount: number;
            }
        >();


    for (
        const cost
        of resourceCosts
    ) {

        const previous =
            aggregatedCosts.get(
                cost.id
            );


        aggregatedCosts.set(
            cost.id,
            {
                requested:
                    previous
                        ?.requested ??
                    cost.requested,

                amount:
                    (
                        previous
                            ?.amount ??
                        0
                    ) +
                    cost.amount,
            }
        );

    }


    for (
        const [
            id,
            cost,
        ]
        of aggregatedCosts
    ) {

        const current =
            currentResourceValue(
                id,
                pcData
            );


        if (
            current <
            cost.amount
        ) {

            throw new Error(
                `Not enough ${cost.requested}. Need ${cost.amount}, have ${current}.`
            );

        }

    }


    const stateChanges:
        TagStateChange[] = [];


    let nextData =
        pcData
            ? structuredClone(
                pcData
            )
            : pcData;


    let shouldCommitPCS =
        false;


    if (
        aggregatedCosts.size >
        0
    ) {

        nextData.resources = {
            ...(
                nextData.resources ??
                {}
            ),
        };


        for (
            const [
                id,
                cost,
            ]
            of aggregatedCosts
        ) {

            nextData.resources[
                id
            ] =
                currentResourceValue(
                    id,
                    nextData
                ) -
                cost.amount;

        }


        shouldCommitPCS =
            true;

    }


    const duration =
        parsed.modifiers.find(
            modifier =>
                modifier.key ===
                    "duration"
        )?.value;


    const runtimeSource =
        sourcePath ??
        "__pcs__";


    const runtimeSourceName =
        sourceName ??
        parsed.subject ??
        "Character";


    for (
        const state
        of activateStates
    ) {

        nextData =
            setRuntimeTagState(
                nextData,
                {
                    name:
                        state,

                    source:
                        runtimeSource,

                    sourceName:
                        runtimeSourceName,

                    duration,
                }
            );


        stateChanges.push({
            name:
                state,

            active:
                true,
        });


        shouldCommitPCS =
            true;

    }


    for (
        const state
        of clearStates
    ) {

        nextData =
            clearRuntimeTagState(
                nextData,
                state
            );


        stateChanges.push({
            name:
                state,

            active:
                false,
        });


        shouldCommitPCS =
            true;

    }


    // All PCS mutations commit before combat resources are spent.
    // If persistence fails, Action / Bonus Action / Reaction remain untouched.
    if (
        shouldCommitPCS
    ) {

        await commitPCSData(
            nextData
        );

    }

    if (
        combat.active &&
        combatEntry &&
        turnResources
    ) {
        for (
            let count = 0;
            count < actionCost;
            count += 1
        ) {
            combat.spendAction(
                combatEntry.id
            );
        }

        for (
            let count = 0;
            count < bonusActionCost;
            count += 1
        ) {
            combat.spendBonusAction(
                combatEntry.id
            );
        }

        for (
            let count = 0;
            count < reactionCost;
            count += 1
        ) {
            combat.spendReaction(
                combatEntry.id
            );
        }

        if (movementCost > 0) {
            combat.spendMovement(
                combatEntry.id,
                movementCost
            );
        }

        for (
            let count = 0;
            count < objectInteractionCost;
            count += 1
        ) {
            combat.spendObjectInteraction(
                combatEntry.id
            );
        }
    }


    const rolls: TagResolvedRoll[] = [];

    for (const modifier of parsed.modifiers) {
        if (
            modifier.key !== "atk" &&
            modifier.key !== "dmg"
        ) {
            continue;
        }

        const kind =
            modifier.key === "atk"
                ? "attack"
                : "damage";

        const selection =
            parseSelectionExpression(
                modifier.value
            );

        const selectedExpression =
            selection
                ? selections[
                    modifier.index
                ]?.[0]
                : modifier.value;

        if (
            selection &&
            !selectedExpression
        ) {
            throw new Error(
                `${modifier.rawKey} requires a selection.`
            );
        }

        const plan =
            planTagRoll(
                selectedExpression ?? "",
                kind
            );

        if (plan.constantOnly) {
            const resolved =
                await resolveModifierExpression({
                    expression:
                        plan.modifierExpression ??
                        "0",
                    pcData,
                    pcPath,
                });

            const total =
                resolved?.value ?? 0;

            rolls.push({
                kind,
                label:
                    kind === "attack"
                        ? "Attack Roll"
                        : "Damage Roll",
                total,
                work:
                    `${
                        resolved?.display ??
                        plan.modifierExpression ??
                        total
                    } = ${total}`,
            });

            continue;
        }

        const result =
            await roll({
                dice: plan.dice,
                modifierExpression:
                    plan.modifierExpression,
                pcName,
                pcPath,
                pcData,
                mode: "normal",
                label:
                    kind === "attack"
                        ? "Attack Roll"
                        : "Damage Roll",
            });

        rolls.push({
            kind,
            label:
                kind === "attack"
                    ? "Attack Roll"
                    : "Damage Roll",
            total: result.total,
            work: formatRollWork(result),
        });
    }

    const dmgtypeModifier =
        parsed.modifiers.find(
            modifier =>
                modifier.key === "dmgtype"
        );

    let damageType =
        dmgtypeModifier?.value;

    if (
        dmgtypeModifier &&
        selections[
            dmgtypeModifier.index
        ]?.length
    ) {
        damageType =
            selections[
                dmgtypeModifier.index
            ][0];
    }

    return {
        rolls,
        damageType,
        pcName,
        stateChanges,
    };
}
