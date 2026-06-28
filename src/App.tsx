import { useState, useEffect } from "react";
import PCSRenderer from "./components/pcs/PCSRenderer";
import MarkdownRenderer from "./components/MarkdownRenderer";
import ArtifactViewer from "./components/ArtifactViewer";
import TabBar from "./components/TabBar";
import { findThread } from "./utils/Archivist";

import ArchivistContext from "./context/ArchivistContext";
import CodexEditor
from "./components/CodexEditor";
import "./App.css";
import TabContext from "./context/TabContext";
import type { OpenTab }
from "./context/TabContext";

// ===============================
// The Stars of the Universe
// ===============================

type VaultItem = {

  name: string;

  path: string;

  type: "file" | "folder";

  links?: string[];

  children?: VaultItem[];

  expanded?: boolean;

};
// ===============================
// Render the World Tree
// ===============================



// ===============================
// The World Engine
// ===============================

function App() {


  // ===============================
  // State
  // ===============================


  // The current universe
  const [vault, setVault] =
    useState<string | null>(null);
const [
  createModal,
  setCreateModal
] = useState<{
  type:
    "folder" |
    "markdown" |
    "pcs";
  parent: VaultItem;
} | null>(null);

const [
  newItemName,
  setNewItemName
] = useState("");

  // The visible World Tree
  const [contents, setContents] =
    useState<VaultItem[]>([]);
  // Context menu
  const [
  contextMenu,
  setContextMenu
] = useState<{
  x: number;
  y: number;
  item: VaultItem;
} | null>(null);

  // The Archivist's complete map
  const [vaultIndex, setVaultIndex] =
    useState<VaultItem[]>([]);


  // Current page/artifact
  const [tabs, setTabs] =
useState<OpenTab[]>([]);

const [
selectedTabId,
setSelectedTabId
] =
useState<string | null>(
null
);
const currentTab =
tabs.find(
tab => tab.id === selectedTabId
);
function updateCurrentTab(
    updates: Partial<OpenTab>
) {

    if (!selectedTabId) {
        return;
    }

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

}
  // Search
  const [search, setSearch] =
    useState("");


  // Is the Archivist awake?
  const [archivistAwake, setArchivistAwake] =
    useState(false);

    //Highlighted Path
const [
  highlightedPath,
  setHighlightedPath
] = useState<string | null>(
  null
);

  // Loading state
  const [loading, setLoading] =
    useState(true);


  // ===============================
  // Library Shelf
  // ===============================


  // Is the shelf open?
  const [
    sidebarOpen,
    setSidebarOpen
  ] = useState(true);


  // Shelf width
  const [
    sidebarWidth,
    setSidebarWidth
  ] = useState(300);


  // Vault panel height
  const [
  vaultHeight,
  setVaultHeight
] = useState(350);


  // ===============================
  // Search the Cosmos
  // ===============================


  const searchResults =
    search
      ? vaultIndex
          .map((item) => {

            const name =
              item.name.toLowerCase();


            const query =
              search.toLowerCase();


            let score = 0;


            if (name === query) {

              score = 100;

            }

            else if (
              name.startsWith(query)
            ) {

              score = 75;

            }

            else if (
              name.includes(query)
            ) {

              score = 50;

            }

            else {

              return null;

            }


            // Favor Codex pages
            if (
              name.endsWith(".md")
            ) {

              score += 25;

            }


            return {

              item,
              score,

            };

          })


          .filter(Boolean)


          .sort(
            (a, b) =>
              b!.score - a!.score
          )


          .slice(0, 50)


          .map(
            result => result!.item
          )


      : [];


  // ===============================
  // Load a World
  // ===============================


  async function loadVault(
    path: string
  ) {
await window
  .gardenOfMars
  .setVaultPath(path);

    setArchivistAwake(false);


    const files =
      await window.gardenOfMars
        .readDirectory(path);


    setVault(path);


    setContents(files);


    window.gardenOfMars
      .scanVault(path)

      .then((index) => {


        setVaultIndex(index);


        console.log(
          "🌌 Archivist indexed:",
          index.length,
          "stars."
        );


        setArchivistAwake(true);


        console.log(
          "✨ The Archivist awakens."
        );


      });


    // Close old pages
    setTabs([]);
setSelectedTabId(null);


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


    await loadVault(selected);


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
          lastVault
        );

      }


      setLoading(false);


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

  updateCurrentTab({
    saveStatus: "unsaved"
});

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
  currentTab?.type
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
    // ===============================
  // Expand / Collapse Folders
  // ===============================

  async function toggleFolder(
    folderPath: string
  ) {


    async function updateItems(
      items: VaultItem[]
    ): Promise<VaultItem[]> {


      const updated: VaultItem[] = [];


      for (const item of items) {


        // Found the target folder
        if (
          item.path === folderPath
        ) {


          // Collapse
          if (
            item.expanded
          ) {


            updated.push({

              ...item,

              expanded: false,

            });


          }


          // Expand
          else {


            const children =
              item.children ??
              await window.gardenOfMars
                .readDirectory(
                  item.path
                );


            // Open the folder's Codex
            const codex =
              findCodexPage(
                item,
                children
              );


            if (codex) {


              console.log(
                "📖 The Archivist discovers a Codex:",
                codex.name
              );


              await openFile(
                codex
              );


            }


            updated.push({

              ...item,

              expanded: true,

              children,

            });


          }


        }


        // Continue searching children
        else {


          updated.push({

            ...item,


            children:
              item.children
                ? await updateItems(
                    item.children
                  )
                : undefined,

          });


        }


      }


      return updated;


    }


    const tree =
      await updateItems(
        contents
      );


    setContents(
      tree
    );


  }



  // ===============================
  // Reveal a Folder from Search
  // ===============================

  async function revealFolder(
  folderPath: string
) {

  async function expandPath(
    items: VaultItem[]
  ): Promise<VaultItem[]> {

    return Promise.all(
      items.map(
        async (item) => {

          if (
            folderPath.startsWith(
              item.path
            ) &&
            item.type === "folder"
          ) {

            const children =
              item.children ??
              await window.gardenOfMars
                .readDirectory(
                  item.path
                );

            return {

              ...item,

              expanded: true,

              children:
                await expandPath(
                  children
                ),

            };

          }

          return item;

        }
      )
    );

  }

  const updated =
    await expandPath(
      contents
    );

  setContents(
    updated
  );

}


