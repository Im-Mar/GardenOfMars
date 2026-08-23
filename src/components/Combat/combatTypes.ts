import type {
    RollResult,
} from "../Roller/types";


// ============================================================
// Initiative
// ============================================================

export type InitiativeEntry = {
    id: string;

    name: string;

    initiative: number;

    initiativeModifier: number;

    movementSpeed: number;

    pcPath?: string;

    createdAt: number;

    lastRoll?: RollResult;
};


export type InitiativeEntryInput = {
    name: string;

    initiative: number;

    initiativeModifier?: number;

    movementSpeed?: number;

    pcPath?: string;

    lastRoll?: RollResult;
};


// ============================================================
// Turn Resources
// ============================================================

export type TurnResources = {
    movementMax: number;

    movementRemaining: number;

    actions: number;

    bonusActions: number;

    reactions: number;

    objectInteractions: number;
};


export type PCSCombatResources = {
    hp: number;

    sp: number;

    movementSpeed: number;
};


// ============================================================
// Combat State
// ============================================================

export type CombatState = {
    active: boolean;

    round: number;

    activeEntryId?: string;

    initiative: InitiativeEntry[];

    resources:
        Record<
            string,
            TurnResources
        >;

    pcsResources:
        Record<
            string,
            PCSCombatResources
        >;
};
