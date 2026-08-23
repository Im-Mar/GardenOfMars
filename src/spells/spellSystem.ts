import {
    getActiveTagChoices,
} from "../tags/tagState";

import {
    getEffectiveAbilityScore,
} from "../tags/tagEffects";

import type {
    SelectionExpression,
    VaultLikeItem,
} from "../tags/types";

import {
    getVaultFastIndex,
} from "../tags/vaultFastIndex";


export type SpellCastingModel =
    | "prepared"
    | "known"
    | "spellbook"
    | "warlock"
    | "none";


export type CharacterClassInfo = {
    name: string;
    level: number;
};


export type SpellCatalogEntry = {
    id: string;
    name: string;
    level: number | null;
    levelFolder: string;
    canonicalPath: string;
    classes: string[];
    classPaths: Record<string, string>;
};


export type CharacterSpellState = {
    preparedByClass?: Record<string, string[]>;
    spellbookByClass?: Record<string, string[]>;
    highLevelCasts?: Record<string, number>;
    castingAbilityByClass?: Record<
        string,
        "int" | "wis" | "cha"
    >;
};


export type SelectedSpellSources = Map<
    string,
    Set<string>
>;


const SPELL_POINT_COSTS:
    Record<number, number> = {
    1: 2,
    2: 3,
    3: 5,
    4: 6,
    5: 7,
    6: 9,
    7: 10,
    8: 11,
    9: 13,
};


const PREPARED_CLASSES =
    new Set([
        "artificer",
        "bender",
        "cleric",
        "druid",
        "paladin",
    ]);


const KNOWN_CLASSES =
    new Set([
        "bard",
        "fighter",
        "ranger",
        "rogue",
        "sorcerer",
        "tamer",
    ]);


const SPELL_CATALOG_CACHE =
    new WeakMap<
        VaultLikeItem[],
        SpellCatalogEntry[]
    >();


type SpellCatalogIndex = {
    byId:
        Map<
            string,
            SpellCatalogEntry
        >;

    byName:
        Map<
            string,
            SpellCatalogEntry[]
        >;

    byClass:
        Map<
            string,
            SpellCatalogEntry[]
        >;

    classes:
        string[];
};


const SPELL_INDEX_CACHE =
    new WeakMap<
        SpellCatalogEntry[],
        SpellCatalogIndex
    >();


type SpellChoiceAnalysis = {
    sourcesBySpell:
        SelectedSpellSources;

    choiceCounts:
        Map<
            string,
            number
        >;

    spellIdsByTag:
        Map<
            string,
            Set<string>
        >;
};


const SPELL_CHOICE_ANALYSIS_CACHE =
    new WeakMap<
        object,
        {
            catalog:
                SpellCatalogEntry[];

            analysis:
                SpellChoiceAnalysis;
        }
    >();


const CHARACTER_CLASSES_CACHE =
    new WeakMap<
        object,
        CharacterClassInfo[]
    >();


const SPELL_STATE_CACHE =
    new WeakMap<
        object,
        CharacterSpellState
    >();


const ACTIVE_CHOICES_CACHE =
    new WeakMap<
        object,
        ReturnType<
            typeof getActiveTagChoices
        >
    >();


const FIXED_CASTING_ABILITIES:
    Record<
        string,
        "int" | "wis" | "cha"
    > = {
    artificer: "int",
    bard: "cha",
    cleric: "wis",
    druid: "wis",
    fighter: "int",
    paladin: "cha",
    ranger: "wis",
    rogue: "int",
    sorcerer: "cha",
    warlock: "cha",
    wizard: "int",
};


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


function normalizePath(
    value: string
): string {
    return value
        .replace(/\\/g, "/")
        .replace(/\.md$/i, "")
        .replace(/^\/+|\/+$/g, "");
}


function isMigrationLogPath(
    value: string
): boolean {
    const normalized =
        value
            .replace(/\\/g, "/")
            .toLowerCase();

    return /(?:^|\/)z migration logs(?:\/|$)/.test(
        normalized
    );
}


function canonicalPlayerSpellPath(
    levelFolder: string,
    spellName: string
): string {
    return normalizePath(
        `Player Options/Spells/${levelFolder}/${spellName}`
    );
}


function canonicalClassSpellPath(
    className: string,
    levelFolder: string,
    spellName: string
): string {
    return normalizePath(
        `Player Options/Classes/${className}/Spells/${levelFolder}/${spellName}`
    );
}


function basenameWithoutExtension(
    value: string
): string {
    const normalized =
        value.replace(/\\/g, "/");

    return (
        normalized.split("/").pop() ??
        normalized
    ).replace(/\.md$/i, "");
}


