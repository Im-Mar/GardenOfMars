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
  const [vault, setVault] = useState<string | null>(null);
  const [contents, setContents] = useState<VaultItem[]>([]);
  const [vaultIndex, setVaultIndex] = useState<VaultItem[]>([]);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [fileText, setFileText] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const searchResults = search
  ? vaultIndex
      .map((item) => {
        const name = item.name.toLowerCase();
        const query = search.toLowerCase();

        let score = 0;


        // Exact match
        if (name === query) {
          score = 100;
        }

        // Starts with query
        else if (name.startsWith(query)) {
          score = 75;
        }

        // Contains query
        else if (name.includes(query)) {
          score = 50;
        }

        // No match
        else {
          return null;
        }


        // Prefer markdown files
        if (name.endsWith(".md")) {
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
        (result) =>
          result!.item
      )

  : [];

  // ===============================
  // Vault Loading + Archivist
  // ===============================

  async function loadVault(path: string) {
    const files = await window.gardenOfMars.readDirectory(path);

    setVault(path);
    setContents(files);

    // Wake the Archivist in the background
    window.gardenOfMars
      .scanVault(path)
      .then((index) => {
        setVaultIndex(index);

        console.log(
          "Archivist indexed:",
          index.length,
          "items"
        );
      });

    setSelectedFile(null);
    setFileText("");
  }

  async function openVault() {
    const selected =
      await window.gardenOfMars.openVault();

    if (selected) {
      await loadVault(selected);

      await window.gardenOfMars.saveSetting(
        "lastVault",
        selected
      );
    }
  }

  // ===============================
  // Restore previous world
  // ===============================

  useEffect(() => {
    async function restoreVault() {
      const lastVault =
        await window.gardenOfMars.getSetting(
          "lastVault"
        );

      if (lastVault) {
        await loadVault(lastVault);
      }

      setLoading(false);
    }

    restoreVault();
  }, []);

  // ===============================
  // Folder Expansion
  // ===============================

  async function toggleFolder(folder: VaultItem) {
    const updateItems = async (
      items: VaultItem[]
    ): Promise<VaultItem[]> => {

      const result: VaultItem[] = [];

      for (const item of items) {
        if (item.path === folder.path) {

          if (!item.expanded) {

            const children =
              item.children ??
              await window.gardenOfMars.readDirectory(item.path);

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
              ? await updateItems(item.children)
              : undefined,
          });

        }
      }

      return result;
    };

    setContents(await updateItems(contents));
  }

  // ===============================
  // File Reading
  // ===============================

  async function openFile(item: VaultItem) {
    if (item.type !== "file") return;

    const text =
      await window.gardenOfMars.readFile(item.path);

    setSelectedFile(item.name);
    setFileText(text);
  }

// ===============================
// Follow the Thread
// ===============================

async function followThread(name: string) {

  console.log(
    "🌌 The Weave seeks:",
    name
  );

  const normalizedSearch =
    name
      .replace(".md", "")
      .trim()
      .toLowerCase();


  const target = vaultIndex.find((item) => {

    if (item.type !== "file") {
      return false;
    }


    const normalizedFileName =
      item.name
        .replace(".md", "")
        .trim()
        .toLowerCase();


    return normalizedFileName === normalizedSearch;

  });


  if (target) {

    console.log(
      "🚪 The Door opens:",
      {
        name: target.name,
        path: target.path,
      }
    );


    try {

      await openFile(target);

      console.log(
        "📖 The Codex reveals:",
        target.name
      );

    } catch (error) {

      console.error(
        "🔥 The Door failed to open:",
        error
      );

    }

  } else {

    console.warn(
      "❌ The Weave cannot find:",
      name
    );


    console.log(
      "Closest matches:",
      vaultIndex
        .filter(item =>
          item.type === "file" &&
          item.name
            .toLowerCase()
            .includes(
              normalizedSearch
            )
        )
        .slice(0, 10)
        .map(item => item.name)
    );

  }

}

  // ===============================
  // Vault Tree Renderer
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
            paddingLeft: `${depth * 20}px`
          }}
          onClick={() => {
            if (item.type === "folder") {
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

  return (
    <div className="app">

      <header className="header">
        <h1>GARDEN OF MARS</h1>
        <h2>The World Engine</h2>
      </header>

      <aside className="sidebar">

        <button
          className="vault-button"
          onClick={openVault}
        >
          Open Vault
        </button>

        {
          loading ? (
            <p className="vault-path">
              Searching the stars...
            </p>
          ) : vault ? (
            <p className="vault-path">
              {vault}
            </p>
          ) : (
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
          onChange={(e) => setSearch(e.target.value)}
        />
{
  searchResults.length > 0 && (
    <div className="search-results">

      <h3>SEARCH RESULTS</h3>

      {
        searchResults.map((item) => (
          <div
            key={item.path}
            className="vault-item"
            onClick={() => {
              if (item.type === "file") {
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

            {item.name}
            <div className="search-path">
  {item.path
    .replace(vault ?? "", "")
    .replaceAll("\\", " / ")}
</div>
          </div>
        ))
      }

    </div>
  )
}
        <div className="vault-contents">
          <h3>VAULT</h3>

          {renderItems(contents)}

        </div>

      </aside>

      <main className="reader">

        {
          selectedFile ? (
            <>
              <h2>
                {selectedFile}
              </h2>

              <div className="markdown-content">
  <MarkdownRenderer
    content={fileText}
    followThread={followThread}
  />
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
          )
        }

      </main>

      <footer className="footer">
        Garden of Mars v0.5.4 — The Weave
      </footer>

    </div>
  );
}

export default App;