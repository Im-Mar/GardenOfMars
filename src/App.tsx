import { useState, useEffect } from "react";
import MarkdownRenderer from "./components/MarkdownRenderer";
import "./App.css";

type VaultItem = {
  name: string;
  path: string;
  type: "file" | "folder";

  links?: string[];

  children?: VaultItem[];
  expanded?: boolean;
};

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

const [selectedFile, setSelectedFile] =
  useState<string | null>(null);


// The current text being read
const [fileText, setFileText] =
  useState("");


// The physical artifact being viewed
const [artifactPath, setArtifactPath] =
  useState<string | null>(null);


// What kind of artifact it is
const [fileType, setFileType] =
  useState<
    "markdown" |
    "image" |
    "pdf" |
    "unknown"
  >("markdown");


const [search, setSearch] =
  useState("");

const [loading, setLoading] =
  useState(true);


// Is the Archivist ready to guide us?
const [archivistAwake, setArchivistAwake] =
  useState(false);

  // ===============================
  // Search the Cosmos
  // ===============================

  const searchResults = search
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


          // Favor Markdown pages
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

  async function loadVault(path: string) {

    // The Archivist sleeps while
    // he maps the universe.
    setArchivistAwake(false);


    const files =
      await window.gardenOfMars
        .readDirectory(path);


    setVault(path);
    setContents(files);


    // Wake the Archivist
    window.gardenOfMars
      .scanVault(path)

      .then((index) => {

        setVaultIndex(index);

console.log(
  "🕸️ First threaded star:",
  index.find(
    item =>
      item.links &&
      item.links.length > 0
  )
);


        console.log(
          "🌌 Archivist indexed:",
          index.length,
          "stars"
        );


        setArchivistAwake(true);


        console.log(
          "✨ The Archivist awakens."
        );

      });


    // Clear previous page
    setSelectedFile(null);
    setFileText("");

  }


  // ===============================
  // Open a New World
  // ===============================

  async function openVault() {

    const selected =
      await window.gardenOfMars
        .openVault();


    if (selected) {

      await loadVault(selected);


      await window.gardenOfMars
        .saveSetting(
          "lastVault",
          selected
        );

    }

  }

    // ===============================
  // Restore Previous World
  // ===============================

  useEffect(() => {

    async function restoreVault() {

      const lastVault =
        await window.gardenOfMars
          .getSetting("lastVault");


      if (lastVault) {

        await loadVault(lastVault);

      }


      setLoading(false);

    }


    restoreVault();

  }, []);


  // ===============================
  // Expand / Collapse Folders
  // ===============================

  async function toggleFolder(
    folder: VaultItem
  ) {

    const updateItems = async (
      items: VaultItem[]
    ): Promise<VaultItem[]> => {

      const result: VaultItem[] = [];


      for (const item of items) {


        if (item.path === folder.path) {


          if (!item.expanded) {


            const children =
              item.children ??
              await window.gardenOfMars
                .readDirectory(item.path);


            result.push({

              ...item,

              expanded: true,

              children,

            });


          } else {


            result.push({

              ...item,

              expanded: false,

            });


          }


        } else {


          result.push({

            ...item,

            children: item.children
              ? await updateItems(
                  item.children
                )
              : undefined,

          });


        }

      }


      return result;

    };


    setContents(
      await updateItems(contents)
    );

  }


  // ===============================
// Open a Page in the Codex
// ===============================