function asRecord(
    value: unknown
): Record<string, unknown> | null {
    if (
        !value ||
        typeof value !== "object" ||
        Array.isArray(value)
    ) {
        return null;
    }

    return value as Record<string, unknown>;
}


function asFiniteNumber(
    value: unknown
): number | null {
    const number = Number(value);

    return Number.isFinite(number)
        ? number
        : null;
}


function objectKey(
    value: unknown
): object | null {
    return (
        value !== null &&
        typeof value ===
            "object"
    )
        ? value as object
        : null;
}


function getCachedActiveTagChoices(
    pcsData: unknown
): ReturnType<
    typeof getActiveTagChoices
> {
    const key =
        objectKey(
            pcsData
        );

    if (!key) {
        return getActiveTagChoices(
            pcsData
        );
    }

    const cached =
        ACTIVE_CHOICES_CACHE.get(
            key
        );

    if (cached) {
        return cached;
    }

    const choices =
        getActiveTagChoices(
            pcsData
        );

    ACTIVE_CHOICES_CACHE.set(
        key,
        choices
    );

    return choices;
}


function pathLookupKey(
    value: string
): string {
    return normalizePath(
        value
    ).toLowerCase();
}


function addIndexValue(
    map:
        Map<
            string,
            SpellCatalogEntry[]
        >,
    key: string,
    spell: SpellCatalogEntry
) {
    const existing =
        map.get(
            key
        );

    if (existing) {
        existing.push(
            spell
        );
        return;
    }

    map.set(
        key,
        [
            spell,
        ]
    );
}


function getSpellCatalogIndex(
    catalog: SpellCatalogEntry[]
): SpellCatalogIndex {
    const cached =
        SPELL_INDEX_CACHE.get(
            catalog
        );

    if (cached) {
        return cached;
    }

    const byId =
        new Map<
            string,
            SpellCatalogEntry
        >();

    const byName =
        new Map<
            string,
            SpellCatalogEntry[]
        >();

    const byClass =
        new Map<
            string,
            SpellCatalogEntry[]
        >();

    const classNames =
        new Map<
            string,
            string
        >();

    for (
        const spell
        of catalog
    ) {
        byId.set(
            pathLookupKey(
                spell.id
            ),
            spell
        );

        byId.set(
            pathLookupKey(
                spell.canonicalPath
            ),
            spell
        );

        addIndexValue(
            byName,
            normalize(
                spell.name
            ),
            spell
        );

        for (
            const className
            of spell.classes
        ) {
            const key =
                normalize(
                    className
                );

            addIndexValue(
                byClass,
                key,
                spell
            );

            if (
                !classNames.has(
                    key
                )
            ) {
                classNames.set(
                    key,
                    className
                );
            }
        }

        for (
            const classPath
            of Object.values(
                spell.classPaths
            )
        ) {
            byId.set(
                pathLookupKey(
                    classPath
                ),
                spell
            );
        }
    }

    const index:
        SpellCatalogIndex = {
        byId,
        byName,
        byClass,
        classes: [
            ...classNames.values(),
        ],
    };

    SPELL_INDEX_CACHE.set(
        catalog,
        index
    );

    return index;
}


export function getSpellById(
    catalog: SpellCatalogEntry[],
    id: string
): SpellCatalogEntry | null {
    return (
        getSpellCatalogIndex(
            catalog
        ).byId.get(
            pathLookupKey(
                id
            )
        ) ??
        null
    );
}


export function getSpellsForClass(
    catalog: SpellCatalogEntry[],
    className: string
): SpellCatalogEntry[] {
    return (
        getSpellCatalogIndex(
            catalog
        ).byClass.get(
            normalize(
                className
            )
        ) ??
        []
    );
}


function ordinalFolderLevel(
    folder: string
): number | null {
    if (normalize(folder) === "cantrips") {
        return 0;
    }

    const match =
        folder.match(
            /^([1-9])(?:st|nd|rd|th)\s+Level$/i
        );

    return match
        ? Number(match[1])
        : null;
}


export function getSpellPointCost(
    level: number
): number {
    if (level <= 0) {
        return 0;
    }

    return (
        SPELL_POINT_COSTS[level] ??
        Number.POSITIVE_INFINITY
    );
}


