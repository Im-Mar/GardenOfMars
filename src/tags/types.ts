export type TagCategory =
    | "property"
    | "effect"
    | "action"
    | "rule"
    | "reference"
    | "unknown";

export type TagModifier = {
    key: string;
    rawKey: string;
    value?: string;
    raw: string;
    category: TagCategory;
    known: boolean;
    index: number;
};

export type ParsedTag = {
    raw: string;
    subject?: string;
    modifiers: TagModifier[];
    references: string[];
    warnings: string[];
};

export type VaultLikeItem = {
    type: string;
    name: string;
    path: string;
};

export type VaultResolution = {
    status: "resolved" | "ambiguous" | "missing";
    item?: VaultLikeItem;
    matches: VaultLikeItem[];
};

export type SelectionExpression = {
    count: number;

    mode:
        | "options"
        | "text"
        | "vault";

    options: string[];

    prompt?: string;

    /**
     * Vault-relative folder used by selvault(...).
     *
     * Folder selectors are recursive and Markdown-only.
     */
    folder?: string;

    /**
     * Recursive is the legacy selvault(...) behavior. Children returns
     * only logical direct children, including subfolder folder-notes.
     */
    scope?:
        | "recursive"
        | "children";

    /**
     * File extensions accepted by this vault selector. Legacy
     * selvault(...) remains Markdown-only.
     */
    extensions?: string[];

    /**
     * Optional display labels keyed by the stored option value.
     *
     * Vault choices can store a stable reference token while
     * presenting only the friendly page name to the user.
     */
    optionLabels?: Record<
        string,
        string
    >;
};

export type TagRollKind = "attack" | "damage";

export type TagRollPlan = {
    kind: TagRollKind;
    rawExpression: string;
    dice?: string;
    modifierExpression?: string;
    implicitD20: boolean;
    constantOnly: boolean;
};

export type TagResolvedRoll = {
    kind: TagRollKind;
    label: string;
    total: number;
    work: string;
};

export type TagStateChange = {
    name: string;
    active: boolean;
};


export type TagActionResolution = {
    rolls: TagResolvedRoll[];

    damageType?: string;

    pcName?: string;

    stateChanges?: TagStateChange[];
};
