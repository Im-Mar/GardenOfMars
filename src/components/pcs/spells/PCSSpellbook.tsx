import {
    useDeferredValue,
    useMemo,
    useState,
} from "react";

import {
    useRoll,
} from "../../../context/RollContext";

import {
    resourceCalculator,
} from "../../../resources/resourceCalculator";

import {
    buildSpellCatalog,
    getCastingAbility,
    getCharacterClasses,
    getClassCastingModel,
    getClassLevel,
    getClassSpellMaxLevel,
    getDuplicateSpellSelections,
    getHighLevelCastCount,
    getSpellById,
    getHighestAffordableWarlockLevel,
    getPreparedSpellIds,
    getPreparedSpellLimit,
    getSelectedSpellSources,
    getSpellPointCost,
    getSpellbookSpellIds,
    getSpellsForClass,
    incrementHighLevelCast,
    normalizeSpellId,
    setCastingAbility,
    setPreparedSpellIds,
    setSpellbookSpellIds,
    type SpellCatalogEntry,
} from "../../../spells/spellSystem";

import type {
    VaultLikeItem,
} from "../../../tags/types";

import "./spellbook.css";


type Props = {
    pcsData: unknown;

    vault: VaultLikeItem[];

    filePath?: string | null;

    pcName?: string;

    followThread: (
        name: string
    ) => void;

    commitPCSData: (
        nextData: unknown
    ) => void;
};


type CastPool =
    | "standard"
    | "warlock";


type ReadySpell = {
    spell: SpellCatalogEntry;

    sources: string[];
};


const PREPARE_RENDER_LIMIT =
    80;