export function getCharacterClasses(
    pcsData: unknown
): CharacterClassInfo[] {
    const cacheKey =
        objectKey(
            pcsData
        );

    if (cacheKey) {
        const cached =
            CHARACTER_CLASSES_CACHE.get(
                cacheKey
            );

        if (cached) {
            return cached;
        }
    }

    const pcs = asRecord(pcsData);

    if (!Array.isArray(pcs?.classes)) {
        return [];
    }

    const classes =
        pcs.classes
            .map(value => {
                const record = asRecord(value);

                const name =
                    typeof record?.name === "string"
                        ? record.name.trim()
                        : "";

                const level = Math.max(
                    0,
                    Math.floor(
                        asFiniteNumber(record?.level) ?? 0
                    )
                );

                return name
                    ? { name, level }
                    : null;
            })
            .filter(
                (
                    value
                ): value is CharacterClassInfo =>
                    value !== null
            );

    if (cacheKey) {
        CHARACTER_CLASSES_CACHE.set(
            cacheKey,
            classes
        );
    }

    return classes;
}


export function getClassLevel(
    pcsData: unknown,
    className: string
): number {
    const wanted = normalize(className);

    return (
        getCharacterClasses(pcsData).find(
            cls => normalize(cls.name) === wanted
        )?.level ?? 0
    );
}


function hasSelectedSpellcastingSubclass(
    pcsData: unknown,
    className: string
): boolean {

    const normalizedClass =
        normalize(
            className
        );


    const wanted =
        normalizedClass ===
            "fighter"
            ? "eldritchknight"
            : normalizedClass ===
                "rogue"
                ? "arcanetrickster"
                : "";


    if (!wanted) {
        return false;
    }


    for (
        const choice
        of getCachedActiveTagChoices(
            pcsData
        )
    ) {

        if (
            choice.modifier !==
                "choice"
        ) {
            continue;
        }


        for (
            const value
            of choice.values
        ) {

            if (
                normalize(
                    basenameWithoutExtension(
                        value
                    )
                ) ===
                wanted
            ) {

                return true;

            }

        }

    }


    return false;
}


export function getClassCastingModel(
    className: string,
    pcsData?: unknown
): SpellCastingModel {
    const normalized = normalize(className);

    if (normalized === "warlock") {
        return "warlock";
    }

    if (normalized === "wizard") {
        return "spellbook";
    }

    if (
        normalized === "fighter" ||
        normalized === "rogue"
    ) {

        return pcsData &&
            hasSelectedSpellcastingSubclass(
                pcsData,
                className
            )
            ? "known"
            : "none";

    }

    if (PREPARED_CLASSES.has(normalized)) {
        return "prepared";
    }

    if (KNOWN_CLASSES.has(normalized)) {
        return "known";
    }

    return "none";
}


export function getClassSpellMaxLevel(
    className: string,
    level: number
): number {
    const normalized = normalize(className);
    const safeLevel = Math.max(
        0,
        Math.floor(level)
    );

    if (safeLevel <= 0) {
        return 0;
    }

    if (normalized === "warlock") {
        if (safeLevel >= 9) return 5;
        if (safeLevel >= 7) return 4;
        if (safeLevel >= 5) return 3;
        if (safeLevel >= 3) return 2;
        return 1;
    }

    if (
        ["paladin", "ranger", "tamer"].includes(
            normalized
        )
    ) {
        if (safeLevel < 2) return 0;
        if (safeLevel >= 17) return 5;
        if (safeLevel >= 13) return 4;
        if (safeLevel >= 9) return 3;
        if (safeLevel >= 5) return 2;
        return 1;
    }

    if (
        ["artificer", "bender"].includes(
            normalized
        )
    ) {
        if (safeLevel >= 17) return 5;
        if (safeLevel >= 13) return 4;
        if (safeLevel >= 9) return 3;
        if (safeLevel >= 5) return 2;
        return 1;
    }

    if (
        ["fighter", "rogue"].includes(normalized)
    ) {
        /*
         * Garden of Mars treats Eldritch Knight / Arcane Trickster
         * spellcasting on the half-caster progression. The subclass
         * still does not turn on until 3rd class level.
         */
        if (safeLevel < 3) return 0;
        if (safeLevel >= 17) return 5;
        if (safeLevel >= 13) return 4;
        if (safeLevel >= 9) return 3;
        if (safeLevel >= 5) return 2;
        return 1;
    }

    if (
        [
            "bard",
            "cleric",
            "druid",
            "sorcerer",
            "wizard",
        ].includes(normalized)
    ) {
        return Math.min(
            9,
            Math.ceil(safeLevel / 2)
        );
    }

    return 0;
}


export function getWarlockPactLevel(
    pcsData: unknown
): number {
    return getClassSpellMaxLevel(
        "Warlock",
        getClassLevel(pcsData, "Warlock")
    );
}


