export type RollMode =
    | "normal"
    | "advantage"
    | "disadvantage";


export type RollPurpose =
    | "generic"
    | "initiative";


export type RollResolvedVariable = {
    token: string;

    label: string;

    value: number;
};


export type RollOptions = {
    dice?: string;

    amount?: number;

    /*
     * Flat numeric modifier.
     *
     * This is added to the resolved modifierExpression.
     */
    modifier?: number;

    /*
     * Arithmetic modifier expression.
     *
     * Examples:
     *   "3-STR"
     *   "PB+DEX"
     *   "2+(STR*2)"
     *   "Athletics+PB"
     */
    modifierExpression?: string;

    mode?: RollMode;

    purpose?: RollPurpose;

    /*
     * Combat metadata used when an initiative roll is sent
     * to the Combat system.
     */
    movementSpeed?: number;

    pcId?: string;

    pcName?: string;

    /*
     * Path to the PCS used as the variable context.
     */
    pcPath?: string;

    /*
     * Optional live PCS snapshot.
     *
     * This lets a roll launched directly from a PCS use the
     * current in-memory character state instead of waiting for
     * autosave. It is never written into RollResult/history.
     */
    pcData?: unknown;

    skill?: string;

    label?: string;

    /*
     * Internal resolved metadata.
     *
     * RollContext fills these before performRoll().
     */
    baseModifier?: number;

    expressionModifier?: number;

    resolvedModifierExpression?: string;

    resolvedVariables?: RollResolvedVariable[];
};


export type PerformRollOptions = {
    dice: string;

    amount: number;

    modifier: number;

    baseModifier: number;

    expressionModifier: number;

    modifierExpression?: string;

    resolvedModifierExpression?: string;

    resolvedVariables?: RollResolvedVariable[];

    mode: RollMode;

    purpose?: RollPurpose;

    movementSpeed?: number;

    pcId?: string;

    pcName?: string;

    pcPath?: string;

    skill?: string;

    label?: string;
};


export type RollGroup = {
    rolls: number[];

    selected: number;
};


export type RollResult = {
    id: string;

    dice: string;

    rolls: number[];

    /*
     * Each group represents one requested die.
     *
     * Normal:
     *   1d20 -> [{ rolls: [14], selected: 14 }]
     *
     * Advantage:
     *   1d20 -> [{ rolls: [14, 7], selected: 14 }]
     *
     * 2d20 with advantage:
     *   [
     *     { rolls: [14, 7], selected: 14 },
     *     { rolls: [3, 18], selected: 18 },
     *   ]
     *
     * Optional so older persisted history records still load.
     */
    groups?: RollGroup[];

    roll: number;

    /*
     * Final modifier used by the roll:
     *
     * baseModifier + expressionModifier
     */
    modifier: number;

    /*
     * Flat modifier entered/prefilled before the expression.
     */
    baseModifier?: number;

    /*
     * Numeric result of modifierExpression.
     */
    expressionModifier?: number;

    modifierExpression?: string;

    /*
     * Human-readable resolved form.
     *
     * Example:
     *   "3 - 3(Strength Modifier)"
     */
    resolvedModifierExpression?: string;

    resolvedVariables?: RollResolvedVariable[];

    total: number;

    mode: RollMode;

    purpose?: RollPurpose;

    movementSpeed?: number;

    timestamp: number;

    pcId?: string;

    pcName?: string;

    pcPath?: string;

    skill?: string;

    label?: string;
};


export type RollRecord = RollResult;
