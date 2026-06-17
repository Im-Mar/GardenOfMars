import { useState, useEffect } from "react";

import MarkdownRenderer from "./components/MarkdownRenderer";
import ArtifactViewer from "./components/ArtifactViewer";

import { findThread } from "./utils/Archivist";

import ArchivistContext from "./context/ArchivistContext";

import "./App.css";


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


  // The visible World Tree
  const [contents, setContents] =
    useState<VaultItem[]>([]);


  // The Archivist's complete map
  const [vaultIndex, setVaultIndex] =
    useState<VaultItem[]>([]);


  // Current page/artifact
  const [selectedFile, setSelectedFile] =
    useState<string | null>(null);
const [
  selectedPath,
  setSelectedPath
] = useState<string | null>(
  null
);

  // Markdown text
  const [fileText, setFileText] =
    useState("");


  // Artifact data URI
  const [artifactPath, setArtifactPath] =
    useState<string | null>(null);


  // Artifact type
  const [fileType, setFileType] =
    useState<
      "markdown"
      | "image"
      | "pdf"
      | "unknown"
    >(
      "markdown"
    );

  //Backlinks
    const [
  backlinks,
  setBacklinks
] = useState<VaultItem[]>([]);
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
    setSelectedFile(null);

    setFileText("");

    setArtifactPath(null);


  }


  // ===============================
  // Open a New World
  // ===============================


  async function openVault() {


    const selected =
      await window.gardenOfMars
        .openVault();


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

  async function openFile(
    file: VaultItem
  ) {


    setSelectedFile(
      file.name
    );
setSelectedPath(
  file.path
);

    setArtifactPath(
      null
    );


    const extension =
      file.name
        .split(".")
        .pop()
        ?.toLowerCase();


    // ===============================
    // Markdown
    // ===============================

    if (
      extension === "md"
    ) {


      const text =
        await window.gardenOfMars
          .readFile(
            file.path
          );


      setFileType(
        "markdown"
      );


      setFileText(
        text
      );
const linkedBy =
  await findBacklinks(
    file
  );

setBacklinks(
  linkedBy
);

      console.log(
        "📖 The Codex reveals:",
        file.name
      );


      return;


    }


    // ===============================
    // Images
    // ===============================

    if (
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


      const data =
        await window.gardenOfMars
          .readArtifact(
            file.path
          );


      setFileType(
        "image"
      );


      setArtifactPath(
        data
      );


      console.log(
        "🖼️ A painting is revealed:",
        file.name
      );


      return;


    }


    // ===============================
    // PDFs
    // ===============================

    if (
      extension === "pdf"
    ) {


      const data =
        await window.gardenOfMars
          .readArtifact(
            file.path
          );


      setFileType(
        "pdf"
      );


      setArtifactPath(
        data
      );


      console.log(
        "📜 The Archivist retrieves an ancient scroll:",
        file.name
      );


      return;


    }


    // ===============================
    // Unknown
    // ===============================

    setFileType(
      "unknown"
    );


    console.warn(
      "❓ Unknown artifact:",
      file.name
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
  selectedPath

    ? selectedPath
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

  return (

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


          {
            selectedFile ? (

              <div className="reader-content">
<div className="breadcrumbs">

  {
    breadcrumbs.map(
      (
        crumb,
        index
      ) => (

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
    breadcrumbs.length - 1
    &&
    " > "
  }

</span>

      )
    )
  }

</div>

                <h2>

                  {selectedFile}

                </h2>


                {
  fileType === "markdown" ? (

    <MarkdownRenderer
      content={fileText}
      followThread={followThread}
    />

  ) : fileType === "image" || fileType === "pdf" ? (

    <ArtifactViewer
      type={fileType}
      data={artifactPath}
      name={selectedFile}
    />

  ) : (

    <p>
      ❓ This artifact cannot be displayed.
    </p>

  )
}
{
  backlinks.length > 0 && (

    <div className="backlinks">

      <h3>
        🔗 Referenced By
      </h3>

      {
        backlinks.map(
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

            )

            : (

              <div
                className="empty-reader"
              >

                {
                  loading

                    ? "Awakening the World Engine..."

                    : "Select a page to begin reading your universe."
                }


              </div>

            )
          }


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


    </ArchivistContext.Provider>

  );

}


export default App;