export function getHighestAffordableWarlockLevel(
    pcsData: unknown,
    currentWarlockPoints: number,
    baseSpellLevel: number
): number | null {
    const pactLevel =
        getWarlockPactLevel(pcsData);

    for (
        let level = pactLevel;
        level >= Math.max(1, baseSpellLevel);
        level -= 1
    ) {
        if (
            getSpellPointCost(level) <=
            currentWarlockPoints
        ) {
            return level;
        }
    }

    return null;
}


export function getSpellState(
    pcsData: unknown
): CharacterSpellState {
    const cacheKey =
        objectKey(
            pcsData
        );

    if (cacheKey) {
        const cached =
            SPELL_STATE_CACHE.get(
                cacheKey
            );

        if (cached) {
            return cached;
        }
    }

    const pcs = asRecord(pcsData);
    const raw = asRecord(pcs?.spellState);

    if (!raw) {
        return {};
    }

    const prepared =
        asRecord(raw.preparedByClass);
    const spellbook =
        asRecord(raw.spellbookByClass);
    const highLevel =
        asRecord(raw.highLevelCasts);
    const abilities =
        asRecord(raw.castingAbilityByClass);

    const preparedByClass:
        Record<string, string[]> = {};
    const spellbookByClass:
        Record<string, string[]> = {};
    const highLevelCasts:
        Record<string, number> = {};
    const castingAbilityByClass:
        Record<string, "int" | "wis" | "cha"> = {};

    for (
        const [key, value]
        of Object.entries(prepared ?? {})
    ) {
        if (Array.isArray(value)) {
            preparedByClass[key] = value.filter(
                item => typeof item === "string"
            ) as string[];
        }
    }

    for (
        const [key, value]
        of Object.entries(spellbook ?? {})
    ) {
        if (Array.isArray(value)) {
            spellbookByClass[key] = value.filter(
                item => typeof item === "string"
            ) as string[];
        }
    }

    for (
        const [key, value]
        of Object.entries(highLevel ?? {})
    ) {
        const number = asFiniteNumber(value);

        if (number !== null) {
            highLevelCasts[key] = Math.max(
                0,
                Math.floor(number)
            );
        }
    }

    for (
        const [key, value]
        of Object.entries(abilities ?? {})
    ) {
        if (
            value === "int" ||
            value === "wis" ||
            value === "cha"
        ) {
            castingAbilityByClass[key] = value;
        }
    }

    const state:
        CharacterSpellState = {
        preparedByClass,
        spellbookByClass,
        highLevelCasts,
        castingAbilityByClass,
    };

    if (cacheKey) {
        SPELL_STATE_CACHE.set(
            cacheKey,
            state
        );
    }

    return state;
}


export function setSpellState(
    pcsData: unknown,
    spellState: CharacterSpellState
): unknown {
    const pcs =
        asRecord(structuredClone(pcsData)) ?? {};

    pcs.spellState = spellState;

    return pcs;
}


function normalizedClassKey(
    className: string
): string {
    return className
        .trim()
        .replace(/\s+/g, " ");
}


export function getPreparedSpellIds(
    pcsData: unknown,
    className: string
): string[] {
    const state = getSpellState(pcsData);
    const wanted = normalize(className);

    const match = Object.entries(
        state.preparedByClass ?? {}
    ).find(
        ([key]) => normalize(key) === wanted
    );

    return match?.[1] ?? [];
}


export function setPreparedSpellIds(
    pcsData: unknown,
    className: string,
    ids: string[]
): unknown {
    const state = getSpellState(pcsData);
    const key = normalizedClassKey(className);

    return setSpellState(
        pcsData,
        {
            ...state,
            preparedByClass: {
                ...(state.preparedByClass ?? {}),
                [key]: [
                    ...new Set(ids.map(normalizePath)),
                ],
            },
        }
    );
}


export function getSpellbookSpellIds(
    pcsData: unknown,
    className: string
): string[] {
    const state = getSpellState(pcsData);
    const wanted = normalize(className);

    const match = Object.entries(
        state.spellbookByClass ?? {}
    ).find(
        ([key]) => normalize(key) === wanted
    );

    return match?.[1] ?? [];
}


export function setSpellbookSpellIds(
    pcsData: unknown,
    className: string,
    ids: string[]
): unknown {
    const state = getSpellState(pcsData);
    const key = normalizedClassKey(className);

    return setSpellState(
        pcsData,
        {
            ...state,
            spellbookByClass: {
                ...(state.spellbookByClass ?? {}),
                [key]: [
                    ...new Set(ids.map(normalizePath)),
                ],
            },
        }
    );
}