async function findBacklinks(
    target: VaultItem
): Promise<VaultItem[]> {

  const targetName =
    target.name
      .replace(/\.[^/.]+$/, "")
      .toLowerCase();

  const matches: VaultItem[] = [];

  for (const item of vaultIndex) {

    if (
      item.type !== "file" ||
      !item.name.endsWith(".md")
    ) {
      continue;
    }

    try {

      const text =
        await window.gardenOfMars
          .readFile(
            item.path
          );

      const lower =
        text.toLowerCase();

      if (

        lower.includes(
          `[[${targetName}]]`
        ) ||

        lower.includes(
          `![[${targetName}]]`
        )

      ) {

        matches.push(
          item
        );

      }

    }

    catch (error) {

      console.error(
        error
      );

    }

  }

  return matches;

}
  // ===============================
  // Open a File or Artifact
  // ===============================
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
  async function openFile(
file: VaultItem
) {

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

        backlinks =
            await findBacklinks(
                file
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

}



  // ===============================
  // Follow the Threads of the Weave
  // ===============================

  async function followThread(
    name: string
  ) {


    if (
      !archivistAwake
    ) {


      console.warn(
        "🌌 The Archivist is still charting the stars."
      );


      return;


    }


    console.log(
      "🕸️ The Weave seeks:",
      name
    );


    const target =
      findThread(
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


    console.log(
      "🚪 The Archivist reveals:",
      {
        name: target.name,
        path: target.path,
      }
    );


    await openFile(
      target
    );


  }
  
    // ===============================
  // The World Engine
  // ===============================
function getOpenDepth(
  itemPath: string,
  items: VaultItem[]
): number {

  let depth = 0;

  function scan(
    entries: VaultItem[]
  ) {

    for (const item of entries) {

      if (
        item.type === "folder" &&
        item.expanded &&
        itemPath.startsWith(
          item.path
        )
      ) {

        depth++;

      }

      if (
        item.children
      ) {

        scan(
          item.children
        );

      }

    }

  }

  scan(items);

  return depth;

}
  function renderItems(

  items: VaultItem[],

  depth = 0

) {

  return items.map(

    (item) => {

      const openDepth =
        getOpenDepth(
          item.path,
          contents
        );

      return (

        <div key={item.path}>

          <div

            id={`vault-item-${item.path}`}

            className="vault-item"
onContextMenu={(event) => {

  event.preventDefault();

  setContextMenu({

    x: event.clientX,

    y: event.clientY,

    item

  });

}}
            style={{

              marginLeft:
                `${depth * 18}px`,

              background:
                highlightedPath === item.path
                  ? "rgba(212,175,55,0.25)"
                  : undefined,

              border:
                highlightedPath === item.path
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
                  : undefined

            }}

            onClick={async () => {

              if (
                item.type === "folder"
              ) {

                await toggleFolder(
                  item.path
                );

              }

              else {

                await openFile(
                  item
                );

              }

            }}

          >

            {

              item.type === "folder"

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
                          : "normal"
                    }}
                  >

                    {
                      item.expanded
                        ? "▼"
                        : "▶"
                    }

                  </span>

                )

                : item.name.endsWith(".md")

                ? "📖"

                : item.name.endsWith(".png") ||
                  item.name.endsWith(".jpg") ||
                  item.name.endsWith(".jpeg") ||
                  item.name.endsWith(".webp") ||
                  item.name.endsWith(".gif")

                ? "🖼️"

                : item.name.endsWith(".pdf")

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
function scrollToVaultItem(
  path: string
) {

  requestAnimationFrame(() => {

    const element =
      document.getElementById(
        `vault-item-${path}`
      );

    if (!element) {

      return;

    }

    element.scrollIntoView({

      behavior: "smooth",

      block: "center"

    });

  });

} 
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

  setHighlightedPath(
    item.path
  );

  if (
    item.type === "folder"
  ) {

    await revealFolder(
      item.path
    );

    const children =
      await window.gardenOfMars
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

  scrollToVaultItem(
    item.path
  );

}

async function deleteItem(
  item: VaultItem
) {

  await window.gardenOfMars
    .deleteItem(
      item.path
    );

  await loadVault(
    vault!
  );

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

  let filePath = "";

  let content = "";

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

    filePath =
      `${targetFolder}\\${newItemName}.md`;

    content =
      `# ${newItemName}\n`;

    await window
      .gardenOfMars
      .createFile(
        filePath,
        content
      );

  }

  else {

    filePath =
      `${targetFolder}\\${newItemName}.pcs`;

    content =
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

  await loadVault(
    vault!
  );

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

        <aside
          className={
            sidebarOpen
              ? "sidebar"
              : "sidebar closed"
          }
        >


          {/* Library Header */}

          <div className="sidebar-header">


            <h3>
              📚 Library
            </h3>


            <button
              className="sidebar-toggle"
              onClick={() => {

                setSidebarOpen(false);

              }}
            >

              ◀

            </button>


          </div>


          {/* Open Vault */}

          <button
            className="vault-button"
            onClick={openVault}
          >

            Open Vault

          </button>


          {/* Archivist Status */}

          {
            vault && (

              <p className="archivist-status">

                {
                  archivistAwake
                    ? "✨ The Archivist is awake."
                    : "🌌 The Archivist is charting the stars..."
                }

              </p>

            )
          }


          {/* Vault Path */}

          {
            loading

              ? (

                <p className="vault-path">

                  Searching the stars...

                </p>

              )

              : vault

              ? (

                <p className="vault-path">

                  {vault}

                </p>

              )

              : (

                <p className="vault-path">

                  No world selected.

                </p>

              )

          }


          {/* Search */}

          <input
            className="search-bar"
            type="text"
            placeholder="🔎 Search the universe..."
            value={search}
            onChange={(event) => {

              setSearch(
                event.target.value
              );

            }}
          />


         {/* Search Results */}



<div className="search-results">

  <h3>
    SEARCH RESULTS
  </h3>

  {
    searchResults.length === 0 ? (

      <p
        style={{
          color: "#666",
          fontStyle: "italic"
        }}
      >
        No search results.
      </p>

    ) : (

      searchResults.map(
        (item) => (

         <div
  key={item.path}
  className="vault-item"
  onContextMenu={(event) => {

  event.preventDefault();

  setContextMenu({

    x: event.clientX,

    y: event.clientY,

    item

  });

}}
  onClick={async () => {

    if (item.type === "file") {

      await openFile(item);

    }

    else {
      setHighlightedPath(
  item.path
);
setTimeout(() => {

  setHighlightedPath(
    null
  );

}, 5000);
      await revealFolder(
  item.path
);

scrollToVaultItem(
  item.path
);

      const children =
  await window.gardenOfMars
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

  }}
>

  <span>

    {item.type === "folder"
      ? "📁 "
      : item.name.endsWith(".md")
      ? "📖 "
      : item.name.endsWith(".pdf")
      ? "📜 "
      : "📄 "}

  </span>

  {item.name}

</div>

        )
      )

    )
  }

</div>


<div
  className="vault-resizer"
  onMouseDown={startVaultResize}
/>


<div
  className="vault-contents"
  style={{
    height: `${vaultHeight}px`
  }}
>

            <h3>
              VAULT
            </h3>


            {
              renderItems(
                contents
              )
            }


          </div>


        </aside>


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

                <CodexEditor

                    value={currentTab.content}

                    onChange={(value) => {

                        updateCurrentTab({

                            content: value

                        });

                    }}

                />

            </div>

        ) : (

            <MarkdownRenderer

                content={
                    currentTab.content ?? ""
                }

                followThread={
                    followThread
                }

            />

        )

    ) : currentTab.type === "pcs" ? (

        <PCSRenderer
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

    ) : currentTab.type === "image" ||
         currentTab.type === "pdf" ? (

        <ArtifactViewer

            type={currentTab.type as any}

            data={
                currentTab.artifactData
            }

            name={
                currentTab.name
            }

        />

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

                                currentTab.backlinks.map(

                                    link => (

                                        <div

                                            key={link.path}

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