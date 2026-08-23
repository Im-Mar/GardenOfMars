import {
    lazy,
    Suspense,
    useCallback,
    useDeferredValue,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import "./App.css";

import TabBar from "./components/TabBar";
import VaultExplorer from "./components/VaultExplorer";


const PCSRenderer =
    lazy(
        () =>
            import(
                "./components/pcs/PCSRenderer"
            )
    );


const MarkdownRenderer =
    lazy(
        () =>
            import(
                "./components/MarkdownRenderer"
            )
    );


const ArtifactViewer =
    lazy(
        () =>
            import(
                "./components/ArtifactViewer"
            )
    );


const CodexEditor =
    lazy(
        () =>
            import(
                "./components/CodexEditor"
            )
    );


const RollWindow =
    lazy(
        () =>
            import(
                "./components/Roller/RollWindow"
            )
    );


const InitiativePage =
    lazy(
        () =>
            import(
                "./components/Combat/InitiativePage"
            )
    );

import ArchivistContext from "./context/ArchivistContext";
import TabContext from "./context/TabContext";

import type { OpenTab } from "./context/TabContext";
import type { VaultItem } from "./types/VaultItem";

import { buildArchivistIndex } from "./utils/ArchivistIndex";
import { findThread } from "./utils/Archivist";

import {
    loadVaultIndexCache,
    pruneVaultIndex,
    saveVaultIndexCache,
    vaultIndexSignature,
} from "./utils/VaultIndexCache";

import {
    getVaultFastIndex,
    normalizeVaultPathKey,
    searchVaultByName,
} from "./tags/vaultFastIndex";

import {
    resolveVaultReference,
} from "./tags/tagVaultResolver";

import { useRoll } from "./context/RollContext";
import { useCombat } from "./context/CombatContext";



function uniquePaths(
    paths: string[]
): string[] {

    const seen =
        new Set<string>();


    return paths.filter(
        path => {

            const key =
                normalizeVaultPathKey(
                    path
                );


            if (
                seen.has(
                    key
                )
            ) {

                return false;

            }


            seen.add(
                key
            );


            return true;

        }
    );

}


function App() {


  // ===============================
// State
// ===============================

const [vault, setVault] =
    useState<string | null>(null);

const [contents, setContents] =
    useState<VaultItem[]>([]);

const [vaultIndex, setVaultIndex] =
    useState<VaultItem[]>([]);


const fastVaultIndex =
    useMemo(
        () =>
            getVaultFastIndex(
                vaultIndex
            ),
        [vaultIndex]
    );


const [loading, setLoading] =
    useState(true);

const [archivistAwake, setArchivistAwake] =
    useState(false);


const vaultLoadGenerationRef =
    useRef(0);
const {
        openRollWindow,
        rollWindowOpen,
        closeRollWindow,
    } = useRoll();

const {
        initiativeWindowOpen,
        openInitiativeWindow,
        closeInitiativeWindow,
    } = useCombat();

const [search, setSearch] =
    useState("");


const deferredSearch =
    useDeferredValue(
        search
    );


const searchResults =
    useMemo(
        () =>
            searchVaultByName(
                vaultIndex,
                deferredSearch,
                50
            ),
        [
            deferredSearch,
            vaultIndex,
        ]
    );


const [highlightedPath, setHighlightedPath] =
    useState<string | null>(null);

const [sidebarOpen, setSidebarOpen] =
    useState(true);

const [sidebarWidth, setSidebarWidth] =
    useState(300);

const [vaultHeight, setVaultHeight] =
    useState(350);

const [tabs, setTabs] =
    useState<OpenTab[]>([]);

const [selectedTabId, setSelectedTabId] =
    useState<string | null>(null);

const currentTab =
    useMemo(
        () =>
            tabs.find(
                tab =>
                    tab.id ===
                    selectedTabId
            ),
        [
            tabs,
            selectedTabId,
        ]
    );
const updateCurrentTab = useCallback((
    updates: Partial<OpenTab>
) => {

    if (!selectedTabId) return;

    setTabs(previous =>

        previous.map(tab =>

            tab.id === selectedTabId

                ? {
                    ...tab,
                    ...updates
                }

                : tab

        )

    );

}, [selectedTabId]);
const [
    contextMenu,
    setContextMenu
] = useState<{
    x:number;
    y:number;
    item:VaultItem;
} | null>(null);

const [
    createModal,
    setCreateModal
] = useState<{
    type:"folder"|"markdown"|"pcs";
    parent:VaultItem;
} | null>(null);
const [
    renameModal,
    setRenameModal
] = useState<{
    item: VaultItem;
} | null>(null);

const [
    renameValue,
    setRenameValue
] = useState("");
const [
    newItemName,
    setNewItemName
] = useState("");

  // ===============================
  // Load a World
  // ===============================


  async function loadVault(
    path: string,
    forceRefresh = false
  ) {
    const generation =
        vaultLoadGenerationRef.current +
        1;

    vaultLoadGenerationRef.current =
        generation;


    await window
        .gardenOfMars
        .setVaultPath(
            path
        );


    if (
        generation !==
        vaultLoadGenerationRef.current
    ) {
        return;
    }


    setArchivistAwake(
        false
    );

    setLoading(
        true
    );

    setVault(
        path
    );

    setTabs(
        []
    );

    setSelectedTabId(
        null
    );


    /*
     * Root folder listing and the persistent metadata index are
     * independent. Load them together so the first usable paint
     * is not held behind a recursive vault scan.
     */
    const [
        files,
        cached,
    ] =
        await Promise.all([
            window
                .gardenOfMars
                .readDirectory(
                    path
                ),

            loadVaultIndexCache(
                path
            ),
        ]);


    if (
        generation !==
        vaultLoadGenerationRef.current
    ) {
        return;
    }


    setContents(
        files
    );


    let currentSignature =
        "";


    if (
        cached?.items.length
    ) {
        const cachedIndex =
            pruneVaultIndex(
                cached.items
            );


        currentSignature =
            vaultIndexSignature(
                cachedIndex
            );


        setVaultIndex(
            cachedIndex
        );

        buildArchivistIndex(
            cachedIndex
        );

        setArchivistAwake(
            true
        );
    }


    /*
     * The root tree is usable now. Loading should describe whether
     * the vault can be used, not whether a background freshness scan
     * has finished.
     */
    setLoading(
        false
    );


    const refreshIndex =
        async () => {
            try {
                const rawIndex =
                    await window
                        .gardenOfMars
                        .scanVault(
                            path
                        );


                if (
                    generation !==
                    vaultLoadGenerationRef.current
                ) {
                    return;
                }


                const freshIndex =
                    pruneVaultIndex(
                        rawIndex
                    );


                const freshSignature =
                    vaultIndexSignature(
                        freshIndex
                    );


                if (
                    freshSignature !==
                    currentSignature
                ) {
                    setVaultIndex(
                        freshIndex
                    );

                    buildArchivistIndex(
                        freshIndex
                    );

                    currentSignature =
                        freshSignature;
                }


                await saveVaultIndexCache(
                    path,
                    freshIndex
                );


                if (
                    generation ===
                    vaultLoadGenerationRef.current
                ) {
                    setArchivistAwake(
                        true
                    );
                }
            }
            catch (error) {
                console.error(
                    "Failed to refresh vault index:",
                    error
                );


                /*
                 * A valid cache is still fully usable when a background
                 * refresh fails. With no cache, leave the Archivist asleep
                 * so reference navigation does not pretend the index exists.
                 */
                if (
                    cached?.items.length &&
                    generation ===
                        vaultLoadGenerationRef.current
                ) {
                    setArchivistAwake(
                        true
                    );
                }
            }
        };


    if (
        !cached?.items.length ||
        forceRefresh
    ) {
        /*
         * No cache means we need one initial scan.
         *
         * A manually opened/reselected vault is also treated as an
         * explicit refresh request.
         *
         * IMPORTANT: normal application restore with a valid cache
         * performs NO recursive scan at startup. v15's delayed scan
         * could still monopolize Electron's main process and make the
         * app feel slower even though React had already painted.
         */
        void refreshIndex();
    }
    else {
        console.log(
            "⚡ Vault restored from cache; automatic recursive scan skipped."
        );
    }
}

function mergeChildren(

    oldChildren: VaultItem[],

    newChildren: VaultItem[]

): VaultItem[] {

    return newChildren.map(newItem => {

        const oldItem = oldChildren.find(

            child => child.path === newItem.path

        );

        if (!oldItem) {

            return newItem;

        }

        return {

            ...newItem,

            expanded:
                oldItem.expanded ?? false,

            children:

                oldItem.children &&

                newItem.type === "folder"

                    ? mergeChildren(

                        oldItem.children,

                        newItem.children ?? []

                    )

                    : oldItem.children

        };

    });

}

async function refreshFolder(

    folderPath: string

) {

    async function update(

        items: VaultItem[]

    ): Promise<VaultItem[]> {

        const updated: VaultItem[] = [];

        for (const item of items) {

            if (item.path === folderPath) {

                const latestChildren =

                    await window.gardenOfMars.readDirectory(

                        folderPath

                    );

                updated.push({

                    ...item,

                    expanded: true,

                    children: mergeChildren(

                        item.children ?? [],

                        latestChildren

                    )

                });

            }

            else if (item.children) {

                updated.push({

                    ...item,

                    children: await update(

                        item.children

                    )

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

  // ===============================
  // Open a New World
  // ===============================


  async function openVault() {


    const selected =
      await window.gardenOfMars
        .openVault();

console.log(
  "🌌 Vault Selected:",
  selected
);
    if (!selected) {

      return;

    }


    await loadVault(
        selected,
        true
    );


    await window.gardenOfMars
      .saveSetting(
        "lastVault",
        selected
      );


  }


  // ===============================
  // Restore the Last World
  // ===============================


  useEffect(() => {


    async function restoreVault() {


      const lastVault =
        await window.gardenOfMars
          .getSetting(
            "lastVault"
          );


      if (lastVault) {

        await loadVault(
          lastVault,
          false
        );

      }
      else {

        setLoading(
            false
        );

      }


    }


    restoreVault();


  }, []);
useEffect(() => {

  function closeMenu() {

    setContextMenu(
      null
    );

  }

  window.addEventListener(
    "click",
    closeMenu
  );

  return () => {

    window.removeEventListener(
      "click",
      closeMenu
    );

  };

}, []);
useEffect(() => {

  if (
    !currentTab?.editMode ||
    !currentTab?.path ||
    currentTab?.type !== "markdown"
  ) {

    return;

  }

  const timer =
    setTimeout(
      async () => {

        try {

          updateCurrentTab({
    saveStatus: "saving"
});

          await window
            .gardenOfMars
            .saveFile(
              currentTab?.path,
              currentTab?.content
            );

          updateCurrentTab({
    saveStatus: "saved"
});

          console.log(
            "💾 Codex saved:",
            currentTab?.path
          );

        }

        catch (error) {

          console.error(
            "🔥 Save failed:",
            error
          );

        }

      },
      2000
    );

  return () =>
    clearTimeout(
      timer
    );

}, [
  currentTab?.content,
  currentTab?.editMode,
  currentTab?.path,
  currentTab?.type,
  updateCurrentTab
]);
  // ===============================
  // Find a Folder's Codex
  // ===============================


  function findCodexPage(
    folder: VaultItem,
    children: VaultItem[]
  ) {


    const folderName =
      folder.name.toLowerCase();


    return children.find(
      (child) => {


        if (
          child.type !== "file"
        ) {

          return false;

        }


        const fileName =
  child.name
    .replace(/\.[^/.]+$/, "")
    .toLowerCase();


        return (
          fileName === folderName
        );


      }
    );


  }


  // ===============================
  // Resize the Library Shelf
  // ===============================


  function startSidebarResize(
    event: React.MouseEvent
  ) {


    event.preventDefault();
console.log(
  "🖱️ Vault resize started"
);

    function resize(
      event: MouseEvent
    ) {


      const width =
        Math.max(
          180,
          Math.min(
            700,
            event.clientX
          )
        );


      setSidebarWidth(
        width
      );


    }


    function stopResize() {


      window.removeEventListener(
        "mousemove",
        resize
      );


      window.removeEventListener(
        "mouseup",
        stopResize
      );


    }


    window.addEventListener(
      "mousemove",
      resize
    );


    window.addEventListener(
      "mouseup",
      stopResize
    );


  }
  // ===============================
// Resize the Vault Explorer
// ===============================
function startVaultResize(
  event: React.MouseEvent
) {

  event.preventDefault();

  console.log(
    "🟡 Started vault resize"
  );

  const startY =
    event.clientY;

  const startHeight =
    vaultHeight;

  function resize(
    event: MouseEvent
  ) {

    const delta =
      startY -
      event.clientY;

    const newHeight =
      Math.max(
        150,
        Math.min(
          window.innerHeight - 150,
          startHeight + delta
        )
      );
console.log(
  "📏 Vault Height:",
  newHeight
);
    setVaultHeight(
      newHeight
    );

  }

  function stopResize() {

    console.log(
      "🛑 Resize finished"
    );

    window.removeEventListener(
      "mousemove",
      resize
    );

    window.removeEventListener(
      "mouseup",
      stopResize
    );

  }

  window.addEventListener(
    "mousemove",
    resize
  );

  window.addEventListener(
    "mouseup",
    stopResize
  );

}
   



function closeTab(

    id: string

) {

    const remaining = tabs.filter(

        tab => tab.id !== id

    );

    setTabs(

        remaining

    );

    if (

        id === selectedTabId

    ) {

        setSelectedTabId(

            remaining.length

                ? remaining[
                    remaining.length - 1
                  ].id

                : null

        );

    }

}
  const openFile =
    useCallback(
        async (
            file: VaultItem
        ) => {

    //------------------------------------------------
    // Already open?
    //------------------------------------------------

    const existing = tabs.find(
    tab => tab.path === file.path
);

if (existing) {

    setSelectedTabId(
        existing.id
    );

    return;

}

    

    //------------------------------------------------
    // Build new tab
    //------------------------------------------------

    const extension =
        file.name
            .split(".")
            .pop()
            ?.toLowerCase();

    let type: OpenTab["type"] =
        "unknown";

    let content = "";

    let artifactData =
        null;

    let backlinks: VaultItem[] = [];

    if (
        extension === "md"
    ) {

        type = "markdown";

        content =
            await window
            .gardenOfMars
            .readFile(
                file.path
            );

        const backlinkPaths =
            uniquePaths(
                await window
                    .gardenOfMars
                    .getBacklinks(
                        file.name.replace(
                            /\.[^/.]+$/,
                            ""
                        )
                    )
            );


        backlinks =
            backlinkPaths
                .map(
                    (
                        path:
                            string
                    ) =>

                        fastVaultIndex
                            .byPath
                            .get(
                                normalizeVaultPathKey(
                                    path
                                )
                            )

                )
                .filter(
                    (
                        item
                    ): item is VaultItem =>
                        item !==
                        undefined
                );
    }

    else if (
        extension === "pcs"
    ) {

        type = "pcs";

        content =
            await window
            .gardenOfMars
            .readFile(
                file.path
            );

    }

    else if (

        [
            "png",
            "jpg",
            "jpeg",
            "gif",
            "webp"
        ].includes(
            extension ?? ""
        )

    ) {

        type = "image";

        artifactData =
            await window
            .gardenOfMars
            .readArtifact(
                file.path
            );

    }

    else if (
        extension === "pdf"
    ) {

        type = "pdf";

        artifactData =
            await window
            .gardenOfMars
            .readArtifact(
                file.path
            );

    }

    const newTab: OpenTab = {

        id: crypto.randomUUID(),

        name: file.name,

        path: file.path,

        type,

        content,

        artifactData,

        backlinks,

        editMode: false,

        saveStatus: "saved"

    };

    setTabs(
        previous => [

            ...previous,

            newTab

        ]
    );

    setSelectedTabId(
        newTab.id
    );

        },
        [
            tabs,
            fastVaultIndex,
        ]
    );


  // ===============================
  // Follow the Threads of the Weave
  // ===============================

  const followThread =
    useCallback(
        async (
            name: string
        ) => {

            if (
                !archivistAwake
            ) {

                return;

            }


            const resolved =
                resolveVaultReference(
                    name,
                    vaultIndex
                );


            const target =
                resolved.status ===
                    "resolved"
                    ? resolved.item as
                        VaultItem
                    : findThread(
                        vaultIndex,
                        name
                    );


            if (!target) {

                console.warn(
                    "❌ The Weave cannot find:",
                    name
                );

                return;

            }


            await openFile(
                target
            );

        },
        [
            archivistAwake,
            vaultIndex,
            openFile,
        ]
    );


    // ===============================
  // The World Engine
  // ===============================

  
 
const breadcrumbs =
  currentTab?.path

    ? currentTab?.path
        .replace(/\\/g, "/")
        .split("/")
        .map(
          (
            crumb,
            index,
            array
          ) => ({

            name: crumb,

            path:
              array
                .slice(
                  0,
                  index + 1
                )
                .join("/")

          })
        )

    : [];

async function navigateBreadcrumb(
  breadcrumbPath: string
) {

  const item =
    vaultIndex.find(
      item =>
        item.path
          .replace(/\\/g, "/")
          .endsWith(
            breadcrumbPath
          )
    );

  if (!item) {

    console.warn(
      "Breadcrumb not found:",
      breadcrumbPath
    );

    return;

  }

  

  if (item.type === "folder") {

    const children =
        await window.gardenOfMars.readDirectory(
            item.path
        );

    const codex =
        findCodexPage(
            item,
            children
        );

    if (codex) {

        await openFile(codex);

    }

}

  else {

    await openFile(
      item
    );

  }

  

}
async function renameItem() {

    if (!renameModal) return;

    const item =
        renameModal.item;

    const parent =
        item.path.substring(
            0,
            item.path.lastIndexOf("\\")
        );

    const extension =
        item.type === "file"

            ? item.name.substring(
                item.name.lastIndexOf(".")
            )

            : "";

    const newPath =
        `${parent}\\${renameValue}${extension}`;

    await window.gardenOfMars.renameItem(
        item.path,
        newPath
    );

    setRenameModal(null);

    setRenameValue("");

    const parentFolder =
    item.path.substring(
        0,
        item.path.lastIndexOf("\\")
    );

await refreshFolder(parentFolder);

}
async function deleteItem(
  item: VaultItem
) {

  await window.gardenOfMars
    .deleteItem(
      item.path
    );

  const parentFolder =
    item.type === "folder"

        ? item.path.substring(
            0,
            item.path.lastIndexOf("\\")
        )

        : item.path.substring(
            0,
            item.path.lastIndexOf("\\")
        );

await refreshFolder(parentFolder);

}
async function createItem() {

  if (
    !createModal ||
    !newItemName.trim()
  ) {
    return;
  }

  const parent =
    createModal.parent;

  const targetFolder =
    parent.type === "folder"
      ? parent.path
      : parent.path.substring(
          0,
          parent.path.lastIndexOf(
            "\\"
          )
        );

  if (
    createModal.type === "folder"
  ) {

    await window
      .gardenOfMars
      .createFolder(
        `${targetFolder}\\${newItemName}`
      );

  }

  else if (
    createModal.type === "markdown"
  ) {

    const filePath =
      `${targetFolder}\\${newItemName}.md`;

    const content =
      `# ${newItemName}\n`;

    await window
      .gardenOfMars
      .createFile(
        filePath,
        content
      );

  }

  else {

    const filePath =
      `${targetFolder}\\${newItemName}.pcs`;

    const content =
`---
overview:
  name: ${newItemName}
  ancestry:
  profession:
  age:

classes:
  - name:
    level: 1

stats:
  str: 10
  dex: 10
  con: 10
  int: 10
  wis: 10
  cha: 10

skills:

  athletics:
    proficiency: none

  carryingCapacity:
    proficiency: none

  pushDragLift:
    proficiency: none

  highJump:
    proficiency: none

  longJump:
    proficiency: none

  acrobatics:
    proficiency: none

  movementSpeed:
    proficiency: none

  sleightOfHand:
    proficiency: none

  stealth:
    proficiency: none

  animalHandling:
    proficiency: none

  insight:
    proficiency: none

  medicine:
    proficiency: none

  perception:
    proficiency: none

  survival:
    proficiency: none

  arcana:
    proficiency: none

  history:
    proficiency: none

  investigation:
    proficiency: none

  nature:
    proficiency: none

  religion:
    proficiency: none

  deception:
    proficiency: none

  persuasion:
    proficiency: none

  performance:
    proficiency: none

  intimidation:
    proficiency: none

  maxHp:
    proficiency: none

  damageReduction:
    proficiency: none

savingThrows:

  str:
    proficiency: none

  dex:
    proficiency: none

  con:
    proficiency: none

  int:
    proficiency: none

  wis:
    proficiency: none

  cha:
    proficiency: none

wallet:
  cp: 0
  sp: 0
  gp: 0
  pp: 0

resources:

  hp: 0

  tempHp: 0

  ki: 0

  spellPoints: 0

  rage: 0

  sorceryPoints: 0

  lifeSaves: 0

  deathSaves: 0

equipment: []

knownSpells: []

preparedSpells: []

appearance:
  height:
  hair:
  eyes:
  skin:
  features:
  palette:

---

# Backstory

# Connections

# Notes
`;

    await window
      .gardenOfMars
      .createFile(
        filePath,
        content
      );

  }

  setCreateModal(
    null
  );

  setNewItemName(
    ""
  );

  await refreshFolder(targetFolder);

}
  return (

    <TabContext.Provider

value={{

tabs,

selectedTabId,

setTabs,

setSelectedTabId

}}

>

<ArchivistContext.Provider
value={vaultIndex}
>

      <div
        className="app"
        style={{
          gridTemplateColumns:
            sidebarOpen
              ? `${sidebarWidth}px 6px 1fr`
              : `0px 0px 1fr`
        }}
      >


        {/* ===============================
            Header
        =============================== */}

        <header className="header">

          <h1>
            GARDEN OF MARS
          </h1>

          <h2>
            The World Engine
          </h2>

        </header>


        {/* ===============================
            Floating Reopen Button
        =============================== */}

        {
          !sidebarOpen && (

            <button
              className="sidebar-toggle"
              onClick={() => {

                setSidebarOpen(true);

              }}
            >

              ▶

            </button>

          )
        }


        {/* ===============================
            Library Sidebar
        =============================== */}

        
          <VaultExplorer
    sidebarOpen={sidebarOpen}
    setSidebarOpen={setSidebarOpen}

    vault={vault}
    loading={loading}

    openVault={openVault}
    archivistAwake={archivistAwake}
  
    

    search={search}
    setSearch={setSearch}
    searchResults={searchResults}
    vaultIndex={vaultIndex}

    contents={contents}
    setContents={setContents}

    highlightedPath={highlightedPath}
    setHighlightedPath={setHighlightedPath}

    openFile={openFile}

    findCodexPage={findCodexPage}

    vaultHeight={vaultHeight}
    startVaultResize={startVaultResize}

    setContextMenu={setContextMenu}

    openRollWindow={openRollWindow}
    openInitiativeWindow={openInitiativeWindow}
/>

        {/* ===============================
            Sidebar Resizer
        =============================== */}

        {
          sidebarOpen && (

            <div
              className="sidebar-resizer"
              onMouseDown={
                startSidebarResize
              }
            />

          )
        }


        {/* ===============================
            Reader
        =============================== */}

        <main className="reader">

    <TabBar
        tabs={tabs}
        selectedTabId={selectedTabId}
        setSelectedTabId={setSelectedTabId}
        closeTab={closeTab}
    />

    {currentTab ? (

        <>

            <div className="reader-header">

                <div className="reader-toolbar">

                    <h2>{currentTab.name}</h2>

                    {(
    currentTab.type === "markdown" ||
    currentTab.type === "pcs"
) && (

        <button

            className="mode-toggle"

            onClick={() => {

                updateCurrentTab({

                    editMode:
                        !currentTab.editMode

                });

            }}

        >

            {

                currentTab.editMode
                    ? "📖 Read Mode"
                    : "✏️ Write Mode"

            }

        </button>

    )
}

                </div>

                <div className="breadcrumbs">

                    {
                        breadcrumbs.map(
                            (crumb, index) => (

                                <span
                                    key={index}
                                    onClick={() => {

                                        navigateBreadcrumb(
                                            crumb.path
                                        );

                                    }}
                                    style={{
                                        cursor: "pointer"
                                    }}
                                >

                                    {crumb.name}

                                    {
                                        index <
                                            breadcrumbs.length - 1 &&
                                        " > "
                                    }

                                </span>

                            )
                        )
                    }

                </div>

            </div>

            <div className="reader-content">

                {
    currentTab.type === "markdown" ? (

        currentTab.editMode ? (

            <div>

                <div className="save-status">

                    {
                        currentTab.saveStatus === "saved"
                            ? "✅ Saved"
                            : currentTab.saveStatus === "saving"
                            ? "💾 Saving..."
                            : "✏️ Unsaved Changes"
                    }

                </div>

                <Suspense
                    fallback={
                        <div>
                            Loading editor...
                        </div>
                    }
                >
                <CodexEditor

                    value={currentTab.content}

                    onChange={(value) => {

                        updateCurrentTab({

                            content: value,
                            saveStatus: "unsaved"

                        });

                    }}

                />
                </Suspense>

            </div>

        ) : (

            <Suspense
                fallback={
                    <div>
                        Rendering page...
                    </div>
                }
            >
            <MarkdownRenderer

                content={
                    currentTab.content ?? ""
                }

                followThread={
                    followThread
                }
                sourcePath={
                    currentTab.path ??
                    undefined
                }

            />
            </Suspense>

        )

    ) : currentTab.type === "pcs" ? (

        <Suspense
            fallback={
                <div>
                    Loading character...
                </div>
            }
        >
        <PCSRenderer
    key={currentTab.id}
    content={currentTab.content ?? ""}
    filePath={currentTab.path}
    followThread={followThread}
    editMode={currentTab.editMode}
    onSave={(newContent) => {

        updateCurrentTab({
            content: newContent
        });

    }}
/>
        </Suspense>

    ) : currentTab.type === "image" ||
         currentTab.type === "pdf" ? (

        <Suspense
            fallback={
                <div>
                    Loading artifact...
                </div>
            }
        >
        <ArtifactViewer

            type={currentTab.type}

            data={
                currentTab.artifactData
            }

            name={
                currentTab.name
            }

        />
        </Suspense>

    ) : (

        <p>

            ❓ This artifact cannot be displayed.

        </p>

    )
}

                {

                    currentTab.backlinks?.length > 0 && (

                        <div className="backlinks">

                            <h3>

                                🔗 Referenced By

                            </h3>

                            {

                                currentTab.backlinks
                                    .map(

                                    link => (

                                        <div

                                            key={
                                                normalizeVaultPathKey(
                                                    link.path
                                                )
                                            }

                                            className="backlink-item"

                                            onClick={() =>
                                                openFile(link)
                                            }

                                        >

                                            📖 {link.name}

                                        </div>

                                    )

                                )

                            }

                        </div>

                    )

                }

            </div>

        </>

    ) : (

        <div className="empty-reader">

            {

                loading

                    ? "Awakening the World Engine..."

                    : "Select a page to begin reading your universe."

            }

        </div>

    )}

</main>

        {/* ===============================
            Footer
        =============================== */}

        <footer
          className="footer"
        >

          Garden of Mars v0.7.3
          — The Librarian's Interface

        </footer>


      </div>

      {rollWindowOpen && (
        <Suspense
          fallback={
            <div />
          }
        >
          <RollWindow
            onClose={closeRollWindow}
          />
        </Suspense>
      )}

      {initiativeWindowOpen && (
        <Suspense
          fallback={
            <div />
          }
        >
        <InitiativePage
          onClose={closeInitiativeWindow}
          onOpenPCS={(path) => {

            const file =
              vaultIndex.find(
                item =>
                  item.type === "file" &&
                  item.path === path
              );

            if (file) {

              void openFile(
                file
              );

            }

          }}
        />
        </Suspense>
      )}

      {
  createModal && (

    <div className="modal-backdrop">

      <div className="create-modal">

        <h3>

          Create New {

            createModal.type === "folder"
              ? "Folder"
              : createModal.type === "markdown"
              ? "Markdown Page"
              : "Character Sheet"

          }

        </h3>

        <input

          value={newItemName}

          onChange={(event) => {

            setNewItemName(
              event.target.value
            );

          }}

          placeholder="Name"

        />

        <div className="modal-buttons">

          <button
            onClick={createItem}
          >
            Create
          </button>

          <button
            onClick={() =>
              setCreateModal(null)
            }
          >
            Cancel
          </button>

        </div>

      </div>

    </div>

  )
}
{
renameModal && (

<div className="modal-backdrop">

    <div className="create-modal">

        <h3>

            Rename Item

        </h3>

        <input

            value={renameValue}

            onChange={(event) =>

                setRenameValue(
                    event.target.value
                )

            }

        />

        <div className="modal-buttons">

            <button
                onClick={renameItem}
            >

                Rename

            </button>

            <button
                onClick={() =>
                    setRenameModal(null)
                }
            >

                Cancel

            </button>

        </div>

    </div>

</div>

)
}
{
  contextMenu && (

    <div

      className="context-menu"

      style={{

        left: contextMenu.x,

        top: contextMenu.y

      }}

    >

      <div

        className="context-menu-item"

        onClick={() => {

          setCreateModal({
  type: "folder",
  parent: contextMenu.item
});

          setContextMenu(
            null
          );

        }}

      >

        📁 New Folder

      </div>

      <div

        className="context-menu-item"

        onClick={() => {

          setCreateModal({
  type: "markdown",
  parent: contextMenu.item
});

          setContextMenu(
            null
          );

        }}

      >

        📖 New Markdown Page

      </div>

      <div

        className="context-menu-item"

        onClick={() => {

          setCreateModal({
  type: "pcs",
  parent: contextMenu.item
});

          setContextMenu(
            null
          );

        }}

      >

        👤 New Character Sheet

      </div>

      <div
        className="context-menu-divider"
      />
<div
    className="context-menu-item"
    onClick={() => {

        setRenameModal({
            item: contextMenu.item
        });

        setRenameValue(
            contextMenu.item.name.replace(
                /\.[^/.]+$/,
                ""
            )
        );

        setContextMenu(null);

    }}
>

    ✏ Rename

</div>
      <div

        className="context-menu-item"

        style={{
          color: "#ff6666"
        }}

        onClick={() => {

          deleteItem(
            contextMenu.item
          );

          setContextMenu(
            null
          );

        }}

      >

        🗑 Delete

      </div>

    </div>

  )
}

    </ArchivistContext.Provider>
</TabContext.Provider>

  );

}


export default App;
