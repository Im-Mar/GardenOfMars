import type {
    Dispatch,
    MouseEvent,
    SetStateAction,
} from "react";

import type {
    VaultItem,
} from "../types/VaultItem";

import VaultTree from "./VaultTree";

import "./Combat/combat.css";


// ============================================================
// Types
// ============================================================

type ContextMenuState = {
    x: number;

    y: number;

    item: VaultItem;
} | null;


type Props = {
    sidebarOpen: boolean;

    setSidebarOpen:
        Dispatch<
            SetStateAction<boolean>
        >;


    vault: string | null;

    loading: boolean;

    openVault: () => Promise<void>;

    archivistAwake: boolean;


    search: string;

    setSearch:
        Dispatch<
            SetStateAction<string>
        >;

    searchResults:
        VaultItem[];

    /*
     * Kept in Props because App already passes it and other
     * sidebar work may use it later.
     */
    vaultIndex:
        VaultItem[];


    contents:
        VaultItem[];

    setContents:
        Dispatch<
            SetStateAction<
                VaultItem[]
            >
        >;


    highlightedPath:
        string | null;

    setHighlightedPath:
        Dispatch<
            SetStateAction<
                string | null
            >
        >;


    openFile:
        (
            item:
                VaultItem
        ) => Promise<void>;


    findCodexPage:
        (
            folder:
                VaultItem,

            children:
                VaultItem[]
        ) =>
            VaultItem |
            undefined;


    vaultHeight:
        number;

    startVaultResize:
        (
            event:
                MouseEvent
        ) => void;


    setContextMenu:
        Dispatch<
            SetStateAction<
                ContextMenuState
            >
        >;


    openRollWindow:
        () => void;

    openInitiativeWindow:
        () => void;
};


// ============================================================
// Component
// ============================================================

function VaultExplorer({
    sidebarOpen,
    setSidebarOpen,

    vault,
    loading,
    openVault,
    archivistAwake,

    search,
    setSearch,
    searchResults,

    contents,
    setContents,

    highlightedPath,
    setHighlightedPath,

    openFile,

    findCodexPage,

    vaultHeight,
    startVaultResize,

    setContextMenu,

    openRollWindow,
    openInitiativeWindow,
}: Props) {

    return (

        <aside
            className={
                sidebarOpen
                    ? "sidebar"
                    : "sidebar closed"
            }
        >

            {/* =================================================
                Sidebar Header
            ================================================= */}

            <div
                className="sidebar-header"
            >

                <h3>
                    📚 Library
                </h3>


                <button
                    className="sidebar-toggle"
                    onClick={() =>
                        setSidebarOpen(
                            false
                        )
                    }
                    title="Close sidebar"
                >
                    ◀
                </button>

            </div>


            {/* =================================================
                Utility Buttons

                Icon-only on purpose:
                🎲 = Roller
                ⚔ = Combat / Initiative
            ================================================= */}

            <div
                className="sidebar-tool-row"
            >

                <button
                    type="button"
                    className="sidebar-tool-button"
                    onClick={
                        openRollWindow
                    }
                    title="Dice Roller"
                    aria-label="Open Dice Roller"
                >
                    🎲
                </button>


                <button
                    type="button"
                    className="sidebar-tool-button sidebar-combat-button"
                    onClick={
                        openInitiativeWindow
                    }
                    title="Combat / Initiative"
                    aria-label="Open Combat and Initiative"
                >
                    ⚔
                </button>

            </div>


            {/* =================================================
                Vault
            ================================================= */}

            <button
                className="vault-button"
                onClick={
                    openVault
                }
            >
                Open Vault
            </button>


            {
                vault && (

                    <p
                        className="archivist-status"
                    >
                        {
                            archivistAwake

                                ? "✨ The Archivist is awake."

                                : "🌌 The Archivist is charting the stars..."
                        }
                    </p>

                )
            }


            {
                loading

                    ? (

                        <p
                            className="vault-path"
                        >
                            Searching the stars...
                        </p>

                    )

                    : vault

                    ? (

                        <p
                            className="vault-path"
                        >
                            {
                                vault
                            }
                        </p>

                    )

                    : (

                        <p
                            className="vault-path"
                        >
                            No world selected.
                        </p>

                    )
            }


            {/* =================================================
                Search
            ================================================= */}

            <input
                className="search-bar"
                type="text"
                placeholder="🔎 Search the universe..."
                value={
                    search
                }
                onChange={(event) => {

                    setSearch(
                        event.target.value
                    );

                }}
            />


            <div
                className="search-results"
            >

                <h3>
                    SEARCH RESULTS
                </h3>


                {
                    searchResults.length ===
                    0

                        ? (

                            <p
                                style={{
                                    color:
                                        "#666",

                                    fontStyle:
                                        "italic",
                                }}
                            >
                                No search results.
                            </p>

                        )

                        : (

                            searchResults.map(
                                item => (

                                    <div
                                        key={
                                            item.path
                                        }
                                        className="vault-item"
                                        onContextMenu={(event) => {

                                            event.preventDefault();


                                            setContextMenu({
                                                x:
                                                    event.clientX,

                                                y:
                                                    event.clientY,

                                                item,
                                            });

                                        }}
                                        onClick={async () => {

                                            if (
                                                item.type ===
                                                "file"
                                            ) {

                                                await openFile(
                                                    item
                                                );

                                                return;

                                            }


                                            setHighlightedPath(
                                                item.path
                                            );


                                            window.setTimeout(
                                                () => {

                                                    setHighlightedPath(
                                                        null
                                                    );

                                                },
                                                5000
                                            );


                                            const children =
                                                await window
                                                    .gardenOfMars
                                                    .readDirectory(
                                                        item.path
                                                    );


                                            const codex =
                                                findCodexPage(
                                                    item,
                                                    children
                                                );


                                            if (
                                                codex
                                            ) {

                                                await openFile(
                                                    codex
                                                );

                                            }

                                        }}
                                    >

                                        <span>
                                            {
                                                item.type ===
                                                "folder"

                                                    ? "📁 "

                                                    : item.name.endsWith(
                                                        ".md"
                                                    )

                                                    ? "📖 "

                                                    : item.name.endsWith(
                                                        ".pdf"
                                                    )

                                                    ? "📜 "

                                                    : "📄 "
                                            }
                                        </span>

                                        {
                                            item.name
                                        }

                                    </div>

                                )
                            )

                        )
                }

            </div>


            {/* =================================================
                Vault Contents
            ================================================= */}

            <div
                className="vault-resizer"
                onMouseDown={
                    startVaultResize
                }
            />


            <div
                className="vault-contents"
                style={{
                    height:
                        `${vaultHeight}px`,
                }}
            >

                <h3>
                    VAULT
                </h3>


                <VaultTree
                    contents={
                        contents
                    }
                    setContents={
                        setContents
                    }

                    highlightedPath={
                        highlightedPath
                    }

                    setContextMenu={
                        setContextMenu
                    }

                    openFile={
                        openFile
                    }

                    findCodexPage={
                        findCodexPage
                    }
                />

            </div>

        </aside>

    );

}


export default VaultExplorer;