export function getHighLevelCastCount(
    pcsData: unknown,
    spellLevel: number
): number {
    return (
        getSpellState(pcsData)
            .highLevelCasts?.[String(spellLevel)] ??
        0
    );
}


export function incrementHighLevelCast(
    pcsData: unknown,
    spellLevel: number
): unknown {
    const state = getSpellState(pcsData);
    const key = String(spellLevel);

    return setSpellState(
        pcsData,
        {
            ...state,
            highLevelCasts: {
                ...(state.highLevelCasts ?? {}),
                [key]: (
                    state.highLevelCasts?.[key] ?? 0
                ) + 1,
            },
        }
    );
}


export function resetHighLevelCasts(
    pcsData: unknown
): unknown {
    const state = getSpellState(pcsData);

    return setSpellState(
        pcsData,
        {
            ...state,
            highLevelCasts: {},
        }
    );
}


export function getCastingAbility(
    pcsData: unknown,
    className: string
): "int" | "wis" | "cha" {
    const normalized = normalize(className);
    const fixed =
        FIXED_CASTING_ABILITIES[normalized];

    if (fixed) {
        return fixed;
    }

    const state = getSpellState(pcsData);
    const stored = Object.entries(
        state.castingAbilityByClass ?? {}
    ).find(
        ([key]) => normalize(key) === normalized
    )?.[1];

    if (stored) {
        return stored;
    }

    const pcs = asRecord(pcsData);
    const stats = asRecord(pcs?.stats);

    const candidates:
        Array<{
            key: "int" | "wis" | "cha";
            value: number;
        }> = [
        {
            key: "int",
            value: getEffectiveAbilityScore(
                pcsData,
                "int",
                asFiniteNumber(stats?.int) ?? 10
            ),
        },
        {
            key: "wis",
            value: getEffectiveAbilityScore(
                pcsData,
                "wis",
                asFiniteNumber(stats?.wis) ?? 10
            ),
        },
        {
            key: "cha",
            value: getEffectiveAbilityScore(
                pcsData,
                "cha",
                asFiniteNumber(stats?.cha) ?? 10
            ),
        },
    ];

    candidates.sort(
        (a, b) => b.value - a.value
    );

    return candidates[0]?.key ?? "int";
}


export function setCastingAbility(
    pcsData: unknown,
    className: string,
    ability: "int" | "wis" | "cha"
): unknown {
    const state = getSpellState(pcsData);
    const key = normalizedClassKey(className);

    return setSpellState(
        pcsData,
        {
            ...state,
            castingAbilityByClass: {
                ...(state.castingAbilityByClass ?? {}),
                [key]: ability,
            },
        }
    );
}


function abilityModifier(
    score: number
): number {
    return Math.floor((score - 10) / 2);
}


export function getPreparedSpellLimit(
    pcsData: unknown,
    className: string
): number | null {
    const normalized = normalize(className);
    const level = getClassLevel(
        pcsData,
        className
    );

    if (level <= 0) {
        return null;
    }

    const pcs = asRecord(pcsData);
    const stats = asRecord(pcs?.stats);
    const ability = getCastingAbility(
        pcsData,
        className
    );

    const baseScore =
        asFiniteNumber(stats?.[ability]) ?? 10;

    const score = getEffectiveAbilityScore(
        pcsData,
        ability,
        baseScore
    );

    const modifier = abilityModifier(score);

    if (
        normalized === "cleric" ||
        normalized === "druid"
    ) {
        return Math.max(1, level + modifier);
    }

    if (
        ["artificer", "bender", "paladin"]
            .includes(normalized)
    ) {
        return Math.max(
            1,
            Math.floor(level / 2) + modifier
        );
    }

    if (normalized === "wizard") {
        return Math.max(
            1,
            Math.floor(score / 2) + level
        );
    }

    return null;
}


