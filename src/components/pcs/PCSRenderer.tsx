import {
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";

import * as yaml from "js-yaml";

import MarkdownRenderer from "../MarkdownRenderer";

import {
    useArchivist,
} from "../../context/ArchivistContext";

import CollapsibleSection from "../CollapsibleSection";

import {
    resourceCalculator,
} from "../../resources/resourceCalculator";

import PCSResources from "./resources/PCSResources";

import PCSRestControls from "./resources/PCSRestControls";

import PCSHitDice from "./resources/PCSHitDice";

import {
    applyRestToResources,
    getHitDicePools,
    type HitDiePool,
    type RestType,
} from "../../resources/restSystem";

import TurnTracker from "../Combat/TurnTracker";
import {
    useRoll,
} from "../../context/RollContext";

import {
    useCombat,
} from "../../context/CombatContext";

import {
    TagPCSProvider,
} from "../../tags/TagPCSContext";

import {
    TAG_PCS_UPDATED_EVENT,
    parsePCSFileContent,
} from "../../tags/tagPCSFile";

import {
    applyGrantedProficiency,
    getActiveTagChoices,
} from "../../tags/tagState";

import {
    getCharacterTraitSummary,
    getEffectiveAbilityScore,
    getMovementSpeed,
    getNamedRollBonus,
} from "../../tags/tagEffects";

import {
    displayReferenceName,
    resolveVaultReference,
} from "../../tags/tagVaultResolver";

import PCSTagChoices from "./resources/PCSTagChoices";
import PCSActiveStates from "./resources/PCSActiveStates";
import PCSCharacterTraits from "./resources/PCSCharacterTraits";
import PCSSpellbook from "./spells/PCSSpellbook";

import {
    resetHighLevelCasts,
} from "../../spells/spellSystem";

import {
    extractAncestrySetupMarkdown,
    getActiveAncestrySources,
    getActiveSubclassSources,
    getAncestryOptions,
    getDeepestActiveAncestrySource,
    summarizeAncestryMarkdown,
} from "../../ancestry/ancestrySystem";

import "./pcsSheet.css";
import type {
    AbilityKey,
    PCSClass,
    PCSData,
    PCSOverview,
    PCSSkill,
    PCSStats,
    SkillProficiency,
} from "./pcs";


// ============================================================
// Types
// ============================================================

type Props = {
    content: string;

    filePath?: string | null;

    followThread: (
        name: string
    ) => void;

    onSave?: (
        content: string
    ) => void;

    editMode: boolean;
};

type ParsedPCSContent = {
    valid: boolean;

    data: PCSData;

    notes: string;

    error?: string;
};

type SkillDefinition = {
    key: string;

    label: string;
};

type UnlockedFeature = {
    name: string;

    body: string;
};

type LoadedClassFeatures = {
    className: string;

    level: number;

    sourcePath: string;

    setupMarkdown: string;

    features: UnlockedFeature[];
};


type LegacyClassMarker = {
    className: string;
    level: number;
    mode?: string;
};


function vaultRelativePlayerOptionsPath(
    path: string
): string {

    const normalized =
        path.replace(
            /\\/g,
            "/"
        );


    const lower =
        normalized.toLowerCase();


    const marker =
        "player options/";


    const index =
        lower.indexOf(
            marker
        );


    return index >=
        0
        ? normalized.slice(
            index
        )
        : normalized;

}


function isSubclassPathForClass(
    path: string,
    className: string
): boolean {

    const normalized =
        path
            .replace(
                /\\/g,
                "/"
            )
            .toLowerCase();


    const classSegment =
        `/classes/${
            className
                .trim()
                .toLowerCase()
        }/`;


    return (
        (
            normalized.includes(
                classSegment
            ) ||
            normalized.startsWith(
                `player options${classSegment}`
            )
        ) &&
        normalized.includes(
            "subclass"
        )
    );

}


function sourceMatchesClass(
    source: string,
    className: string
): boolean {

    return displayReferenceName(
        source
    )
        .trim()
        .toLowerCase() ===
        className
            .trim()
            .toLowerCase();

}


function normalizeClassName(
    value: string
): string {

    return value
        .trim()
        .toLowerCase()
        .replace(
            /[\s_-]+/g,
            ""
        );

}


function parseLegacyClassMarker(
    line: string
): LegacyClassMarker | null {

    const stripped =
        line
            .replace(
                /\\/g,
                ""
            )
            .replace(
                /\*/g,
                ""
            )
            .replace(
                /[<>]/g,
                ""
            )
            .trim();


    const match =
        stripped.match(
            /^([A-Za-z][A-Za-z0-9_-]*?)lvl(\d+)(?:\s+([A-Za-z0-9_-]+))?$/i
        );


    if (!match) {

        return null;

    }


    const level =
        Number(
            match[
                2
            ]
        );


    if (
        !Number.isInteger(
            level
        ) ||
        level < 1
    ) {

        return null;

    }


    return {
        className:
            match[
                1
            ],

        level,

        mode:
            match[
                3
            ],
    };

}


function getMarkdownHeadingTitle(
    line: string
): string | null {

    let candidate =
        line.trim();


    if (
        candidate.startsWith(
            "**"
        ) &&
        candidate.endsWith(
            "**"
        ) &&
        candidate.length >= 4
    ) {

        candidate =
            candidate
                .slice(
                    2,
                    -2
                )
                .trim();

    }


    const match =
        candidate.match(
            /^#{1,6}\s+(.+?)\s*$/
        );


    return match
        ? match[
            1
        ].trim()
        : null;

}


function getClassSetupMarkdown(
    markdown: string,
    className: string
): string {

    const lines =
        markdown.split(
            /\r?\n/
        );


    const wantedClass =
        normalizeClassName(
            className
        );


    const firstMarkerIndex =
        lines.findIndex(
            line => {

                const marker =
                    parseLegacyClassMarker(
                        line
                    );


                return (
                    marker !==
                        null &&
                    normalizeClassName(
                        marker.className
                    ) ===
                        wantedClass
                );

            }
        );


    if (
        firstMarkerIndex <
        0
    ) {

        return markdown.trim();

    }


    return lines
        .slice(
            0,
            firstMarkerIndex
        )
        .join(
            "\n"
        )
        .trim();

}


function parseUnlockedClassFeatures(
    markdown: string,
    className: string,
    classLevel: number
): UnlockedFeature[] {

    const lines =
        markdown.split(
            /\r?\n/
        );


    const wantedClass =
        normalizeClassName(
            className
        );


    const features:
        UnlockedFeature[] = [];


    for (
        let index = 0;
        index < lines.length;
        index += 1
    ) {

        const marker =
            parseLegacyClassMarker(
                lines[
                    index
                ]
            );


        if (
            !marker ||
            normalizeClassName(
                marker.className
            ) !==
                wantedClass
        ) {

            continue;

        }


        const bodyStart =
            index +
            1;


        let bodyEnd =
            lines.length;


        for (
            let nextIndex =
                bodyStart;
            nextIndex <
                lines.length;
            nextIndex +=
                1
        ) {

            const nextMarker =
                parseLegacyClassMarker(
                    lines[
                        nextIndex
                    ]
                );


            if (
                nextMarker &&
                normalizeClassName(
                    nextMarker.className
                ) ===
                    wantedClass
            ) {

                bodyEnd =
                    nextIndex;

                break;

            }

        }


        if (
            marker.level >
            classLevel
        ) {

            continue;

        }


        const segment =
            lines.slice(
                bodyStart,
                bodyEnd
            );


        const headingIndex =
            segment.findIndex(
                line =>
                    getMarkdownHeadingTitle(
                        line
                    ) !==
                    null
            );


        const heading =
            headingIndex >=
                0
                ? getMarkdownHeadingTitle(
                    segment[
                        headingIndex
                    ]
                )
                : null;


        const bodyLines =
            headingIndex >=
                0
                ? [
                    ...segment.slice(
                        0,
                        headingIndex
                    ),
                    ...segment.slice(
                        headingIndex +
                        1
                    ),
                ]
                : segment;


        const body =
            bodyLines
                .join(
                    "\n"
                )
                .trim();


        if (
            !heading &&
            !body
        ) {

            continue;

        }


        features.push({
            name:
                heading ??
                `${
                    className
                } Level ${
                    marker.level
                } Feature`,

            body,
        });

    }


    return features;

}


type VaultFile = {
    type: string;

    name: string;

    path: string;
};


// ============================================================
// Stable defaults
// ============================================================

const EMPTY_CLASSES: PCSClass[] = [];

const EMPTY_STATS: PCSStats = {};

const EMPTY_SKILLS: Record<string, PCSSkill> = {};

const EMPTY_RESOURCES: Record<string, number> = {};

const EMPTY_OVERVIEW: PCSOverview = {};


// ============================================================
// Parse PCS
// ============================================================

function parsePCSContent(
    content: string
): ParsedPCSContent {

    const match =
        content.match(
            /^---\s*\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/
        );

    if (!match) {

        return {
            valid: false,

            data: {},

            notes: content,

            error:
                "PCS file does not contain valid YAML frontmatter.",
        };

    }

    const yamlText =
        match[1];

    const notes =
        content
            .slice(match[0].length)
            .trim();

    try {

        const parsed =
            yaml.load(
                yamlText
            );

        if (
            !parsed ||
            typeof parsed !== "object" ||
            Array.isArray(parsed)
        ) {

            return {
                valid: true,

                data: {},

                notes,
            };

        }

        return {
            valid: true,

            data:
                parsed as PCSData,

            notes,
        };

    }

    catch (error) {

        return {
            valid: false,

            data: {},

            notes,

            error:
                String(error),
        };

    }

}


// ============================================================
// Outer renderer
//
// This component only parses the file. The actual editor is
// separated so the editor can initialize its state directly
// instead of using an effect to copy props into state.
// ============================================================

function PCSRenderer({
    content,
    filePath,
    onSave,
    followThread,
    editMode,
}: Props) {

    const parsed =
        parsePCSContent(
            content
        );

    if (!parsed.valid) {

        return (

            <div className="pcs-error">

                <p>
                    Failed to parse PCS file.
                </p>

                <pre>
                    {
                        parsed.error
                    }
                </pre>

            </div>

        );

    }

    /*
     * filePath is used as the editor identity.
     *
     * When the user opens a different PCS, the editor remounts
     * and initializes from the new YAML data.
     *
     * Normal saves do NOT change filePath, so editing state is
     * not destroyed by autosaving.
     */

    return (

        <PCSEditor
            key={
                filePath ??
                "__unsaved-pcs__"
            }

            

            filePath={
                filePath
            }

            onSave={
                onSave
            }

            followThread={
                followThread
            }

            editMode={
                editMode
            }

            parsed={
                parsed
            }

        />

    );

}


// ============================================================
// Actual PCS editor
// ============================================================

type PCSEditorProps =
    Omit<
        Props,
        "content"
    > & {
        parsed: ParsedPCSContent;
    };

function PCSEditor({
    filePath,
    onSave,
    followThread,
    editMode,
    parsed,
}: PCSEditorProps) {

    const vaultIndex =
        useArchivist() as VaultFile[];
const {
    openRollWindow,
    roll,
} = useRoll();

const {
    syncPCSResources,
} = useCombat();

    // ========================================================
    // State
    // ========================================================

    const [
        pcsData,
        setPCSData,
    ] = useState<PCSData>(
        () =>
            structuredClone(
                parsed.data
            )
    );

    const [
        notesText,
        setNotesText,
    ] = useState(
        parsed.notes
    );


    // ========================================================
    // External Tag Updates
    //
    // A tag used from a normal Markdown page can spend this
    // character's resources. If this PCS is already open, keep
    // the live tab synchronized with the saved file.
    // ========================================================

    useEffect(() => {

        function handleTagPCSUpdate(
            event: Event
        ) {

            const custom =
                event as CustomEvent<{
                    path: string;

                    content: string;
                }>;


            if (
                !filePath ||
                custom.detail?.path !==
                    filePath
            ) {

                return;

            }


            try {

                const next =
                    parsePCSFileContent(
                        custom.detail.content
                    );


                setPCSData(
                    next.data as PCSData
                );

                setNotesText(
                    next.notes
                );

                setDirty(
                    false
                );


                onSave?.(
                    custom.detail.content
                );

            }

            catch (error) {

                console.error(
                    "Failed to apply external tag PCS update",
                    error
                );

            }

        }


        window.addEventListener(
            TAG_PCS_UPDATED_EVENT,
            handleTagPCSUpdate
        );


        return () => {

            window.removeEventListener(
                TAG_PCS_UPDATED_EVENT,
                handleTagPCSUpdate
            );

        };

    }, [
        filePath,
        onSave,
    ]);

    const [
        dirty,
        setDirty,
    ] = useState(false);

    const [
        ancestryPage,
        setAncestryPage,
    ] = useState<{
        name: string;
        markdown: string;
        path: string;
    } | null>(null);

    const [
        ancestryLineagePages,
        setAncestryLineagePages,
    ] = useState<
        {
            name: string;
            markdown: string;
            path: string;
        }[]
    >([]);


    const [
        professionPage,
        setProfessionPage,
    ] = useState<{
        name: string;
        markdown: string;
        path: string;
    } | null>(null);

    const [
        unlockedFeatures,
        setUnlockedFeatures,
    ] = useState<
        LoadedClassFeatures[]
    >([]);


    // ========================================================
    // Stable PCS sections
    // ========================================================

    const overview =
        pcsData.overview ??
        EMPTY_OVERVIEW;


    const pcsName =
        filePath
            ?.split(
                /[\\/]/
            )
            .pop()
            ?.replace(
                /\.pcs$/i,
                ""
            ) ??
        overview.name ??
        "Unnamed Character";


    const classes =
        pcsData.classes ??
        EMPTY_CLASSES;

    const ancestryOptions =
        useMemo(
            () =>
                getAncestryOptions(
                    vaultIndex
                ),
            [vaultIndex]
        );


    const activeAncestrySources =
        useMemo(
            () =>
                getActiveAncestrySources(
                    pcsData,
                    vaultIndex,
                    overview.ancestry
                ),
            [
                pcsData,
                vaultIndex,
                overview.ancestry,
            ]
        );


    const primaryLineageSource =
        useMemo(
            () =>
                getDeepestActiveAncestrySource(
                    activeAncestrySources
                ),
            [
                activeAncestrySources,
            ]
        );


    const activeSubclassSources =
        useMemo(
            () =>
                getActiveSubclassSources(
                    pcsData,
                    vaultIndex,
                    classes.map(
                        cls =>
                            cls.name
                    )
                ),
            [
                pcsData,
                vaultIndex,
                classes,
            ]
        );


    const stats =
        pcsData.stats ??
        EMPTY_STATS;


    const effectiveStats =
        useMemo(
            () => ({
                str:
                    getEffectiveAbilityScore(
                        pcsData,
                        "str",
                        stats.str ??
                            10
                    ),

                dex:
                    getEffectiveAbilityScore(
                        pcsData,
                        "dex",
                        stats.dex ??
                            10
                    ),

                con:
                    getEffectiveAbilityScore(
                        pcsData,
                        "con",
                        stats.con ??
                            10
                    ),

                int:
                    getEffectiveAbilityScore(
                        pcsData,
                        "int",
                        stats.int ??
                            10
                    ),

                wis:
                    getEffectiveAbilityScore(
                        pcsData,
                        "wis",
                        stats.wis ??
                            10
                    ),

                cha:
                    getEffectiveAbilityScore(
                        pcsData,
                        "cha",
                        stats.cha ??
                            10
                    ),
            }),
            [
                pcsData,
                stats,
            ]
        );


    const skills =
        pcsData.skills ??
        EMPTY_SKILLS;

    const resources =
        pcsData.resources ??
        EMPTY_RESOURCES;


    const ancestrySummary =
        useMemo(
            () =>
                ancestryPage
                    ? summarizeAncestryMarkdown(
                        ancestryPage.markdown
                    )
                    : "",
            [
                ancestryPage,
            ]
        );


    const ancestryRootSetupMarkdown =
        useMemo(
            () =>
                ancestryPage
                    ? extractAncestrySetupMarkdown(
                        ancestryPage.markdown
                    )
                    : "",
            [
                ancestryPage,
            ]
        );


    const lineageSetupPages =
        useMemo(
            () =>
                ancestryLineagePages
                    .map(
                        lineage => ({
                            ...lineage,
                            setupMarkdown:
                                extractAncestrySetupMarkdown(
                                    lineage.markdown
                                ),
                        })
                    )
                    .filter(
                        lineage =>
                            lineage.setupMarkdown
                                .trim()
                    ),
            [
                ancestryLineagePages,
            ]
        );


    const primaryLineagePage =
        useMemo(
            () =>
                primaryLineageSource
                    ? ancestryLineagePages.find(
                        lineage =>
                            lineage.path ===
                            primaryLineageSource.path
                    ) ??
                        null
                    : null,
            [
                ancestryLineagePages,
                primaryLineageSource,
            ]
        );


    const primaryLineageHasChildren =
        useMemo(
            () =>
                primaryLineagePage
                    ? Boolean(
                        extractAncestrySetupMarkdown(
                            primaryLineagePage.markdown
                        ).trim()
                    )
                    : false,
            [
                primaryLineagePage,
            ]
        );


    // ========================================================
    // Resources
    // ========================================================

    const characterResources =
        useMemo(
            () =>
                resourceCalculator(
                    pcsData
                ),
            [pcsData]
        );


    const hitDicePools =
        useMemo(
            () =>
                getHitDicePools(
                    classes,
                    resources
                ),
            [
                classes,
                resources,
            ]
        );


    // ========================================================
    // Vault page lookup
    // ========================================================

    useEffect(() => {

        let cancelled =
            false;

        async function loadPages() {

            // ------------------------------------------------
            // Ancestry
            // ------------------------------------------------

            if (
                overview.ancestry
            ) {

                const resolved =
                    resolveVaultReference(
                        overview.ancestry,
                        vaultIndex,
                        [
                            "md",
                        ]
                    );


                const file =
                    resolved.status ===
                        "resolved"

                        ? resolved.item

                        : undefined;

                if (file) {

                    try {

                        const markdown =
                            await window
                                .gardenOfMars
                                .readFile(
                                    file.path
                                );

                        if (
                            !cancelled
                        ) {

                            setAncestryPage({
                                name:
                                    overview.ancestry,

                                markdown,

                                path:
                                    file.path,
                            });

                        }

                    }

                    catch (error) {

                        console.error(
                            "Failed to load ancestry page",
                            error
                        );

                    }

                }

            }


            // ------------------------------------------------
            // Active ancestry lineages / subraces
            // ------------------------------------------------

            const loadedLineages:
                {
                    name: string;
                    markdown: string;
                    path: string;
                }[] = [];


            for (
                const lineage
                of activeAncestrySources
            ) {
                if (
                    !lineage.item.name
                        .toLowerCase()
                        .endsWith(
                            ".md"
                        )
                ) {
                    continue;
                }

                try {
                    const markdown =
                        await window
                            .gardenOfMars
                            .readFile(
                                lineage.item.path
                            );

                    loadedLineages.push({
                        name:
                            lineage.name,
                        markdown,
                        path:
                            lineage.item.path,
                    });
                }
                catch (error) {
                    console.error(
                        "Failed to load ancestry lineage page",
                        lineage.name,
                        error
                    );
                }
            }


            if (!cancelled) {
                setAncestryLineagePages(
                    loadedLineages
                );
            }


            // ------------------------------------------------
            // Profession
            // ------------------------------------------------

            if (
                overview.profession
            ) {

                const resolved =
                    resolveVaultReference(
                        overview.profession,
                        vaultIndex,
                        [
                            "md",
                        ]
                    );


                const file =
                    resolved.status ===
                        "resolved"

                        ? resolved.item

                        : undefined;

                if (file) {

                    try {

                        const markdown =
                            await window
                                .gardenOfMars
                                .readFile(
                                    file.path
                                );

                        if (
                            !cancelled
                        ) {

                            setProfessionPage({
                                name:
                                    overview.profession,

                                markdown,

                                path:
                                    file.path,
                            });

                        }

                    }

                    catch (error) {

                        console.error(
                            "Failed to load profession page",
                            error
                        );

                    }

                }

            }

        }

        void loadPages();

        return () => {

            cancelled = true;

        };

    }, [
        overview.ancestry,
        overview.profession,
        vaultIndex,
        activeAncestrySources,
    ]);


    // ========================================================
    // Classes
    // ========================================================

    const playerLevel =
        classes.reduce(
            (
                total: number,
                current: PCSClass
            ) =>
                total +
                (
                    current.level ||
                    0
                ),
            0
        );


    let primaryClass:
        PCSClass | null =
        null;

    for (
        const current
        of classes
    ) {

        if (
            !primaryClass ||
            current.level >
            primaryClass.level
        ) {

            primaryClass =
                current;

        }

    }


    // ========================================================
    // Stats
    // ========================================================

    function getModifier(
        score: number
    ): number {

        return Math.floor(
            (
                score -
                10
            ) / 2
        );

    }


    function formatMod(
        mod: number
    ): string {

        if (
            mod >= 0
        ) {

            return `+${mod}`;

        }

        return `${mod}`;

    }


    function getProficiencyBonus(
        level: number
    ): number {

        if (
            level >= 17
        ) {

            return 6;

        }

        if (
            level >= 13
        ) {

            return 5;

        }

        if (
            level >= 9
        ) {

            return 4;

        }

        if (
            level >= 5
        ) {

            return 3;

        }

        return 2;

    }


    const proficiencyBonus =
        getProficiencyBonus(
            primaryClass?.level ??
            1
        );


    // ========================================================
    // Overview updates
    // ========================================================

    function updateOverview(
        key: keyof PCSOverview,
        value: string
    ): void {

        setPCSData(
            (
                previous: PCSData
            ) => ({

                ...previous,

                overview: {

                    ...(previous.overview ??
                        {}),

                    [key]:
                        value,

                },

            })
        );

        setDirty(true);

    }


    // ========================================================
    // Stat updates
    // ========================================================

    function updateStat(
        key: AbilityKey,
        value: number
    ): void {

        setPCSData(
            (
                previous: PCSData
            ) => ({

                ...previous,

                stats: {

                    ...(previous.stats ??
                        {}),

                    [key]:
                        value,

                },

            })
        );

        setDirty(true);

    }


    // ========================================================
    // Class updates
    // ========================================================

    function updateClassName(
        index: number,
        value: string
    ): void {

        setPCSData(
            (
                previous: PCSData
            ) => {

                const currentClasses =
                    previous.classes ??
                    [];

                const updated =
                    [...currentClasses];

                if (
                    !updated[index]
                ) {

                    return previous;

                }

                updated[index] = {

                    ...updated[index],

                    name:
                        value,

                };

                return {

                    ...previous,

                    classes:
                        updated,

                };

            }
        );

        setDirty(true);

    }


    function updateClassLevel(
        index: number,
        value: number
    ): void {

        const clamped =
            Math.max(
                1,
                Math.min(
                    20,
                    value
                )
            );

        setPCSData(
            (
                previous: PCSData
            ) => {

                const currentClasses =
                    previous.classes ??
                    [];

                const updated =
                    [...currentClasses];

                if (
                    !updated[index]
                ) {

                    return previous;

                }

                updated[index] = {

                    ...updated[index],

                    level:
                        clamped,

                };

                return {

                    ...previous,

                    classes:
                        updated,

                };

            }
        );

        setDirty(true);

    }


    function addClass(): void {

        setPCSData(
            (
                previous: PCSData
            ) => ({

                ...previous,

                classes: [

                    ...(previous.classes ??
                        []),

                    {

                        name: "",

                        level: 1,

                    },

                ],

            })
        );

        setDirty(true);

    }


    function removeClass(
        index: number
    ): void {

        setPCSData(
            (
                previous: PCSData
            ) => ({

                ...previous,

                classes:
                    (
                        previous.classes ??
                        []
                    ).filter(
                        (
                            _class: PCSClass,
                            classIndex: number
                        ) =>
                            classIndex !==
                            index
                    ),

            })
        );

        setDirty(true);

    }


    // ========================================================
    // Resource updates
    // ========================================================

    function updateResource(
        key: string,
        value: number
    ): void {

        setPCSData(
            (
                previous: PCSData
            ) => ({

                ...previous,

                resources: {

                    ...(previous.resources ??
                        {}),

                    [key]:
                        value,

                },

            })
        );

        setDirty(true);

    }


    function commitResource(
        id: string,
        amount: number
    ): void {

        const calculatedResource =
            characterResources.find(
                resource =>
                    resource.id ===
                    id
            );


        const current =
            resources[id] ??
            calculatedResource?.current ??
            0;


        const maximum =
            calculatedResource?.maximum;


        const next =
            Math.max(
                0,
                current +
                amount
            );


        updateResource(
            id,
            maximum ===
                undefined

                ? next

                : Math.min(
                    maximum,
                    next
                )
        );

    }


    // ========================================================
    // Rest System
    // ========================================================

    function takeRest(
        restType:
            RestType
    ): void {

        setPCSData(
            (
                previous:
                    PCSData
            ) => {

                const rested = {
                    ...previous,

                    resources:
                        applyRestToResources(
                            previous,
                            restType
                        ),
                } as PCSData;


                return restType ===
                    "long"
                    ? resetHighLevelCasts(
                        rested
                    ) as PCSData
                    : rested;

            }
        );


        setDirty(
            true
        );

    }


    async function spendHitDie(
        pool:
            HitDiePool
    ): Promise<void> {

        if (
            pool.current <=
            0
        ) {

            return;

        }


        const hpResource =
            characterResources.find(
                resource =>
                    resource.id ===
                    "hp"
            );


        if (!hpResource) {

            return;

        }


        const result =
            await roll({

                dice:
                    `d${pool.die}`,

                modifierExpression:
                    "CON",

                mode:
                    "normal",

                pcName:
                    pcsName,

                pcPath:
                    filePath ??
                    undefined,

                pcData:
                    pcsData,

                label:
                    `${pool.className} Hit Die`,

            });


        const healing =
            Math.max(
                0,
                result.total
            );


        setPCSData(
            (
                previous:
                    PCSData
            ) => {

                const previousResources =
                    previous.resources ??
                    {};


                const currentHP =
                    previousResources.hp ??
                    hpResource.current;


                return {

                    ...previous,

                    resources: {

                        ...previousResources,

                        [pool.id]:
                            Math.max(
                                0,
                                pool.current -
                                1
                            ),

                        hp:
                            Math.min(
                                hpResource.maximum,
                                currentHP +
                                healing
                            ),

                    },

                };

            }
        );


        setDirty(
            true
        );

    }


    // ========================================================
    // Skill updates
    // ========================================================

    function updateSkill(
        skill: string,
        proficiency: SkillProficiency
    ): void {

        setPCSData(
            (
                previous: PCSData
            ) => ({

                ...previous,

                skills: {

                    ...(previous.skills ??
                        {}),

                    [skill]: {

                        proficiency,

                    },

                },

            })
        );

        setDirty(true);

    }


    // ========================================================
    // Skill definitions
    // ========================================================

    const skillGroups:
        Record<
            AbilityKey,
            SkillDefinition[]
        > = {

        str: [

            {
                key:
                    "strSave",

                label:
                    "Saving Throw",
            },

            {
                key:
                    "athletics",

                label:
                    "Athletics",
            },

            {
                key:
                    "carryCapacity",

                label:
                    "Carry Capacity",
            },

            {
                key:
                    "push",

                label:
                    "Push",
            },

            {
                key:
                    "drag",

                label:
                    "Drag",
            },

            {
                key:
                    "lift",

                label:
                    "Lift",
            },

            {
                key:
                    "highJump",

                label:
                    "High Jump",
            },

            {
                key:
                    "longJump",

                label:
                    "Long Jump",
            },

        ],

        dex: [

            {
                key:
                    "dexSave",

                label:
                    "Saving Throw",
            },

            {
                key:
                    "acrobatics",

                label:
                    "Acrobatics",
            },

            {
                key:
                    "initiative",

                label:
                    "Initiative",
            },

            {
                key:
                    "movementSpeed",

                label:
                    "Movement Speed",
            },

            {
                key:
                    "sleightOfHand",

                label:
                    "Sleight of Hand",
            },

            {
                key:
                    "stealth",

                label:
                    "Stealth",
            },

        ],

        con: [

            {
                key:
                    "conSave",

                label:
                    "Saving Throw",
            },

            {
                key:
                    "maxHp",

                label:
                    "Maximum HP",
            },

            {
                key:
                    "damageReduction",

                label:
                    "Damage Reduction",
            },

        ],

        int: [

            {
                key:
                    "intSave",

                label:
                    "Saving Throw",
            },

            {
                key:
                    "arcana",

                label:
                    "Arcana",
            },

            {
                key:
                    "history",

                label:
                    "History",
            },

            {
                key:
                    "investigation",

                label:
                    "Investigation",
            },

            {
                key:
                    "nature",

                label:
                    "Nature",
            },

            {
                key:
                    "religion",

                label:
                    "Religion",
            },

        ],

        wis: [

            {
                key:
                    "wisSave",

                label:
                    "Saving Throw",
            },

            {
                key:
                    "animalHandling",

                label:
                    "Animal Handling",
            },

            {
                key:
                    "insight",

                label:
                    "Insight",
            },

            {
                key:
                    "medicine",

                label:
                    "Medicine",
            },

            {
                key:
                    "perception",

                label:
                    "Perception",
            },

            {
                key:
                    "survival",

                label:
                    "Survival",
            },

        ],

        cha: [

            {
                key:
                    "chaSave",

                label:
                    "Saving Throw",
            },

            {
                key:
                    "deception",

                label:
                    "Deception",
            },

            {
                key:
                    "intimidation",

                label:
                    "Intimidation",
            },

            {
                key:
                    "performance",

                label:
                    "Performance",
            },

            {
                key:
                    "persuasion",

                label:
                    "Persuasion",
            },

        ],

    };


    const abilityNames:
        Record<
            AbilityKey,
            string
        > = {

        str: "STR",

        dex: "DEX",

        con: "CON",

        int: "INT",

        wis: "WIS",

        cha: "CHA",

    };


    // ========================================================
    // Skill calculations
    // ========================================================

    function getSkillModifier(
        abilityScore: number,
        proficiency: SkillProficiency
    ): number {

        const abilityMod =
            getModifier(
                abilityScore
            );

        switch (
            proficiency
        ) {

            case "half":

                return (
                    abilityMod +
                    Math.floor(
                        proficiencyBonus /
                        2
                    )
                );

            case "proficient":

                return (
                    abilityMod +
                    proficiencyBonus
                );

            case "expertise":

                return (
                    abilityMod +
                    proficiencyBonus *
                    2
                );

            default:

                return abilityMod;

        }

    }


    function getSkillEffect(
        skillKey: string,
        modifier: number
    ): string | null {

        const primaryLevel =
            primaryClass?.level ??
            1;

        switch (
            skillKey
        ) {

            case "maxHp":

                return `+${
                    modifier *
                    primaryLevel
                } HP`;

            case "damageReduction":

                return `+${
                    modifier
                } DR`;

            case "carryCapacity":

                return `+${
                    modifier *
                    30
                } lbs`;

            case "push":

                return `+${
                    modifier *
                    60
                } lbs`;

            case "drag":

                return `+${
                    modifier *
                    60
                } lbs`;

            case "lift":

                return `+${
                    modifier *
                    60
                } lbs`;

            case "highJump":

                return `+${
                    modifier *
                    2
                } ft`;

            case "longJump":

                return `+${
                    modifier *
                    4
                } ft`;

            case "movementSpeed":

                return `+${
                    modifier *
                    5
                } ft`;

            default:

                return null;

        }

    }


    // ========================================================
    // Load class features
    // ========================================================

    useEffect(() => {

        let cancelled =
            false;

        async function loadFeatures() {

            if (
                classes.length ===
                0
            ) {

                if (
                    !cancelled
                ) {

                    setUnlockedFeatures(
                        []
                    );

                }

                return;

            }

            const allFeatures:
                LoadedClassFeatures[] =
                [];

            for (
                const cls
                of classes
            ) {

                if (
                    !cls.name
                ) {

                    continue;

                }

                const classPath =
                    `Player Options/Classes/${cls.name}/${cls.name}.md`;

                try {

                    const markdown =
                        await window
                            .gardenOfMars
                            .findVaultFile(
                                classPath
                            );

                    if (
                        !markdown
                    ) {

                        continue;

                    }

                    const setupMarkdown =
                        getClassSetupMarkdown(
                            markdown,
                            cls.name
                        );


                    const unlocked =
                        parseUnlockedClassFeatures(
                            markdown,
                            cls.name,
                            cls.level
                        );


                    allFeatures.push({

                        className:
                            cls.name,

                        level:
                            cls.level,

                        sourcePath:
                            classPath,

                        setupMarkdown,

                        features:
                            unlocked,

                    });


                    /*
                     * A persistent vault-backed class choice (subclass,
                     * tradition, domain, oath, etc.) is a live source.
                     *
                     * If the selected page lives in this class's
                     * Subclass folder, load its level-gated markers with
                     * the parent class's level.
                     */
                    const selectedSubclassItems =
                        getActiveTagChoices(
                            pcsData
                        )
                            .filter(
                                choice =>
                                    choice.modifier ===
                                        "choice" &&
                                    sourceMatchesClass(
                                        choice.source,
                                        cls.name
                                    )
                            )
                            .flatMap(
                                choice =>
                                    choice.values
                            )
                            .map(
                                value =>
                                    resolveVaultReference(
                                        value,
                                        vaultIndex,
                                        [
                                            "md",
                                        ]
                                    )
                            )
                            .filter(
                                resolution =>
                                    resolution.status ===
                                        "resolved" &&
                                    resolution.item &&
                                    isSubclassPathForClass(
                                        resolution.item.path,
                                        cls.name
                                    )
                            );


                    const seenSubclassPaths =
                        new Set<string>();


                    for (
                        const resolution
                        of selectedSubclassItems
                    ) {

                        const item =
                            resolution.item!;


                        const relativePath =
                            vaultRelativePlayerOptionsPath(
                                item.path
                            );


                        const key =
                            relativePath
                                .replace(
                                    /\\/g,
                                    "/"
                                )
                                .toLowerCase();


                        if (
                            seenSubclassPaths.has(
                                key
                            )
                        ) {

                            continue;

                        }


                        seenSubclassPaths.add(
                            key
                        );


                        const subclassMarkdown =
                            await window
                                .gardenOfMars
                                .findVaultFile(
                                    relativePath
                                );


                        if (
                            !subclassMarkdown
                        ) {

                            continue;

                        }


                        const subclassFeatures =
                            parseUnlockedClassFeatures(
                                subclassMarkdown,
                                cls.name,
                                cls.level
                            );


                        const subclassSetup =
                            getClassSetupMarkdown(
                                subclassMarkdown,
                                cls.name
                            );


                        allFeatures.push({
                            className:
                                `${
                                    cls.name
                                } — ${
                                    displayReferenceName(
                                        item.name
                                    )
                                }`,

                            level:
                                cls.level,

                            sourcePath:
                                relativePath,

                            setupMarkdown:
                                subclassSetup,

                            features:
                                subclassFeatures,
                        });

                    }

                }

                catch (error) {

                    console.error(
                        "Failed to load class",
                        cls.name,
                        error
                    );

                }

            }

            if (
                !cancelled
            ) {

                setUnlockedFeatures(
                    allFeatures
                );

            }

        }

        void loadFeatures();

        return () => {

            cancelled = true;

        };

    }, [
        classes,
        pcsData,
        vaultIndex,
    ]);


    // ========================================================
    // Build YAML
    // ========================================================

    const buildPCSContent =
    useCallback(
        (): string => {

            const yamlSection =
                yaml.dump(
                    pcsData
                );

            return (
                "---\n" +
                yamlSection +
                "---\n\n" +
                notesText
            );

        },
        [
            pcsData,
            notesText,
        ]
    );


    // ========================================================
    // Autosave
    // ========================================================

    useEffect(() => {

        if (
            !dirty ||
            !filePath
        ) {

            return;

        }

        const timer =
            window.setTimeout(
                async () => {

                    const newContent =
                        buildPCSContent();

                    try {

                        await window
                            .gardenOfMars
                            .saveFile(
                                filePath,
                                newContent
                            );

                        onSave?.(
                            newContent
                        );

                        setDirty(
                            false
                        );

                    }

                    catch (error) {

                        console.error(
                            "Failed to save PCS",
                            error
                        );

                    }

                },
                500
            );

        return () => {

            window.clearTimeout(
                timer
            );

        };

    }, [
    dirty,
    filePath,
    onSave,
    buildPCSContent,
]);


    // ========================================================
    // Combat Movement
    // ========================================================

    const movementProficiency =
        applyGrantedProficiency(
            pcsData,
            "Movement Speed",
            applyGrantedProficiency(
                pcsData,
                "movementSpeed",
                skills.movementSpeed
                    ?.proficiency ??
                "none"
            )
        ) as SkillProficiency;


    const turnMovementSpeed =
        Math.max(
            0,
            getMovementSpeed(
                pcsData,
                "walk",
                30
            ) +
            getSkillModifier(
                effectiveStats.dex ??
                    10,
                movementProficiency
            ) *
            5
        );


    const characterTraitSummary =
        useMemo(
            () =>
                getCharacterTraitSummary(
                    pcsData
                ),
            [
                pcsData,
            ]
        );


    const hpResource =
        characterResources.find(
            resource =>
                resource.id ===
                "hp"
        ) ??
        null;


    const baseArmorClass =
        characterTraitSummary
            .armorClassBases
            .map(
                option =>
                    option.value
            )
            .filter(
                (
                    value
                ): value is number =>
                    value !==
                    null
            )
            .reduce(
                (
                    highest,
                    value
                ) =>
                    Math.max(
                        highest,
                        value
                    ),
                0
            ) ||
        null;


    const initiativeProficiency =
        applyGrantedProficiency(
            pcsData,
            "Initiative",
            applyGrantedProficiency(
                pcsData,
                "initiative",
                skills.initiative
                    ?.proficiency ??
                "none"
            )
        ) as SkillProficiency;


    const initiativeBonus =
        getSkillModifier(
            effectiveStats.dex ??
                10,
            initiativeProficiency
        ) +
        getNamedRollBonus(
            pcsData,
            [
                "Initiative",
                "initiative",
            ]
        );


    // ========================================================
    // Sync Live PCS Resources Into Combat
    // ========================================================

    useEffect(() => {

        if (!filePath) {

            return;

        }


        syncPCSResources(
            filePath,
            {
                hp:
                    resources.hp ??
                    0,

                sp:
                    resources.spellPoints ??
                    0,

                movementSpeed:
                    turnMovementSpeed,
            }
        );

    }, [
        filePath,
        resources.hp,
        resources.spellPoints,
        syncPCSResources,
        turnMovementSpeed,
    ]);


    // ========================================================
    // Render
    // ========================================================

    return (

        <TagPCSProvider
            value={{
                pcPath:
                    filePath,

                pcName:
                    pcsName,

                pcData:
                    pcsData,

                commitPCSData:
                    (
                        nextData
                    ) => {

                        setPCSData(
                            nextData as PCSData
                        );

                        setDirty(
                            true
                        );

                    },
            }}
        >

        <div className="pcs-sheet">

            {/* ================================================= */}
            {/* Overview */}
            {/* ================================================= */}

            <section className="pcs-card pcs-overview-card">

                {
                    editMode
                        ? (

                            <input
                                value={
                                    overview.name ??
                                    ""
                                }
                                onChange={
                                    (
                                        event
                                    ) =>
                                        updateOverview(
                                            "name",
                                            event.target.value
                                        )
                                }
                                placeholder="Character Name"
                            />

                        )
                        : (

                            <h2 className="pcs-name">
                                {
                                    overview.name ||
                                    "Unnamed Character"
                                }
                            </h2>

                        )
                }


                <p>

                    <strong>
                        Player Level:
                    </strong>

                    {" "}

                    {
                        playerLevel
                    }

                </p>


                {
                    primaryClass && (

                        <p>

                            <strong>
                                Primary Class:
                            </strong>

                            {" "}

                            {
                                primaryClass.name ||
                                "Unnamed Class"
                            }

                            {" "}

                            (
                            Lvl{" "}
                            {
                                primaryClass.level
                            }
                            )

                        </p>

                    )
                }


                {
                    editMode
                        ? (

                            <>

                                <div>

                                    <label>
                                        Ancestry
                                    </label>

                                    <select
                                        value={
                                            overview.ancestry ??
                                            ""
                                        }
                                        onChange={
                                            (
                                                event
                                            ) =>
                                                updateOverview(
                                                    "ancestry",
                                                    event.target.value
                                                )
                                        }
                                    >
                                        <option value="">
                                            Choose ancestry...
                                        </option>

                                        {
                                            overview.ancestry &&
                                            !ancestryOptions.some(
                                                option =>
                                                    option.name ===
                                                    overview.ancestry
                                            ) && (
                                                <option
                                                    value={
                                                        overview.ancestry
                                                    }
                                                >
                                                    {overview.ancestry}
                                                </option>
                                            )
                                        }

                                        {
                                            ancestryOptions.map(
                                                option => (
                                                    <option
                                                        key={
                                                            option.path
                                                        }
                                                        value={
                                                            option.name
                                                        }
                                                    >
                                                        {option.name}
                                                    </option>
                                                )
                                            )
                                        }
                                    </select>

                                </div>


                                <div>

                                    <label>
                                        Profession
                                    </label>

                                    <input
                                        value={
                                            overview.profession ??
                                            ""
                                        }
                                        onChange={
                                            (
                                                event
                                            ) =>
                                                updateOverview(
                                                    "profession",
                                                    event.target.value
                                                )
                                        }
                                    />

                                </div>


                                <div>

                                    <label>
                                        Age
                                    </label>

                                    <input
                                        value={
                                            overview.age ??
                                            ""
                                        }
                                        onChange={
                                            (
                                                event
                                            ) =>
                                                updateOverview(
                                                    "age",
                                                    event.target.value
                                                )
                                        }
                                    />

                                </div>

                            </>

                        )
                        : (

                            <>

                                <p>

                                    <strong>
                                        Ancestry:
                                    </strong>

                                    {" "}

                                    {
                                        overview.ancestry ||
                                        "-"
                                    }

                                    {
                                        activeAncestrySources.length >
                                            0
                                            ? ` — ${
                                                activeAncestrySources
                                                    .map(
                                                        source =>
                                                            source.name
                                                    )
                                                    .join(
                                                        " — "
                                                    )
                                            }`
                                            : ""
                                    }

                                </p>


                                <p>

                                    <strong>
                                        Profession:
                                    </strong>

                                    {" "}

                                    {
                                        overview.profession ||
                                        "-"
                                    }

                                </p>


                                <p>

                                    <strong>
                                        Age:
                                    </strong>

                                    {" "}

                                    {
                                        overview.age ??
                                        "-"
                                    }

                                </p>

                            </>

                        )
                }

            </section>


            <div className="pcs-turn-tracker-row">
            <TurnTracker
                pcPath={
                    filePath
                }
            />
            </div>


            <section
                className="pcs-vitals-strip"
                aria-label="Character quick reference"
            >
                <div className="pcs-vital pcs-vital-ac">
                    <span>Base AC</span>
                    <strong>
                        {
                            baseArmorClass ??
                            "—"
                        }
                    </strong>
                    <small>
                        {
                            characterTraitSummary
                                .armorClassBases[
                                    0
                                ]?.formula ??
                            "No source formula"
                        }
                    </small>
                </div>


                <div className="pcs-vital">
                    <span>Initiative</span>
                    <strong>
                        {
                            formatMod(
                                initiativeBonus
                            )
                        }
                    </strong>
                    <small>DEX-based</small>
                </div>


                <div className="pcs-vital">
                    <span>Speed</span>
                    <strong>
                        {turnMovementSpeed}
                    </strong>
                    <small>ft / turn</small>
                </div>


                <div className="pcs-vital pcs-vital-hp">
                    <span>Hit Points</span>
                    <strong>
                        {
                            hpResource
                                ? `${
                                    hpResource.current
                                }/${
                                    hpResource.maximum
                                }`
                                : "—"
                        }
                    </strong>
                    <small>
                        {
                            resources.tempHp
                                ? `+${resources.tempHp} temp`
                                : "Current / Max"
                        }
                    </small>
                </div>


                <div className="pcs-vital">
                    <span>Proficiency</span>
                    <strong>
                        +{proficiencyBonus}
                    </strong>
                    <small>
                        Level {playerLevel}
                    </small>
                </div>
            </section>


            <div className="pcs-ability-band">
            {/* ================================================= */}
            {/* Stats */}
            {/* ================================================= */}

            <CollapsibleSection
                title="Ability Scores"
                defaultOpen={true}
            >

                <div className="stats-grid">

                    {
                        (
                            [
                                [
                                    "str",
                                    "STR",
                                ],
                                [
                                    "dex",
                                    "DEX",
                                ],
                                [
                                    "con",
                                    "CON",
                                ],
                                [
                                    "int",
                                    "INT",
                                ],
                                [
                                    "wis",
                                    "WIS",
                                ],
                                [
                                    "cha",
                                    "CHA",
                                ],
                            ] as Array<
                                [
                                    AbilityKey,
                                    string
                                ]
                            >
                        ).map(
                            (
                                [
                                    key,
                                    label,
                                ]
                            ) => (

                                <div
                                    key={
                                        key
                                    }
                                    className="stat-card"
                                >

                                    <strong>
                                        {
                                            label
                                        }
                                    </strong>


                                    <div>

                                        {
                                            editMode
                                                ? (

                                                    <input
                                                        type="number"
                                                        value={
                                                            stats[key] ??
                                                            10
                                                        }
                                                        onChange={
                                                            (
                                                                event
                                                            ) =>
                                                                updateStat(
                                                                    key,
                                                                    Number(
                                                                        event.target.value
                                                                    )
                                                                )
                                                        }
                                                    />

                                                )
                                                : (

                                                    <div
                                                        className="pcs-stat-readout"
                                                    >
                                                        <span
                                                            className="pcs-stat-modifier"
                                                        >
                                                            {
                                                                formatMod(
                                                                    getModifier(
                                                                        stats[key] ??
                                                                        10
                                                                    )
                                                                )
                                                            }
                                                        </span>

                                                        <span
                                                            className="pcs-stat-score"
                                                        >
                                                            {
                                                                stats[key] ??
                                                                10
                                                            }
                                                        </span>
                                                    </div>

                                                )
                                        }

                                    </div>

                                </div>

                            )
                        )
                    }

                </div>


                <div className="proficiency-bonus">

                    <span>
                        Proficiency Bonus
                    </span>

                    <strong>
                        +{
                            proficiencyBonus
                        }
                    </strong>

                </div>

            </CollapsibleSection>


            </div>

            <div className="pcs-play-grid">

                <main className="pcs-play-main">
            {/* ================================================= */}
            {/* Skills */}
            {/* ================================================= */}

            <CollapsibleSection
                title="Skills & Saves"
                defaultOpen={true}
            >

                <div
                    className="pcs-skill-groups"
                >

                {
                    (
                        Object.entries(
                            skillGroups
                        ) as Array<
                            [
                                AbilityKey,
                                SkillDefinition[]
                            ]
                        >
                    ).map(
                        (
                            [
                                ability,
                                groupSkills,
                            ]
                        ) => (

                            <div
                                key={
                                    ability
                                }
                                className="pcs-skill-group"
                            >

                                <h4>
                                    {
                                        abilityNames[
                                            ability
                                        ]
                                    }
                                </h4>


                                {
                                    groupSkills.map(
                                        (
                                            skill:
                                                SkillDefinition
                                        ) => {

                                            const baseProficiency =
                                                skills[
                                                    skill.key
                                                ]?.proficiency ??
                                                "none";

                                            const proficiency =
                                                applyGrantedProficiency(
                                                    pcsData,
                                                    skill.label,
                                                    applyGrantedProficiency(
                                                        pcsData,
                                                        skill.key,
                                                        baseProficiency
                                                    )
                                                ) as SkillProficiency;

                                            const score =
                                                effectiveStats[
                                                    ability
                                                ] ??
                                                10;


                                            const sourceBonus =
                                                getNamedRollBonus(
                                                    pcsData,
                                                    [
                                                        skill.label ===
                                                            "Saving Throw"

                                                            ? `${
                                                                abilityNames[
                                                                    ability
                                                                ]
                                                            } Saving Throw`

                                                            : skill.label,

                                                        skill.key,
                                                    ]
                                                );


                                            const modifier =
                                                getSkillModifier(
                                                    score,
                                                    proficiency
                                                ) +
                                                sourceBonus;

                                            const effect =
                                                getSkillEffect(
                                                    skill.key,
                                                    modifier
                                                );


                                            return (

                                                <div
                                                    key={
                                                        skill.key
                                                    }
                                                    className={
                                                        `pcs-skill-row pcs-skill-${proficiency}`
                                                    }
                                                >

                                                    {
                                                        editMode
                                                            ? (

                                                                <>

                                                                    <span>
                                                                        {
                                                                            skill.label
                                                                        }
                                                                    </span>

                                                                    {" "}

                                                                    <select
                                                                        value={
                                                                            proficiency
                                                                        }
                                                                        onChange={
                                                                            (
                                                                                event
                                                                            ) =>
                                                                                updateSkill(
                                                                                    skill.key,
                                                                                    event.target.value as SkillProficiency
                                                                                )
                                                                        }
                                                                    >

                                                                        <option value="none">
                                                                            None
                                                                        </option>

                                                                        <option value="half">
                                                                            Half
                                                                        </option>

                                                                        <option value="proficient">
                                                                            Proficient
                                                                        </option>

                                                                        <option value="expertise">
                                                                            Expertise
                                                                        </option>

                                                                    </select>

                                                                </>

                                                            )
                                                            : (

                                                                <>

                                                                    <>
    <span>
        {
            skill.label
        }

        {" ("}

        {
            ability.toUpperCase()
        }

        {") : "}

        {
            formatMod(
                modifier
            )
        }

        {
            effect && (
                <>
                    {" "}
                    (
                    {
                        effect
                    }
                    )
                </>
            )
        }
    </span>

   <button
    type="button"
    className="pcs-skill-roll-button"
    onClick={() => {

        const rollLabel =
            skill.label ===
            "Saving Throw"

                ? `${
                    abilityNames[
                        ability
                    ]
                } Saving Throw`

                : skill.label ===
                    "Initiative"

                ? "Initiative"

                : `${
                    skill.label
                } Check`;


        openRollWindow({

            dice:
                "1d20",

            modifier,

            mode:
                "normal",

            purpose:
                skill.key ===
                    "initiative"

                    ? "initiative"

                    : "generic",

            movementSpeed:
                skill.key ===
                    "initiative"

                    ? turnMovementSpeed

                    : undefined,

            pcName:
                pcsName,

            pcPath:
                filePath ??
                undefined,

            /*
             * Give the roller the live PCS state so expressions
             * such as STR or PB resolve immediately even if an
             * autosave has not happened yet.
             */
            pcData:
                pcsData,

            skill:
                skill.key,

            label:
                rollLabel,

        });

    }}
>
    🎲 Roll
</button>
</></>

                                                            )
                                                    }

                                                </div>

                                            );

                                        }
                                    )
                                }

                            </div>

                        )
                    )
                }

                </div>

            </CollapsibleSection>


                </main>

                <aside className="pcs-play-sidebar">
            {/* ================================================= */}
            {/* Resources */}
            {/* ================================================= */}

            <CollapsibleSection
                title="Health & Resources"
                defaultOpen={true}
            >

                <PCSRestControls
                    pcsData={
                        pcsData
                    }
                    onRest={
                        takeRest
                    }
                />

                <PCSResources
                    resources={
                        characterResources
                    }
                    commitResource={
                        commitResource
                    }
                />

            </CollapsibleSection>


            {/* ================================================= */}
            {/* Active Effects */}
            {/* ================================================= */}

            <CollapsibleSection
                title="Active Effects"
                defaultOpen={false}
            >
                <PCSActiveStates
                    pcsData={pcsData}
                />
            </CollapsibleSection>


            {/* ================================================= */}
            {/* Traits & Defenses */}
            {/* ================================================= */}

            <CollapsibleSection
                title="Traits & Defenses"
                defaultOpen={true}
            >
                <PCSCharacterTraits
                    pcsData={pcsData}
                />
            </CollapsibleSection>


            {/* ================================================= */}
            {/* Hit Dice */}
            {/* ================================================= */}

            <CollapsibleSection
                title="Hit Dice"
                defaultOpen={false}
            >

                <PCSHitDice
                    pools={
                        hitDicePools
                    }
                    onSpend={
                        spendHitDie
                    }
                />

            </CollapsibleSection>


                </aside>

            </div>

            <div className="pcs-spellcasting-section pcs-deferred-section">
                <CollapsibleSection
                    title="Spellcasting"
                    defaultOpen={false}
                >
                    <PCSSpellbook
                        pcsData={pcsData}
                        vault={vaultIndex}
                        filePath={filePath}
                        pcName={pcsName}
                        followThread={followThread}
                        commitPCSData={
                            nextData => {
                                setPCSData(
                                    nextData as PCSData
                                );

                                setDirty(
                                    true
                                );
                            }
                        }
                    />
                </CollapsibleSection>
            </div>


            <div className="pcs-section-kicker">
                Features & Character Options
            </div>

            <div className="pcs-deferred-section">
            {/* ================================================= */}
            {/* Class Features */}
            {/* ================================================= */}

            <CollapsibleSection
                title="Features & Traits"
                defaultOpen={false}
            >

                {
                    unlockedFeatures.map(
                        (
                            classData:
                                LoadedClassFeatures
                        ) => (

                            <CollapsibleSection
                                key={
                                    classData.className
                                }
                                title={
                                    `${classData.className} (Lv ${classData.level})`
                                }
                                defaultOpen={false}
                            >

                                {
                                    classData
                                        .setupMarkdown
                                        .trim() && (

                                        <CollapsibleSection
                                            title="Class Setup"
                                            defaultOpen={false}
                                        >

                                            <MarkdownRenderer
                                                content={
                                                    classData.setupMarkdown
                                                }
                                                followThread={
                                                    followThread
                                                }
                                                sourcePath={
                                                    classData.sourcePath
                                                }
                                            />

                                        </CollapsibleSection>

                                    )
                                }


                                {
                                    classData.features.length ===
                                        0 && (

                                        <p
                                            style={{
                                                opacity:
                                                    0.7,
                                            }}
                                        >
                                            No level-gated class features were parsed from this class page.
                                        </p>

                                    )
                                }


                                {
                                    classData.features.map(
                                        (
                                            feature:
                                                UnlockedFeature,
                                            featureIndex:
                                                number
                                        ) => (

                                            <CollapsibleSection
                                                key={
                                                    `${classData.className}-${featureIndex}`
                                                }
                                                title={
                                                    <MarkdownRenderer
                                                        content={
                                                            feature.name
                                                        }
                                                        followThread={
                                                            followThread
                                                        }
                                                        sourcePath={
                                                            classData.sourcePath
                                                        }
                                                    />
                                                }
                                                defaultOpen={false}
                                            >

                                                <MarkdownRenderer
                                                    content={
                                                        feature.body
                                                    }
                                                    followThread={
                                                        followThread
                                                    }
                                                    sourcePath={
                                                        classData.sourcePath
                                                    }
                                                />

                                            </CollapsibleSection>

                                        )
                                    )
                                }

                            </CollapsibleSection>

                        )
                    )
                }

            </CollapsibleSection>


            </div>

            <div className="pcs-section-kicker">
                Character Build & Reference
            </div>

            <div className="pcs-build-grid pcs-deferred-section">
            {/* ================================================= */}
            {/* Classes */}
            {/* ================================================= */}

            <CollapsibleSection
                title="Class & Levels"
            >

                {
                    editMode
                        ? (

                            <>

                                {
                                    classes.map(
                                        (
                                            cls:
                                                PCSClass,
                                            index:
                                                number
                                        ) => (

                                            <div
                                                key={
                                                    index
                                                }
                                                style={{
                                                    display:
                                                        "flex",

                                                    gap:
                                                        "10px",

                                                    marginBottom:
                                                        "8px",
                                                }}
                                            >

                                                <input
                                                    value={
                                                        cls.name
                                                    }
                                                    placeholder="Class"
                                                    onChange={
                                                        (
                                                            event
                                                        ) =>
                                                            updateClassName(
                                                                index,
                                                                event.target.value
                                                            )
                                                    }
                                                />


                                                <input
                                                    type="number"
                                                    min={1}
                                                    max={20}
                                                    value={
                                                        cls.level ||
                                                        1
                                                    }
                                                    onChange={
                                                        (
                                                            event
                                                        ) =>
                                                            updateClassLevel(
                                                                index,
                                                                Number(
                                                                    event.target.value
                                                                )
                                                            )
                                                    }
                                                />


                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        removeClass(
                                                            index
                                                        )
                                                    }
                                                >
                                                    ✖
                                                </button>

                                            </div>

                                        )
                                    )
                                }


                                <button
                                    type="button"
                                    onClick={
                                        addClass
                                    }
                                >
                                    + Add Class
                                </button>

                            </>

                        )
                        : (

                            classes.map(
                                (
                                    cls:
                                        PCSClass,
                                    index:
                                        number
                                ) => (

                                    <div
                                        key={
                                            index
                                        }
                                    >

                                        {
                                            cls.name ||
                                            "Unnamed Class"
                                        }

                                        {" "}

                                        (
                                        Lvl{" "}
                                        {
                                            cls.level
                                        }
                                        )

                                        {
                                            activeSubclassSources
                                                .filter(
                                                    source =>
                                                        source.className ===
                                                        cls.name
                                                )
                                                .map(
                                                    source =>
                                                        ` — ${source.name}`
                                                )
                                                .join(
                                                    ""
                                                )
                                        }

                                    </div>

                                )
                            )

                        )
                }

            </CollapsibleSection>


            {/* ================================================= */}
            {/* Source-Based Choices */}
            {/* ================================================= */}

            <CollapsibleSection
                title="Build Choices & Proficiencies"
                defaultOpen={false}
            >
                <PCSTagChoices
                    pcsData={pcsData}
                />
            </CollapsibleSection>


            {/* ================================================= */}
            {/* Ancestry / Lineage */}
            {/* ================================================= */}

            <CollapsibleSection
                title="Ancestry & Lineage"
                defaultOpen={false}
            >

                <div className="pcs-ancestry-summary">

                    <div className="pcs-ancestry-reference">
                        <span className="pcs-reference-eyebrow">
                            Ancestry
                        </span>

                        <strong>
                            {
                                overview.ancestry ||
                                "Not selected"
                            }
                        </strong>

                        {
                            ancestrySummary && (
                                <p>
                                    {ancestrySummary}
                                </p>
                            )
                        }

                        {
                            ancestryPage && (
                                <button
                                    type="button"
                                    className="pcs-reference-button"
                                    onClick={() =>
                                        followThread(
                                            ancestryPage.path
                                        )
                                    }
                                >
                                    Open ancestry reference
                                </button>
                            )
                        }
                    </div>


                    <div className="pcs-lineage-reference">
                        <span className="pcs-reference-eyebrow">
                            Active Lineage
                        </span>

                        <strong>
                            {
                                primaryLineageSource
                                    ?.name ??
                                "Choose a lineage"
                            }
                        </strong>

                        <div className="pcs-lineage-path">
                            {
                                [
                                    overview.ancestry,
                                    ...activeAncestrySources.map(
                                        source =>
                                            source.name
                                    ),
                                ]
                                    .filter(
                                        Boolean
                                    )
                                    .join(
                                        "  ›  "
                                    ) ||
                                "No ancestry path selected"
                            }
                        </div>

                        <small>
                            The deepest selected lineage is the normal ancestry mechanical source.
                        </small>
                    </div>

                </div>


                {
                    (
                        ancestryRootSetupMarkdown ||
                        lineageSetupPages.length >
                            0
                    ) && (
                        <section className="pcs-lineage-setup">

                            <h4>
                                Lineage Selection & Shared Traits
                            </h4>

                            {
                                ancestryRootSetupMarkdown && (
                                    <MarkdownRenderer
                                        content={
                                            ancestryRootSetupMarkdown
                                        }
                                        followThread={
                                            followThread
                                        }
                                        sourcePath={
                                            ancestryPage
                                                ?.path
                                        }
                                    />
                                )
                            }

                            {
                                lineageSetupPages.map(
                                    lineage => (
                                        <div
                                            key={
                                                lineage.path
                                            }
                                            className="pcs-lineage-step"
                                        >
                                            <span>
                                                {
                                                    lineage.name
                                                }
                                            </span>

                                            <MarkdownRenderer
                                                content={
                                                    lineage.setupMarkdown
                                                }
                                                followThread={
                                                    followThread
                                                }
                                                sourcePath={
                                                    lineage.path
                                                }
                                            />
                                        </div>
                                    )
                                )
                            }

                        </section>
                    )
                }


                {
                    primaryLineagePage &&
                    !primaryLineageHasChildren && (
                        <CollapsibleSection
                            title={
                                `Lineage Rules — ${
                                    primaryLineagePage.name
                                }`
                            }
                            defaultOpen={false}
                        >
                            <MarkdownRenderer
                                content={
                                    primaryLineagePage.markdown
                                }
                                followThread={
                                    followThread
                                }
                                sourcePath={
                                    primaryLineagePage.path
                                }
                            />
                        </CollapsibleSection>
                    )
                }


                {
                    primaryLineageSource &&
                    primaryLineageSource.item.name
                        .toLowerCase()
                        .endsWith(
                            ".pdf"
                        ) && (
                        <p className="pcs-lineage-pdf-note">
                            <strong>
                                Lineage reference:
                            </strong>{" "}

                            <button
                                type="button"
                                onClick={() =>
                                    followThread(
                                        primaryLineageSource.path
                                    )
                                }
                            >
                                {
                                    primaryLineageSource.name
                                }
                            </button>

                            {" "}
                            PDF rules remain reference-only until converted to tagged Markdown.
                        </p>
                    )
                }

            </CollapsibleSection>


            {/* ================================================= */}
            {/* Profession */}
            {/* ================================================= */}

            <CollapsibleSection
                title="Profession Traits"
                defaultOpen={false}
            >

                {
                    professionPage &&
                    professionPage.name.toLowerCase() ===
                    (
                        overview.profession ??
                        ""
                    ).toLowerCase()
                        ? (

                            <MarkdownRenderer
                                content={
                                    professionPage.markdown
                                }
                                followThread={
                                    followThread
                                }
                                sourcePath={
                                    professionPage.path
                                }
                            />

                        )
                        : (

                            <p>
                                No profession page found.
                            </p>

                        )
                }

            </CollapsibleSection>


            </div>

            {/* ================================================= */}
            {/* Notes */}
            {/* ================================================= */}

            <CollapsibleSection
                title="Notes"
                defaultOpen={false}
            >

                {
                    editMode
                        ? (

                            <textarea
                                value={
                                    notesText
                                }
                                onChange={
                                    (
                                        event
                                    ) => {

                                        setNotesText(
                                            event.target.value
                                        );

                                        setDirty(
                                            true
                                        );

                                    }
                                }
                                rows={12}
                            />

                        )
                        : (

                            <pre>
                                {
                                    notesText.trim()
                                }
                            </pre>

                        )
                }

            </CollapsibleSection>

        </div>

        </TagPCSProvider>

    );

}


export default PCSRenderer;