import { useState } from "react";
import ReactMarkdown from "react-markdown";
import "./App.css";

type VaultItem = {
  name: string;
  path: string;
  type: "file" | "folder";
  children?: VaultItem[];
  expanded?: boolean;
};

function App() {
  const [vault, setVault] = useState<string | null>(null);
  const [contents, setContents] = useState<VaultItem[]>([]);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [fileText, setFileText] = useState("");

  async function openVault() {
    const selected = await window.gardenOfMars.openVault();

    if (selected) {
      const files = await window.gardenOfMars.readDirectory(selected);

      setVault(selected);
      setContents(files);
      setSelectedFile(null);
      setFileText("");
    }
  }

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

    const updated = await updateItems(contents);
    setContents(updated);
  }

  async function openFile(item: VaultItem) {
    if (item.type !== "file") return;

    const text = await window.gardenOfMars.readFile(item.path);

    setSelectedFile(item.name);
    setFileText(text);
  }

  function renderItems(items: VaultItem[], depth = 0) {
    return items.map((item) => (
      <div key={item.path}>
        <div
          className="vault-item"
          style={{ paddingLeft: `${depth * 20}px` }}
          onClick={() => {
            if (item.type === "folder") {
              toggleFolder(item);
            } else {
              openFile(item);
            }
          }}
        >
          {item.type === "folder"
            ? item.expanded
              ? "▼"
              : "▶"
            : "📄"}{" "}
          {item.name}
        </div>

        {item.expanded &&
          item.children &&
          renderItems(item.children, depth + 1)}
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
        <button className="vault-button" onClick={openVault}>
          Open Vault
        </button>

        {vault && <p className="vault-path">{vault}</p>}

        <div className="vault-contents">
          <h3>VAULT</h3>
          {renderItems(contents)}
        </div>
      </aside>

      <main className="reader">
        {selectedFile ? (
          <>
            <h2>{selectedFile}</h2>

            <div className="markdown-content">
              <ReactMarkdown>
                {fileText}
              </ReactMarkdown>
            </div>
          </>
        ) : (
          <div className="empty-reader">
            Select a file to begin reading your universe.
          </div>
        )}
      </main>

      <footer className="footer">
        Garden of Mars v0.3.0 — The First Codex
      </footer>
    </div>
  );
}

export default App;