export function buildSpellCatalog(
    vault: VaultLikeItem[]
): SpellCatalogEntry[] {
    const cached =
        SPELL_CATALOG_CACHE.get(
            vault
        );

    if (cached) {
        return cached;
    }

    const canonical =
        new Map<string, SpellCatalogEntry>();

    const classCopies:
        Array<{
            className: string;
            level: number | null;
            name: string;
            path: string;
        }> = [];

    const markdownFiles =
        getVaultFastIndex(
            vault
        ).markdownFiles;

    for (const item of markdownFiles) {
        if (
            item.type !== "file" ||
            !/\.md$/i.test(item.name)
        ) {
            continue;
        }

        const path = item.path.replace(/\\/g, "/");

        /*
         * Migration backups remain inside the vault and therefore appear
         * in the vault index. They are snapshots, never live spell data.
         */
        if (isMigrationLogPath(path)) {
            continue;
        }

        const playerMatch = path.match(
            /(?:^|\/)Player Options\/Spells\/(Cantrips|[1-9](?:st|nd|rd|th) Level|Needs Review)\/([^/]+)\.md$/i
        );

        if (playerMatch) {
            const folder = playerMatch[1];
            const name = playerMatch[2];

            if (normalize(name) === normalize(folder)) {
                continue;
            }

            const level = ordinalFolderLevel(folder);
            const canonicalPath =
                canonicalPlayerSpellPath(
                    folder,
                    name
                );

            canonical.set(
                `${normalize(name)}::${
                    level === null ? "?" : level
                }`,
                {
                    id: canonicalPath,
                    name,
                    level,
                    levelFolder: folder,
                    canonicalPath,
                    classes: [],
                    classPaths: {},
                }
            );

            continue;
        }

        const classMatch = path.match(
            /(?:^|\/)Player Options\/Classes\/([^/]+)\/Spells\/(Cantrips|[1-9](?:st|nd|rd|th) Level|Needs Review)\/([^/]+)\.md$/i
        );

        if (classMatch) {
            const className = classMatch[1];
            const folder = classMatch[2];
            const name = classMatch[3];

            if (normalize(name) === normalize(folder)) {
                continue;
            }

            classCopies.push({
                className,
                level: ordinalFolderLevel(folder),
                name,
                path:
                    canonicalClassSpellPath(
                        className,
                        folder,
                        name
                    ),
            });
        }
    }

    for (const copy of classCopies) {
        const key = `${normalize(copy.name)}::${
            copy.level === null ? "?" : copy.level
        }`;

        const entry = canonical.get(key);

        if (!entry) {
            continue;
        }

        if (
            !entry.classes.some(
                value =>
                    normalize(value) ===
                    normalize(copy.className)
            )
        ) {
            entry.classes.push(copy.className);
        }

        entry.classPaths[copy.className] = copy.path;
    }

    const result =
        [...canonical.values()].sort(
            (a, b) => {
                const levelA = a.level ?? 99;
                const levelB = b.level ?? 99;

                return (
                    levelA - levelB ||
                    a.name.localeCompare(b.name)
                );
            }
        );

    SPELL_CATALOG_CACHE.set(
        vault,
        result
    );

    return result;
}


function sourceClassName(
    source: string,
    sourceName: string,
    activeClasses: CharacterClassInfo[]
): string | null {
    const normalizedSource =
        source.replace(/\\/g, "/");

    const match = normalizedSource.match(
        /(?:^|\/)Player Options\/Classes\/([^/]+)/i
    );

    if (match) {
        return match[1];
    }

    return (
        activeClasses.find(
            cls =>
                normalize(cls.name) ===
                normalize(sourceName)
        )?.name ?? null
    );
}


function matchSpellValue(
    value: string,
    sourceClass: string | null,
    catalog: SpellCatalogEntry[]
): SpellCatalogEntry | null {
    const index =
        getSpellCatalogIndex(
            catalog
        );

    const direct =
        index.byId.get(
            pathLookupKey(
                value
            )
        );

    if (direct) {
        if (
            !sourceClass ||
            direct.classes.some(
                className =>
                    normalize(
                        className
                    ) ===
                    normalize(
                        sourceClass
                    )
            )
        ) {
            return direct;
        }
    }

    const name =
        basenameWithoutExtension(
            value
        );

    const inferredPath =
        value.replace(
            /\\/g,
            "/"
        );

    let inferredLevel:
        number | null =
        null;

    const folderMatch =
        inferredPath.match(
            /\/(Cantrips|[1-9](?:st|nd|rd|th) Level|Needs Review)\//i
        );

    if (folderMatch) {
        inferredLevel =
            ordinalFolderLevel(
                folderMatch[1]
            );
    }

    let candidates =
        index.byName.get(
            normalize(
                name
            )
        ) ??
        [];

    if (inferredLevel !== null) {
        candidates =
            candidates.filter(
                spell =>
                    spell.level ===
                    inferredLevel
            );
    }

    if (sourceClass) {
        const sourceCandidates =
            candidates.filter(
                spell =>
                    spell.classes.some(
                        className =>
                            normalize(
                                className
                            ) ===
                            normalize(
                                sourceClass
                            )
                    )
            );

        if (
            sourceCandidates.length >
            0
        ) {
            candidates =
                sourceCandidates;
        }
    }

    return candidates.length ===
        1
        ? candidates[0]
        : null;
}


