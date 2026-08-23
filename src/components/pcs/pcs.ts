// ============================================================
// Ability Keys
// ============================================================

export type AbilityKey =
    | "str"
    | "dex"
    | "con"
    | "int"
    | "wis"
    | "cha";


// ============================================================
// Skills
// ============================================================

export type SkillProficiency =
    | "none"
    | "half"
    | "proficient"
    | "expertise";

export type PCSSkill = {
    proficiency: SkillProficiency;
};


// ============================================================
// Stats
// ============================================================

export type PCSStats =
    Partial<
        Record<
            AbilityKey,
            number
        >
    >;


// ============================================================
// Classes
// ============================================================

export type PCSClass = {
    name: string;
    level: number;
};


// ============================================================
// Overview
// ============================================================

export type PCSOverview = {
    name?: string;
    ancestry?: string;
    profession?: string;
    age?: string | number;
};


// ============================================================
// Resources
// ============================================================

export type PCSResources =
    Record<
        string,
        number
    >;


// ============================================================
// Complete PCS Data
// ============================================================

export type PCSData = {
    overview?: PCSOverview;

    classes?: PCSClass[];

    stats?: PCSStats;

    skills?: Record<
        string,
        PCSSkill
    >;

    resources?: PCSResources;

    [key: string]: unknown;
};