import type {
    Dispatch,
    SetStateAction,
} from "react";

import type { VaultItem } from "../types/VaultItem";


type ContextMenuState = {
    x: number;
    y: number;
    item: VaultItem;
} | null;


type Props = {
    contents: VaultItem[];

    setContents: Dispatch<
        SetStateAction<VaultItem[]>
    >;

    highlightedPath: string | null;

    setContextMenu: Dispatch<
        SetStateAction<ContextMenuState>
    >;

    openFile: (
        item: VaultItem
    ) => Promise<void>;

    findCodexPage: (
        folder: VaultItem,
        children: VaultItem[]
    ) => VaultItem | undefined;
};


function VaultTree({
    contents,
    setContents,

    highlightedPath,

    setContextMenu,

    openFile,

    findCodexPage,
}: Props) {


    // ============================================================
    // Toggle Folder
    // ============================================================

    async function toggleFolder(
        folderPath: string
    ) {

        async function update(
            items: VaultItem[]
        ): Promise<VaultItem[]> {

            const updated: VaultItem[] = [];

            for (const item of items) {

                if (
                    item.path === folderPath
                ) {

                    if (item.expanded) {

                        updated.push({
                            ...item,
                            expanded: false,
                        });

                    }

                    else {

                        const children =
                            await window
                                .gardenOfMars
                                .readDirectory(
                                    item.path
                                );

                        updated.push({
                            ...item,
                            expanded: true,
                            children,
                        });

                    }

                }

                else if (item.children) {

                    updated.push({
                        ...item,

                        children:
                            await update(
                                item.children
                            ),
                    });

                }

                else {

                    updated.push(item);

                }

            }

            return updated;
        }


        setContents(
            await update(contents)
        );
    }


    // ============================================================
    // Ensure Folder Is Expanded
    // ============================================================

    async function expandFolder(
        folderPath: string
    ) {

        async function update(
            items: VaultItem[]
        ): Promise<VaultItem[]> {

            const updated: VaultItem[] = [];

            for (const item of items) {

                if (
                    item.path === folderPath
                ) {

                    if (item.expanded) {

                        updated.push(item);

                    }

                    else {

                        const children =
                            await window
                                .gardenOfMars
                                .readDirectory(
                                    item.path
                                );

                        updated.push({
                            ...item,
                            expanded: true,
                            children,
                        });

                    }

                }

                else if (item.children) {

                    updated.push({
                        ...item,

                        children:
                            await update(
                                item.children
                            ),
                    });

                }

                else {

                    updated.push(item);

                }

            }

            return updated;
        }


        setContents(
            await update(contents)
        );
    }


    // ============================================================
    // Reveal Folder Path
    // ============================================================

    async function revealFolder(
        folderPath: string
    ) {

        const pieces =
            folderPath.split("\\");

        let current = "";


        for (const piece of pieces) {

            if (!piece) {
                continue;
            }

            current =
                current
                    ? `${current}\\${piece}`
                    : piece;

            await expandFolder(
                current
            );
        }
    }


    // ============================================================
    // Determine Open Depth
    // ============================================================

    function getOpenDepth(
        target: string,
        items: VaultItem[]
    ): number {

        for (const item of items) {

            if (
                item.expanded &&
                item.children
            ) {

                if (
                    item.children.some(
                        child =>
                            child.path === target
                    )
                ) {

                    return 1;
                }


                const depth =
                    getOpenDepth(
                        target,
                        item.children
                    );


                if (depth > 0) {

                    return depth + 1;
                }
            }
        }


        return 0;
    }


    // ============================================================
    // Render Vault Items
    // ============================================================

    function renderItems(
        items: VaultItem[],
        depth = 0
    ) {

        return items.map(
            item => {

                const openDepth =
                    getOpenDepth(
                        item.path,
                        contents
                    );


                return (

                    <div
                        key={item.path}
                    >

                        <div
                            id={
                                `vault-item-${item.path}`
                            }

                            className="vault-item"

                            onContextMenu={(
                                event
                            ) => {

                                event.preventDefault();

                                setContextMenu({
                                    x:
                                        event.clientX,

                                    y:
                                        event.clientY,

                                    item,
                                });

                            }}

                            style={{
                                marginLeft:
                                    `${depth * 18}px`,

                                background:
                                    highlightedPath ===
                                    item.path
                                        ? "rgba(212,175,55,0.25)"
                                        : undefined,

                                border:
                                    highlightedPath ===
                                    item.path
                                        ? "1px solid #d4af37"
                                        : undefined,

                                borderLeft:
                                    openDepth > 0
                                        ? `${openDepth * 2}px solid #d4af37`
                                        : undefined,

                                paddingLeft:
                                    `${8 + openDepth * 2}px`,

                                boxShadow:
                                    openDepth > 0
                                        ? `0 0 ${openDepth * 4}px rgba(212,175,55,0.35)`
                                        : undefined,
                            }}

                            onClick={
                                async () => {

                                    if (
                                        item.type ===
                                        "folder"
                                    ) {

                                        /*
                                         * If the folder itself is
                                         * clicked, toggle its state.
                                         */

                                        await toggleFolder(
                                            item.path
                                        );


                                        /*
                                         * Make sure the complete
                                         * folder path is visible.
                                         */

                                        await revealFolder(
                                            item.path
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


                                        if (codex) {

                                            await openFile(
                                                codex
                                            );

                                        }

                                    }

                                    else {

                                        await openFile(
                                            item
                                        );

                                    }
                                }
                            }
                        >

                            {
                                item.type ===
                                "folder"

                                    ? (

                                        <span
                                            style={{
                                                color:
                                                    item.expanded
                                                        ? "#d4af37"
                                                        : "#888",

                                                fontWeight:
                                                    item.expanded
                                                        ? "bold"
                                                        : "normal",
                                            }}
                                        >

                                            {
                                                item.expanded
                                                    ? "▼"
                                                    : "▶"
                                            }

                                        </span>

                                    )

                                    : item.name.endsWith(
                                        ".md"
                                    )

                                        ? "📖"

                                        : (
                                            item.name.endsWith(
                                                ".png"
                                            ) ||
                                            item.name.endsWith(
                                                ".jpg"
                                            ) ||
                                            item.name.endsWith(
                                                ".jpeg"
                                            ) ||
                                            item.name.endsWith(
                                                ".gif"
                                            ) ||
                                            item.name.endsWith(
                                                ".webp"
                                            )
                                        )

                                            ? "🖼️"

                                            : item.name.endsWith(
                                                ".pdf"
                                            )

                                                ? "📜"

                                                : "📄"
                            }


                            {" "}

                            {item.name}

                        </div>


                        {
                            item.expanded &&
                            item.children &&

                            renderItems(
                                item.children,
                                depth + 1
                            )
                        }

                    </div>

                );
            }
        );
    }


    // ============================================================
    // Render
    // ============================================================

    return (
        <>
            {renderItems(contents)}
        </>
    );
}


export default VaultTree;