function buildSpellChoiceAnalysis(
    pcsData: unknown,
    catalog: SpellCatalogEntry[]
): SpellChoiceAnalysis {
    const cacheKey =
        objectKey(
            pcsData
        );

    if (cacheKey) {
        const cached =
            SPELL_CHOICE_ANALYSIS_CACHE.get(
                cacheKey
            );

        if (
            cached &&
            cached.catalog ===
                catalog
        ) {
            return cached.analysis;
        }
    }

    const sourcesBySpell:
        SelectedSpellSources =
        new Map();

    const choiceCounts =
        new Map<
            string,
            number
        >();

    const spellIdsByTag =
        new Map<
            string,
            Set<string>
        >();

    const activeClasses =
        getCharacterClasses(
            pcsData
        );

    for (
        const choice
        of getCachedActiveTagChoices(
            pcsData
        )
    ) {
        if (
            choice.modifier !==
                "choice"
        ) {
            continue;
        }

        const className =
            sourceClassName(
                choice.source,
                choice.sourceName,
                activeClasses
            );

        const tagName =
            normalize(
                storedChoiceTagName(
                    choice
                )
            );

        const tagIds =
            spellIdsByTag.get(
                tagName
            ) ??
            new Set<string>();

        for (
            const value
            of choice.values
        ) {
            const spell =
                matchSpellValue(
                    value,
                    className,
                    catalog
                );

            if (!spell) {
                continue;
            }

            tagIds.add(
                spell.id
            );

            choiceCounts.set(
                spell.id,
                (
                    choiceCounts.get(
                        spell.id
                    ) ??
                    0
                ) + 1
            );

            const source =
                className ??
                "Other";

            const existing =
                sourcesBySpell.get(
                    spell.id
                ) ??
                new Set<string>();

            existing.add(
                source
            );

            sourcesBySpell.set(
                spell.id,
                existing
            );
        }

        if (
            tagName &&
            tagIds.size >
                0
        ) {
            spellIdsByTag.set(
                tagName,
                tagIds
            );
        }
    }

    for (
        const id
        of getSpellbookSpellIds(
            pcsData,
            "Wizard"
        )
    ) {
        const spell =
            getSpellById(
                catalog,
                id
            );

        if (!spell) {
            continue;
        }

        const existing =
            sourcesBySpell.get(
                spell.id
            ) ??
            new Set<string>();

        existing.add(
            "Wizard"
        );

        sourcesBySpell.set(
            spell.id,
            existing
        );
    }

    const analysis:
        SpellChoiceAnalysis = {
        sourcesBySpell,
        choiceCounts,
        spellIdsByTag,
    };

    if (cacheKey) {
        SPELL_CHOICE_ANALYSIS_CACHE.set(
            cacheKey,
            {
                catalog,
                analysis,
            }
        );
    }

    return analysis;
}


export function getSelectedSpellSources(
    pcsData: unknown,
    catalog: SpellCatalogEntry[]
): SelectedSpellSources {
    return buildSpellChoiceAnalysis(
        pcsData,
        catalog
    ).sourcesBySpell;
}


function inferClassFromSourcePath(
    sourcePath?: string
): string | null {
    if (!sourcePath) {
        return null;
    }

    const normalized =
        sourcePath.replace(/\\/g, "/");

    const match = normalized.match(
        /(?:^|\/)Player Options\/Classes\/([^/]+)/i
    );

    return match?.[1] ?? null;
}


function inferClassFromSpellPrompt(
    prompt: string,
    availableClasses: string[]
): string | null {
    const normalizedPrompt = normalize(prompt);

    return (
        availableClasses.find(
            className =>
                normalizedPrompt.includes(
                    normalize(className)
                )
        ) ?? null
    );
}


function storedChoiceTagName(
    choice: ReturnType<
        typeof getActiveTagChoices
    >[number]
): string {
    if (
        typeof choice.tagName ===
            "string" &&
        choice.tagName.trim()
    ) {
        return choice.tagName.trim();
    }

    const raw =
        choice.tag.trim();

    if (
        raw.startsWith("<") &&
        raw.endsWith(">")
    ) {
        return (
            raw
                .slice(1, -1)
                .split(",")[0]
                ?.trim() ??
            ""
        );
    }

    return "";
}


function getSpellChoiceIdsExcludingTag(
    pcsData: unknown,
    catalog: SpellCatalogEntry[],
    currentTagSubject?: string
): Set<string> {
    const analysis =
        buildSpellChoiceAnalysis(
            pcsData,
            catalog
        );

    const used =
        new Set(
            analysis.choiceCounts.keys()
        );

    const currentName =
        normalize(
            currentTagSubject ??
            ""
        );

    if (!currentName) {
        return used;
    }

    const currentIds =
        analysis.spellIdsByTag.get(
            currentName
        );

    if (!currentIds) {
        return used;
    }

    for (
        const id
        of currentIds
    ) {
        if (
            (
                analysis.choiceCounts.get(
                    id
                ) ??
                0
            ) <=
            1
        ) {
            used.delete(
                id
            );
        }
    }

    return used;
}