type CastRowProps = {
    ready: ReadySpell;

    pcsData: unknown;

    standardCurrent: number | null;

    warlockCurrent: number | null;

    followThread: (
        path: string
    ) => void;

    onCast: (
        spell: SpellCatalogEntry,
        pool: CastPool | null,
        castLevel: number
    ) => Promise<void>;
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


function levelLabel(
    level: number | null
): string {
    if (level === 0) {
        return "Cantrip";
    }

    if (level === null) {
        return "Needs Review";
    }

    const suffix =
        level === 1
            ? "st"
            : level === 2
                ? "nd"
                : level === 3
                    ? "rd"
                    : "th";

    return `${level}${suffix}`;
}


function classSourceMaxLevel(
    pcsData: unknown,
    sources: string[]
): number {
    let maximum = 0;

    for (const source of sources) {
        if (
            normalize(source) ===
            "warlock"
        ) {
            continue;
        }

        const classLevel =
            getClassLevel(
                pcsData,
                source
            );

        maximum = Math.max(
            maximum,
            getClassSpellMaxLevel(
                source,
                classLevel
            )
        );
    }

    return maximum;
}


function SpellCastRow({
    ready,
    pcsData,
    standardCurrent,
    warlockCurrent,
    followThread,
    onCast,
}: CastRowProps) {
    const spell = ready.spell;
    const baseLevel = spell.level ?? 0;

    const hasWarlockSource =
        ready.sources.some(
            source =>
                normalize(source) ===
                "warlock"
        );

    const hasStandardSource =
        ready.sources.some(
            source =>
                normalize(source) !==
                "warlock"
        );

    const standardMax =
        Math.max(
            baseLevel,
            classSourceMaxLevel(
                pcsData,
                ready.sources
            )
        );

    const warlockCastLevel =
        hasWarlockSource &&
        warlockCurrent !== null &&
        baseLevel > 0
            ? getHighestAffordableWarlockLevel(
                pcsData,
                warlockCurrent,
                baseLevel
            )
            : null;

    const defaultPool: CastPool =
        hasWarlockSource &&
        !hasStandardSource
            ? "warlock"
            : "standard";

    const [
        pool,
        setPool,
    ] = useState<CastPool>(
        defaultPool
    );

    const [
        selectedLevel,
        setSelectedLevel,
    ] = useState(
        baseLevel
    );

    const effectivePool =
        pool === "warlock" &&
        hasWarlockSource
            ? "warlock"
            : "standard";

    const castLevel =
        baseLevel === 0
            ? 0
            : effectivePool ===
                "warlock"
                ? (
                    warlockCastLevel ??
                    baseLevel
                )
                : Math.min(
                    standardMax,
                    Math.max(
                        baseLevel,
                        selectedLevel
                    )
                );

    const cost =
        getSpellPointCost(
            castLevel
        );

    const available =
        baseLevel === 0
            ? true
            : effectivePool ===
                "warlock"
                ? (
                    warlockCastLevel !==
                    null &&
                    warlockCurrent !==
                    null &&
                    warlockCurrent >=
                        cost
                )
                : (
                    standardCurrent !==
                    null &&
                    standardCurrent >=
                        cost &&
                    standardMax >=
                        baseLevel
                );

    const highLevelCount =
        effectivePool ===
            "standard" &&
        castLevel >=
            6
            ? getHighLevelCastCount(
                pcsData,
                castLevel
            )
            : 0;

    return (
        <div
            className="pcs-spell-row"
        >
            <div
                className="pcs-spell-main"
            >
                <button
                    type="button"
                    className="pcs-spell-name"
                    onClick={() =>
                        followThread(
                            `${spell.canonicalPath}.md`
                        )
                    }
                >
                    {spell.name}
                </button>

                <div
                    className="pcs-spell-meta"
                >
                    <span>
                        {levelLabel(spell.level)}
                    </span>

                    <span>
                        {ready.sources.join(" • ")}
                    </span>
                </div>
            </div>

            <div
                className="pcs-spell-cast-controls"
            >
                {
                    baseLevel > 0 &&
                    hasWarlockSource &&
                    hasStandardSource && (
                        <select
                            value={effectivePool}
                            onChange={event =>
                                setPool(
                                    event.target.value as CastPool
                                )
                            }
                            aria-label={`${spell.name} spell point pool`}
                        >
                            <option value="standard">
                                Spell Points
                            </option>
                            <option value="warlock">
                                Warlock SP
                            </option>
                        </select>
                    )
                }

                {
                    baseLevel > 0 &&
                    effectivePool ===
                        "standard" &&
                    standardMax >
                        baseLevel && (
                        <select
                            value={castLevel}
                            onChange={event =>
                                setSelectedLevel(
                                    Number(
                                        event.target.value
                                    )
                                )
                            }
                            aria-label={`${spell.name} cast level`}
                        >
                            {
                                Array.from(
                                    {
                                        length:
                                            standardMax -
                                            baseLevel +
                                            1,
                                    },
                                    (
                                        _value,
                                        index
                                    ) =>
                                        baseLevel +
                                        index
                                ).map(
                                    level => (
                                        <option
                                            key={level}
                                            value={level}
                                        >
                                            {levelLabel(level)} ({
                                                getSpellPointCost(
                                                    level
                                                )
                                            } SP)
                                        </option>
                                    )
                                )
                            }
                        </select>
                    )
                }

                {
                    baseLevel > 0 &&
                    effectivePool ===
                        "warlock" && (
                        <span
                            className="pcs-spell-forced-level"
                        >
                            {
                                warlockCastLevel ===
                                    null
                                    ? "No affordable pact level"
                                    : `Pact ${levelLabel(
                                        warlockCastLevel
                                    )} • ${getSpellPointCost(
                                        warlockCastLevel
                                    )} WP`
                            }
                        </span>
                    )
                }

                {
                    highLevelCount >
                        0 && (
                        <span
                            className="pcs-spell-overcast-warning"
                        >
                            Repeat {levelLabel(castLevel)}: d10−1 vs DC {castLevel}
                        </span>
                    )
                }

                <button
                    type="button"
                    disabled={!available}
                    onClick={() =>
                        void onCast(
                            spell,
                            baseLevel === 0
                                ? null
                                : effectivePool,
                            castLevel
                        )
                    }
                >
                    {
                        baseLevel === 0
                            ? "Cast"
                            : `Cast • ${cost} ${
                                effectivePool ===
                                    "warlock"
                                    ? "WP"
                                    : "SP"
                            }`
                    }
                </button>
            </div>
        </div>
    );
}


export default function PCSSpellbook({
    pcsData,
    vault,
    filePath,
    pcName,
    followThread,
    commitPCSData,
}: Props) {
    const {
        roll,
    } = useRoll();

    const [
        mode,
        setMode,
    ] = useState<
        "cast" | "prepare"
    >("cast");

    const [
        query,
        setQuery,
    ] = useState("");

    const [
        levelFilter,
        setLevelFilter,
    ] = useState("all");

    const [
        prepareClass,
        setPrepareClass,
    ] = useState("");

    const [
        feedback,
        setFeedback,
    ] = useState<string | null>(null);

    const deferredQuery =
        useDeferredValue(
            query
        );

    const catalog =
        useMemo(
            () =>
                buildSpellCatalog(
                    vault
                ),
            [vault]
        );


    const duplicateSelections =
        useMemo(
            () =>
                getDuplicateSpellSelections(
                    pcsData,
                    catalog
                ),
            [
                pcsData,
                catalog,
            ]
        );

    const classes =
        useMemo(
            () =>
                getCharacterClasses(
                    pcsData
                ),
            [pcsData]
        );

    const selectedSources =
        useMemo(
            () =>
                getSelectedSpellSources(
                    pcsData,
                    catalog
                ),
            [
                pcsData,
                catalog,
            ]
        );

    const characterResources =
        useMemo(
            () =>
                resourceCalculator(
                    pcsData as Parameters<
                        typeof resourceCalculator
                    >[0]
                ),
            [pcsData]
        );

    const standardResource =
        characterResources.find(
            resource =>
                resource.id ===
                "spellPoints"
        ) ??
        null;

    const warlockResource =
        characterResources.find(
            resource =>
                resource.id ===
                "warlockSpellPoints"
        ) ??
        null;

    const exhaustionResource =
        characterResources.find(
            resource =>
                resource.id ===
                "exhaustion"
        ) ??
        null;

    const preparableClasses =
        useMemo(
            () =>
                classes.filter(
                    cls => {
                        const model =
                            getClassCastingModel(
                                cls.name,
                                pcsData
                            );

                        return (
                            model ===
                                "prepared" ||
                            model ===
                                "spellbook"
                        );
                    }
                ),
            [
                classes,
                pcsData,
            ]
        );

    const activePrepareClass =
        preparableClasses.find(
            cls =>
                normalize(cls.name) ===
                normalize(prepareClass)
        ) ??
        preparableClasses[0] ??
        null;

    const readySpells =
        useMemo(
            () => {
                const sourcesBySpell =
                    new Map<
                        string,
                        Set<string>
                    >();

                for (
                    const [
                        spellId,
                        sources,
                    ]
                    of selectedSources.entries()
                ) {
                    const spell =
                        getSpellById(
                            catalog,
                            spellId
                        );

                    if (!spell) {
                        continue;
                    }

                    for (
                        const source
                        of sources
                    ) {
                        const model =
                            getClassCastingModel(
                                source,
                                pcsData
                            );

                        if (
                            model ===
                                "spellbook" &&
                            spell.level !==
                                0
                        ) {
                            continue;
                        }

                        const existing =
                            sourcesBySpell.get(
                                spellId
                            ) ??
                            new Set<string>();

                        existing.add(
                            source
                        );

                        sourcesBySpell.set(
                            spellId,
                            existing
                        );
                    }
                }

                for (
                    const cls
                    of preparableClasses
                ) {
                    const prepared =
                        new Set(
                            getPreparedSpellIds(
                                pcsData,
                                cls.name
                            ).map(
                                normalizeSpellId
                            )
                        );

                    for (
                        const preparedId
                        of prepared
                    ) {
                        const spell =
                            getSpellById(
                                catalog,
                                preparedId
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
                            cls.name
                        );

                        sourcesBySpell.set(
                            spell.id,
                            existing
                        );
                    }
                }

                return [
                    ...sourcesBySpell.entries(),
                ]
                    .map(
                        ([
                            spellId,
                            sources,
                        ]) => {
                            const spell =
                                getSpellById(
                                    catalog,
                                    spellId
                                );

                            return spell
                                ? {
                                    spell,
                                    sources: [
                                        ...sources,
                                    ],
                                }
                                : null;
                        }
                    )
                    .filter(
                        (
                            ready
                        ): ready is ReadySpell =>
                            ready !==
                            null
                    )
                    .sort(
                        (a, b) =>
                            (
                                (
                                    a.spell.level ??
                                    99
                                ) -
                                (
                                    b.spell.level ??
                                    99
                                )
                            ) ||
                            a.spell.name.localeCompare(
                                b.spell.name
                            )
                    );
            },
            [
                catalog,
                pcsData,
                preparableClasses,
                selectedSources,
            ]
        );

    const filteredReady =
        useMemo(
            () => {
                const needle =
                    deferredQuery
                        .trim()
                        .toLowerCase();

                return readySpells.filter(
                    ready => {
                        const levelMatches =
                            levelFilter ===
                                "all" ||
                            String(
                                ready.spell.level ??
                                "review"
                            ) ===
                                levelFilter;

                        return (
                            levelMatches &&
                            (
                                !needle ||
                                ready.spell.name
                                    .toLowerCase()
                                    .includes(
                                        needle
                                    )
                            )
                        );
                    }
                );
            },
            [
                readySpells,
                deferredQuery,
                levelFilter,
            ]
        );

    const prepareCandidates =
        useMemo(
            () => {
                if (!activePrepareClass) {
                    return [];
                }

                const model =
                    getClassCastingModel(
                        activePrepareClass.name,
                        pcsData
                    );

                const maxLevel =
                    getClassSpellMaxLevel(
                        activePrepareClass.name,
                        activePrepareClass.level
                    );

                if (
                    model ===
                    "spellbook"
                ) {
                    const bookIds =
                        new Set(
                            [
                                ...(
                                    selectedSources.entries()
                                ),
                            ]
                                .filter(
                                    ([
                                        _spellId,
                                        sources,
                                    ]) =>
                                        [
                                            ...sources,
                                        ].some(
                                            source =>
                                                normalize(source) ===
                                                "wizard"
                                        )
                                )
                                .map(
                                    ([spellId]) =>
                                        normalizeSpellId(
                                            spellId
                                        )
                                )
                        );

                    for (
                        const id
                        of getSpellbookSpellIds(
                            pcsData,
                            activePrepareClass.name
                        )
                    ) {
                        bookIds.add(
                            normalizeSpellId(
                                id
                            )
                        );
                    }

                    return [
                        ...bookIds,
                    ]
                        .map(
                            id =>
                                getSpellById(
                                    catalog,
                                    id
                                )
                        )
                        .filter(
                            (
                                spell
                            ): spell is SpellCatalogEntry =>
                                spell !==
                                    null &&
                                spell.level !==
                                    null &&
                                spell.level >
                                    0 &&
                                spell.level <=
                                    maxLevel
                        )
                        .sort(
                            (a, b) =>
                                (
                                    (
                                        a.level ??
                                        99
                                    ) -
                                    (
                                        b.level ??
                                        99
                                    )
                                ) ||
                                a.name.localeCompare(
                                    b.name
                                )
                        );
                }

                return getSpellsForClass(
                    catalog,
                    activePrepareClass.name
                ).filter(
                    spell =>
                        spell.level !==
                            null &&
                        spell.level >
                            0 &&
                        spell.level <=
                            maxLevel
                );
            },
            [
                activePrepareClass,
                catalog,
                pcsData,
                selectedSources,
            ]
        );

    const filteredPrepare =
        useMemo(
            () => {
                const needle =
                    deferredQuery
                        .trim()
                        .toLowerCase();

                return prepareCandidates.filter(
                    spell => {
                        const levelMatches =
                            levelFilter ===
                                "all" ||
                            String(
                                spell.level ??
                                "review"
                            ) ===
                                levelFilter;

                        return (
                            levelMatches &&
                            (
                                !needle ||
                                spell.name
                                    .toLowerCase()
                                    .includes(
                                        needle
                                    )
                            )
                        );
                    }
                );
            },
            [
                prepareCandidates,
                deferredQuery,
                levelFilter,
            ]
        );

    const preparedIds =
        activePrepareClass
            ? getPreparedSpellIds(
                pcsData,
                activePrepareClass.name
            ).map(
                normalizeSpellId
            )
            : [];

    const preparedSet =
        new Set(
            preparedIds
        );

    const preparedLimit =
        activePrepareClass
            ? getPreparedSpellLimit(
                pcsData,
                activePrepareClass.name
            )
            : null;

    function togglePrepared(
        spell: SpellCatalogEntry
    ) {
        if (!activePrepareClass) {
            return;
        }

        const id =
            normalizeSpellId(
                spell.id
            );

        const currentlyPrepared =
            preparedSet.has(
                id
            );

        if (
            !currentlyPrepared &&
            preparedLimit !==
                null &&
            preparedIds.length >=
                preparedLimit
        ) {
            setFeedback(
                `${activePrepareClass.name} can prepare ${preparedLimit} spell${
                    preparedLimit === 1
                        ? ""
                        : "s"
                } with the current ability score and class level.`
            );
            return;
        }

        const nextIds =
            currentlyPrepared
                ? preparedIds.filter(
                    value =>
                        value !==
                        id
                )
                : [
                    ...preparedIds,
                    id,
                ];

        commitPCSData(
            setPreparedSpellIds(
                pcsData,
                activePrepareClass.name,
                nextIds
            )
        );

        setFeedback(
            `${spell.name} ${
                currentlyPrepared
                    ? "removed from"
                    : "added to"
            } ${activePrepareClass.name}'s prepared spells.`
        );
    }

    function toggleWizardBook(
        spell: SpellCatalogEntry
    ) {
        if (
            !activePrepareClass ||
            normalize(
                activePrepareClass.name
            ) !==
                "wizard"
        ) {
            return;
        }

        const manualIds =
            getSpellbookSpellIds(
                pcsData,
                "Wizard"
            ).map(
                normalizeSpellId
            );

        const id =
            normalizeSpellId(
                spell.id
            );

        const exists =
            manualIds.includes(
                id
            );

        const next =
            exists
                ? manualIds.filter(
                    value =>
                        value !==
                        id
                )
                : [
                    ...manualIds,
                    id,
                ];

        commitPCSData(
            setSpellbookSpellIds(
                pcsData,
                "Wizard",
                next
            )
        );

        setFeedback(
            `${spell.name} ${
                exists
                    ? "removed from"
                    : "added to"
            } the Wizard spellbook.`
        );
    }

    async function castSpell(
        spell: SpellCatalogEntry,
        pool: CastPool | null,
        castLevel: number
    ) {
        if (
            (
                exhaustionResource?.current ??
                0
            ) >=
            6
        ) {
            setFeedback(
                "This character has 6 Exhaustion and is dead under the current exhaustion rule; spells cannot be cast."
            );
            return;
        }

        if (
            spell.level ===
            null
        ) {
            setFeedback(
                `${spell.name} cannot be cast until its spell level is resolved.`
            );
            return;
        }

        if (
            spell.level ===
            0
        ) {
            setFeedback(
                `${spell.name} cast as a cantrip — no spell points spent.`
            );
            return;
        }

        const poolId =
            pool ===
                "warlock"
                ? "warlockSpellPoints"
                : "spellPoints";

        const resource =
            pool ===
                "warlock"
                ? warlockResource
                : standardResource;

        const cost =
            getSpellPointCost(
                castLevel
            );

        if (
            !resource ||
            resource.current <
                cost
        ) {
            setFeedback(
                `Not enough ${
                    pool ===
                        "warlock"
                        ? "Warlock spell points"
                        : "spell points"
                } to cast ${spell.name} at ${levelLabel(castLevel)} level.`
            );
            return;
        }

        const repeatHighLevel =
            pool !==
                "warlock" &&
            castLevel >=
                6 &&
            getHighLevelCastCount(
                pcsData,
                castLevel
            ) >=
                1;

        let overcastTotal:
            number | null =
            null;

        let failedOvercast =
            false;

        if (repeatHighLevel) {
            const result =
                await roll({
                    dice:
                        "1d10",
                    modifier:
                        -1,
                    mode:
                        "normal",
                    pcName,
                    pcPath:
                        filePath ??
                        undefined,
                    pcData:
                        pcsData,
                    label:
                        `${spell.name} ${levelLabel(castLevel)} Overcast Check (DC ${castLevel})`,
                });

            overcastTotal =
                result.total;

            failedOvercast =
                result.total <
                castLevel;
        }

        let next =
            structuredClone(
                pcsData
            ) as Record<
                string,
                unknown
            >;

        const previousResources =
            (
                next.resources &&
                typeof next.resources ===
                    "object" &&
                !Array.isArray(
                    next.resources
                )
            )
                ? next.resources as
                    Record<
                        string,
                        number
                    >
                : {};

        next.resources = {
            ...previousResources,
            [poolId]:
                resource.current -
                cost,
        };

        if (
            pool !==
                "warlock" &&
            castLevel >=
                6
        ) {
            next =
                incrementHighLevelCast(
                    next,
                    castLevel
                ) as Record<
                    string,
                    unknown
                >;
        }

        if (failedOvercast) {
            const updatedResources =
                (
                    next.resources &&
                    typeof next.resources ===
                        "object" &&
                    !Array.isArray(
                        next.resources
                    )
                )
                    ? next.resources as
                        Record<
                            string,
                            number
                        >
                    : {};

            const currentExhaustion =
                updatedResources.exhaustion ??
                exhaustionResource?.current ??
                0;

            updatedResources.exhaustion =
                Math.min(
                    6,
                    currentExhaustion +
                        3
                );

            next.resources =
                updatedResources;
        }

        commitPCSData(
            next
        );

        const exhaustionAfter =
            failedOvercast
                ? Math.min(
                    6,
                    (
                        exhaustionResource?.current ??
                        0
                    ) +
                        3
                )
                : exhaustionResource?.current ??
                    0;

        let message =
            `${spell.name} cast at ${levelLabel(castLevel)} level for ${cost} ${
                pool ===
                    "warlock"
                    ? "Warlock SP"
                    : "SP"
            }.`;

        if (
            overcastTotal !==
            null
        ) {
            message +=
                ` Overcast check ${overcastTotal} vs DC ${castLevel}: ${
                    failedOvercast
                        ? `failed — +3 Exhaustion (${exhaustionAfter}/6).`
                        : "passed."
                }`;
        }

        if (
            failedOvercast &&
            exhaustionAfter >=
                6
        ) {
            message +=
                " Exhaustion reached 6; under this rule the character dies.";
        }

        setFeedback(
            message
        );
    }

    const hasSpellSystem =
        readySpells.length >
            0 ||
        preparableClasses.length >
            0 ||
        classes.some(
            cls =>
                getClassCastingModel(
                    cls.name,
                    pcsData
                ) !==
                "none"
        );

    if (!hasSpellSystem) {
        return (
            <p
                className="pcs-spell-empty"
            >
                No active spellcasting class or selected spell source was found.
            </p>
        );
    }

    return (
        <div
            className="pcs-spellbook"
        >
            <div
                className="pcs-spell-summary"
            >
                {
                    standardResource && (
                        <div>
                            <strong>
                                Spell Points
                            </strong>
                            <span>
                                {standardResource.current}/{standardResource.maximum}
                            </span>
                        </div>
                    )
                }

                {
                    warlockResource && (
                        <div>
                            <strong>
                                Warlock SP
                            </strong>
                            <span>
                                {warlockResource.current}/{warlockResource.maximum}
                            </span>
                        </div>
                    )
                }

                <div>
                    <strong>
                        Exhaustion
                    </strong>
                    <span>
                        {exhaustionResource?.current ?? 0}/6
                    </span>
                </div>
            </div>

            <details
                className="pcs-spell-rules"
            >
                <summary>
                    Spell point costs & high-level casting
                </summary>

                <div
                    className="pcs-spell-cost-grid"
                >
                    {
                        Array.from(
                            {
                                length: 9,
                            },
                            (
                                _value,
                                index
                            ) =>
                                index +
                                1
                        ).map(
                            level => (
                                <span
                                    key={level}
                                >
                                    {levelLabel(level)}: {getSpellPointCost(level)} SP
                                </span>
                            )
                        )
                    }
                </div>

                <p>
                    Cantrips cost 0. The first standard-pool cast at each level from 6th–9th after a Long Rest is normal. Repeating that same level rolls 1d10−1 against DC equal to the spell level; failure adds 3 Exhaustion.
                </p>
            </details>

            {
                duplicateSelections.length >
                    0 && (
                    <div
                        className="pcs-spell-warning"
                    >
                        <strong>
                            Duplicate spell selections
                        </strong>

                        <span>
                            {
                                duplicateSelections
                                    .map(
                                        duplicate =>
                                            `${duplicate.spell.name} ×${duplicate.count}`
                                    )
                                    .join(", ")
                            }
                        </span>

                        <small>
                            Change one of the duplicate class spell choices. A spell should only consume one known-spell choice slot.
                        </small>
                    </div>
                )
            }

            <div
                className="pcs-spell-tabs"
            >
                <button
                    type="button"
                    className={
                        mode === "cast"
                            ? "active"
                            : ""
                    }
                    onClick={() =>
                        setMode("cast")
                    }
                >
                    Prepared & Known
                </button>

                {
                    preparableClasses.length >
                        0 && (
                        <button
                            type="button"
                            className={
                                mode === "prepare"
                                    ? "active"
                                    : ""
                            }
                            onClick={() =>
                                setMode("prepare")
                            }
                        >
                            Prepare Spells
                        </button>
                    )
                }
            </div>

            <div
                className="pcs-spell-filters"
            >
                <input
                    type="search"
                    value={query}
                    onChange={event =>
                        setQuery(
                            event.target.value
                        )
                    }
                    placeholder="Search spells..."
                />

                <select
                    value={levelFilter}
                    onChange={event =>
                        setLevelFilter(
                            event.target.value
                        )
                    }
                >
                    <option value="all">
                        All levels
                    </option>
                    <option value="0">
                        Cantrips
                    </option>
                    {
                        Array.from(
                            {
                                length: 9,
                            },
                            (
                                _value,
                                index
                            ) =>
                                index +
                                1
                        ).map(
                            level => (
                                <option
                                    key={level}
                                    value={level}
                                >
                                    {levelLabel(level)} level
                                </option>
                            )
                        )
                    }
                </select>
            </div>

            {
                feedback && (
                    <div
                        className="pcs-spell-feedback"
                    >
                        {feedback}
                    </div>
                )
            }

            {
                mode ===
                    "cast"
                    ? (
                        <div
                            className="pcs-spell-list"
                        >
                            {
                                filteredReady.length ===
                                    0
                                    ? (
                                        <p
                                            className="pcs-spell-empty"
                                        >
                                            No prepared or selected spells match this filter. Spell choices made from class feature selectors appear here automatically.
                                        </p>
                                    )
                                    : filteredReady.map(
                                        ready => (
                                            <SpellCastRow
                                                key={`${ready.spell.id}:${ready.sources.join("|")}`}
                                                ready={ready}
                                                pcsData={pcsData}
                                                standardCurrent={
                                                    standardResource?.current ??
                                                    null
                                                }
                                                warlockCurrent={
                                                    warlockResource?.current ??
                                                    null
                                                }
                                                followThread={followThread}
                                                onCast={castSpell}
                                            />
                                        )
                                    )
                            }
                        </div>
                    )
                    : (
                        <div
                            className="pcs-spell-prepare"
                        >
                            {
                                activePrepareClass && (
                                    <>
                                        <div
                                            className="pcs-spell-prepare-header"
                                        >
                                            <label>
                                                Prepare for
                                                <select
                                                    value={activePrepareClass.name}
                                                    onChange={event =>
                                                        setPrepareClass(
                                                            event.target.value
                                                        )
                                                    }
                                                >
                                                    {
                                                        preparableClasses.map(
                                                            cls => (
                                                                <option
                                                                    key={cls.name}
                                                                    value={cls.name}
                                                                >
                                                                    {cls.name} {cls.level}
                                                                </option>
                                                            )
                                                        )
                                                    }
                                                </select>
                                            </label>

                                            <span>
                                                {preparedIds.length}/{preparedLimit ?? "∞"} prepared
                                            </span>
                                        </div>

                                        {
                                            [
                                                "bender",
                                                "tamer",
                                            ].includes(
                                                normalize(
                                                    activePrepareClass.name
                                                )
                                            ) && (
                                                <label
                                                    className="pcs-spell-ability"
                                                >
                                                    Spellcasting ability
                                                    <select
                                                        value={
                                                            getCastingAbility(
                                                                pcsData,
                                                                activePrepareClass.name
                                                            )
                                                        }
                                                        onChange={event =>
                                                            commitPCSData(
                                                                setCastingAbility(
                                                                    pcsData,
                                                                    activePrepareClass.name,
                                                                    event.target.value as "int" | "wis" | "cha"
                                                                )
                                                            )
                                                        }
                                                    >
                                                        <option value="int">
                                                            Intelligence
                                                        </option>
                                                        <option value="wis">
                                                            Wisdom
                                                        </option>
                                                        <option value="cha">
                                                            Charisma
                                                        </option>
                                                    </select>
                                                </label>
                                            )
                                        }

                                        {
                                            normalize(
                                                activePrepareClass.name
                                            ) ===
                                                "wizard" && (
                                                <div
                                                    className="pcs-spell-wizard-note"
                                                >
                                                    Wizard preparation only shows spells already in the spellbook. Use <strong>Add to Spellbook</strong> below for copied/found Wizard spells; class selectors also add their chosen spells automatically.
                                                </div>
                                            )
                                        }

                                        <div
                                            className="pcs-spell-list"
                                        >
                                            {
                                                filteredPrepare.length ===
                                                    0
                                                    ? (
                                                        <p
                                                            className="pcs-spell-empty"
                                                        >
                                                            No spells match this preparation filter.
                                                        </p>
                                                    )
                                                    : filteredPrepare
                                                        .slice(
                                                            0,
                                                            PREPARE_RENDER_LIMIT
                                                        )
                                                        .map(
                                                            spell => {
                                                                const prepared =
                                                                    preparedSet.has(
                                                                        normalizeSpellId(
                                                                            spell.id
                                                                        )
                                                                    );

                                                                return (
                                                                    <div
                                                                        key={spell.id}
                                                                        className="pcs-spell-row pcs-spell-prepare-row"
                                                                    >
                                                                        <button
                                                                            type="button"
                                                                            className="pcs-spell-name"
                                                                            onClick={() =>
                                                                                followThread(
                                                                                    `${spell.canonicalPath}.md`
                                                                                )
                                                                            }
                                                                        >
                                                                            {spell.name}
                                                                        </button>

                                                                        <span>
                                                                            {levelLabel(spell.level)}
                                                                        </span>

                                                                        <button
                                                                            type="button"
                                                                            className={
                                                                                prepared
                                                                                    ? "active"
                                                                                    : ""
                                                                            }
                                                                            onClick={() =>
                                                                                togglePrepared(
                                                                                    spell
                                                                                )
                                                                            }
                                                                        >
                                                                            {
                                                                                prepared
                                                                                    ? "Prepared"
                                                                                    : "Prepare"
                                                                            }
                                                                        </button>
                                                                    </div>
                                                                );
                                                            }
                                                        )
                                            }
                                        </div>

                                        {
                                            filteredPrepare.length >
                                                PREPARE_RENDER_LIMIT && (
                                                <p
                                                    className="pcs-spell-render-note"
                                                >
                                                    Showing the first {PREPARE_RENDER_LIMIT} of {filteredPrepare.length} matching spells. Use search or a level filter to narrow the list.
                                                </p>
                                            )
                                        }

                                        {
                                            normalize(
                                                activePrepareClass.name
                                            ) ===
                                                "wizard" && (
                                                <details
                                                    className="pcs-wizard-spellbook-manager"
                                                >
                                                    <summary>
                                                        Add copied/found spells to Wizard spellbook
                                                    </summary>

                                                    <div
                                                        className="pcs-spell-list"
                                                    >
                                                        {
                                                            catalog
                                                                .filter(
                                                                    spell =>
                                                                        spell.level !==
                                                                            null &&
                                                                        spell.level >
                                                                            0 &&
                                                                        spell.level <=
                                                                            getClassSpellMaxLevel(
                                                                                "Wizard",
                                                                                activePrepareClass.level
                                                                            ) &&
                                                                        spell.classes.some(
                                                                            className =>
                                                                                normalize(className) ===
                                                                                "wizard"
                                                                        ) &&
                                                                        (
                                                                            !query ||
                                                                            spell.name.toLowerCase().includes(
                                                                                query.toLowerCase()
                                                                            )
                                                                        )
                                                                )
                                                                .slice(
                                                                    0,
                                                                    250
                                                                )
                                                                .map(
                                                                    spell => {
                                                                        const manualBook =
                                                                            getSpellbookSpellIds(
                                                                                pcsData,
                                                                                "Wizard"
                                                                            ).map(
                                                                                normalizeSpellId
                                                                            );

                                                                        const stored =
                                                                            manualBook.includes(
                                                                                normalizeSpellId(
                                                                                    spell.id
                                                                                )
                                                                            );

                                                                        return (
                                                                            <div
                                                                                key={spell.id}
                                                                                className="pcs-spell-row pcs-spell-prepare-row"
                                                                            >
                                                                                <button
                                                                                    type="button"
                                                                                    className="pcs-spell-name"
                                                                                    onClick={() =>
                                                                                        followThread(
                                                                                            `${spell.canonicalPath}.md`
                                                                                        )
                                                                                    }
                                                                                >
                                                                                    {spell.name}
                                                                                </button>

                                                                                <span>
                                                                                    {levelLabel(spell.level)}
                                                                                </span>

                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() =>
                                                                                        toggleWizardBook(
                                                                                            spell
                                                                                        )
                                                                                    }
                                                                                >
                                                                                    {
                                                                                        stored
                                                                                            ? "Remove Manual Copy"
                                                                                            : "Add to Spellbook"
                                                                                    }
                                                                                </button>
                                                                            </div>
                                                                        );
                                                                    }
                                                                )
                                                        }
                                                    </div>
                                                </details>
                                            )
                                        }
                                    </>
                                )
                            }
                        </div>
                    )
            }
        </div>
    );
}