async function openFile(item: VaultItem) {

  if (item.type !== "file") {
    return;
  }


  const extension =
    item.name
      .split(".")
      .pop()
      ?.toLowerCase();


  // ===============================
  // Markdown Documents
  // ===============================

  if (
    extension === "md"
  ) {

    const text =
      await window.gardenOfMars.readFile(
        item.path
      );


    setFileType("markdown");

    setArtifactPath(null);


    setSelectedFile(
      item.name
    );


    setFileText(
      text
    );


    console.log(
      "📖 The Codex reveals:",
      item.name
    );


    return;
  }


  // ===============================
  // Images
  // ===============================

  if (
    extension === "png" ||
    extension === "jpg" ||
    extension === "jpeg" ||
    extension === "gif" ||
    extension === "webp"
  ) {

    setFileType(
      "image"
    );


    setArtifactPath(
      item.path
    );


    setSelectedFile(
      item.name
    );


    setFileText(
      ""
    );


    console.log(
      "🖼️ A painting is revealed:",
      item.name
    );


    return;
  }


  // ===============================
  // PDF Scrolls
  // ===============================

  if (
    extension === "pdf"
  ) {

    setFileType(
      "pdf"
    );


    setArtifactPath(
      item.path
    );


    setSelectedFile(
      item.name
    );


    setFileText(
      ""
    );


    console.log(
      "📜 An ancient scroll is revealed:",
      item.name
    );


    return;
  }


  // ===============================
  // Unknown Artifacts
  // ===============================

  setFileType(
    "unknown"
  );


  setArtifactPath(
    item.path
  );


  setSelectedFile(
    item.name
  );


  setFileText(
    ""
  );


  console.warn(
    "❓ The Codex does not understand this artifact:",
    item.name
  );

}

  // ===============================
  // Follow the Thread
  // ===============================

  async function followThread(name: string) {

  if (!archivistAwake) {

    console.warn(
      "🌌 The Archivist is still charting the stars."
    );

    return;
  }


  console.log(
    "🌌 The Weave seeks:",
    name
  );


  // ===============================
  // Prepare the search
  // ===============================

  const query =
    name
      .replace(".md", "")
      .trim()
      .toLowerCase();


  let target =
    vaultIndex.find((item) => {

      if (item.type !== "file") {
        return false;
      }


      // ===============================
      // Match the file name
      // ===============================

      const fileName =
        item.name
          .replace(/\.[^/.]+$/, "")
          .toLowerCase();


      return fileName === query;

    });


  // ===============================
  // If not found, try folder paths
  // ===============================

  if (!target) {

    target =
      vaultIndex.find((item) => {

        if (item.type !== "file") {
          return false;
        }


        const normalizedPath =
          item.path
            .replace(/\\/g, "/")
            .replace(/\.[^/.]+$/, "")
            .toLowerCase();


        return normalizedPath.endsWith(
          query
        );

      });

  }


  // ===============================
  // The Door Opens
  // ===============================

  if (target) {

    console.log(
      "🚪 The Door opens:",
      target.path
    );


    await openFile(target);


    console.log(
      "📖 The Codex reveals:",
      target.name
    );


  } else {


    console.warn(
      "❌ The Weave cannot find:",
      name
    );


    console.log(
      "Nearby stars:",
      vaultIndex
        .filter(item =>
          item.type === "file"
        )
        .map(item => item.name)
        .filter(file =>
          file.toLowerCase()
            .includes(query)
        )
        .slice(0, 10)
    );

  }

}
    // ===============================
  // Render the Living Vault
  // ===============================

  function renderItems(
    items: VaultItem[],
    depth = 0
  ) {

    return items.map((item) => (

      <div key={item.path}>

        <div
          className="vault-item"
          style={{
            paddingLeft:
              `${depth * 20}px`,
          }}
          onClick={() => {

            if (
              item.type === "folder"
            ) {

              toggleFolder(item);

            } else {

              openFile(item);

            }

          }}
        >

          {
            item.type === "folder"
              ? item.expanded
                ? "▼"
                : "▶"
              : "📄"
          }{" "}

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

    ));

  }


  // ===============================
  // The World Engine
  // ===============================

  return (

    <div className="app">

      <header className="header">

        <h1>
          GARDEN OF MARS
        </h1>

        <h2>
          The World Engine
        </h2>

      </header>


      <aside className="sidebar">


        <button
          className="vault-button"
          onClick={openVault}
        >
          Open Vault
        </button>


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


        {
          searchResults.length > 0 && (

            <div className="search-results">

              <h3>
                SEARCH RESULTS
              </h3>


              {
                searchResults.map(
                  (item) => (

                    <div
                      key={item.path}
                      className="vault-item"
                      onClick={() => {

                        if (
                          item.type === "file"
                        ) {

                          openFile(item);

                        }

                      }}
                    >

                      {
                        item.type === "folder"
                          ? "📂"

                          : item.name.endsWith(".md")
                          ? "📖"

                          : item.name.endsWith(".png") ||
                            item.name.endsWith(".jpg") ||
                            item.name.endsWith(".jpeg")
                          ? "🖼️"

                          : item.name.endsWith(".xlsx")
                          ? "📊"

                          : "📄"
                      }

                      {" "}

                      {item.name}


                      <div className="search-path">

                        {
                          item.path
                            .replace(
                              vault ?? "",
                              ""
                            )
                            .replaceAll(
                              "\\",
                              " / "
                            )
                        }

                      </div>


                    </div>

                  )
                )
              }


            </div>

          )
        }


        <div className="vault-contents">

          <h3>
            VAULT
          </h3>


          {
            renderItems(contents)
          }


        </div>


      </aside>


      <main className="reader">

{
  selectedFile ? (

    <>

      <h2>
        {selectedFile}
      </h2>


      {/* ===============================
          Markdown Pages
      =============================== */}

      {
        fileType === "markdown" && (

          <div className="markdown-content">

            <MarkdownRenderer
              content={fileText}
              followThread={followThread}
            />

          </div>

        )
      }


      {/* ===============================
          Images
      =============================== */}

      {
        fileType === "image" &&
        artifactPath && (

          <div className="artifact-view">

            <img
              src={`file://${artifactPath}`}
              alt={selectedFile}
              className="artifact-image"
            />

          </div>

        )
      }


      {/* ===============================
          PDF Scrolls
      =============================== */}

      {
        fileType === "pdf" &&
        artifactPath && (

          <div className="artifact-view">

            <iframe
              src={`file://${artifactPath}`}
              className="artifact-pdf"
            />

          </div>

        )
      }


      {/* ===============================
          Unknown Artifacts
      =============================== */}

      {
        fileType === "unknown" && (

          <div className="empty-reader">

            The World Engine recognizes this artifact,
            but does not yet understand its nature.

          </div>

        )
      }

    </>

  ) : (

    <div className="empty-reader">

      {
        loading
          ? "Awakening the World Engine..."
          : "Select a page to begin reading your universe."
      }

    </div>

  )
}

</main>


      <footer className="footer">

        Garden of Mars v0.6.2 — The Archivist's Lantern

      </footer>


    </div>

  );

}


export default App;