export type DuplicateSpellSelection = {
    spell: SpellCatalogEntry;
    count: number;
};


export function getDuplicateSpellSelections(
    pcsData: unknown,
    catalog: SpellCatalogEntry[]
): DuplicateSpellSelection[] {
    const analysis =
        buildSpellChoiceAnalysis(
            pcsData,
            catalog
        );

    return [
        ...analysis
            .choiceCounts
            .entries(),
    ]
        .filter(
            ([, count]) =>
                count >
                1
        )
        .map(
            ([id, count]) => {
                const spell =
                    getSpellById(
                        catalog,
                        id
                    );

                return spell
                    ? {
                        spell,
                        count,
                    }
                    : null;
            }
        )
        .filter(
            (
                value
            ): value is DuplicateSpellSelection =>
                value !==
                null
        )
        .sort(
            (a, b) =>
                a.spell.name.localeCompare(
                    b.spell.name
                )
        );
}


export function hydrateSpellTextSelection(
    selection: SelectionExpression,
    vault: VaultLikeItem[],
    sourcePath?: string,
    pcsData?: unknown,
    sourceTagSubject?: string
): SelectionExpression {
    if (
        selection.mode !== "text" ||
        !selection.prompt ||
        !/\b(?:spell|cantrip)s?\b/i.test(
            selection.prompt
        )
    ) {
        return selection;
    }

    const catalog = buildSpellCatalog(vault);
    const activeClasses =
        getCharacterClasses(pcsData).map(
            cls => cls.name
        );

    const catalogIndex =
        getSpellCatalogIndex(
            catalog
        );

    const catalogClasses =
        catalogIndex.classes;

    const className =
        inferClassFromSpellPrompt(
            selection.prompt,
            [...activeClasses, ...catalogClasses]
        ) ??
        inferClassFromSourcePath(sourcePath);

    if (!className) {
        return selection;
    }

    let classLevel = pcsData
        ? getClassLevel(pcsData, className)
        : 0;


    /*
     * Wizard's two free spellbook additions are learned at each
     * Wizard level and therefore cannot select a spell that was
     * unavailable at that historical level. Known-spell selectors
     * intentionally use the character's current level so "Change"
     * can also represent a legal spell replacement on level-up.
     */
    if (
        normalize(className) ===
            "wizard" &&
        sourceTagSubject
    ) {

        const wizardLevelMatch =
            sourceTagSubject.match(
                /Wizard\s+Spellbook\s+—\s+Level\s+(\d+)/i
            );


        if (
            wizardLevelMatch
        ) {

            classLevel =
                Number(
                    wizardLevelMatch[
                        1
                    ]
                );

        }

    }


    const maxSpellLevel =
        classLevel > 0
            ? getClassSpellMaxLevel(
                className,
                classLevel
            )
            : 9;

    const cantripOnly =
        /\bcantrip/i.test(selection.prompt);

    const options: string[] = [];
    const optionLabels:
        Record<string, string> = {};

    const alreadySelected =
        pcsData
            ? getSpellChoiceIdsExcludingTag(
                pcsData,
                catalog,
                sourceTagSubject
            )
            : new Set<string>();

    const classSpells =
        getSpellsForClass(
            catalog,
            className
        );

    for (
        const spell
        of classSpells
    ) {

        if (
            cantripOnly
                ? spell.level !== 0
                : (
                    spell.level === null ||
                    spell.level === 0 ||
                    spell.level > maxSpellLevel
                )
        ) {
            continue;
        }

        if (
            alreadySelected.has(
                spell.id
            )
        ) {
            continue;
        }

        const classPathEntry = Object.entries(
            spell.classPaths
        ).find(
            ([key]) =>
                normalize(key) ===
                normalize(className)
        );

        const storedValue =
            classPathEntry?.[1] ??
            spell.canonicalPath;

        options.push(storedValue);
        optionLabels[storedValue] = spell.name;
    }

    if (options.length < selection.count) {
        return selection;
    }

    return {
        ...selection,
        mode: "vault",
        folder:
            `Player Options/Classes/${className}/Spells`,
        options,
        optionLabels,
    };
}


export function normalizeSpellId(
    value: string
): string {
    return normalizePath(value);
}
