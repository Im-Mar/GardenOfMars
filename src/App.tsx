import { useState } from "react";
import "./App.css";

type VaultItem = {
  name: string;
  path: string;
  type: "file" | "folder";
};

function App() {
  const [vault, setVault] = useState<string | null>(null);
  const [contents, setContents] = useState<VaultItem[]>([]);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [fileText, setFileText] = useState("");

  async function openVault() {
    const selected = await window.gardenOfMars.openVault();

    if (selected) {
      setVault(selected);

      const files = await window.gardenOfMars.readDirectory(selected);

      setContents(files);
      setSelectedFile(null);
      setFileText("");
    }
  }

  async function openFile(item: VaultItem) {
    if (item.type !== "file") return;

    const text = await window.gardenOfMars.readFile(item.path);

    setSelectedFile(item.name);
    setFileText(text);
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

        {vault && (
          <p className="vault-path">
            {vault}
          </p>
        )}

        <div className="vault-contents">
          <h3>VAULT</h3>

          {contents.map((item) => (
            <div
              key={item.path}
              className="vault-item"
              onClick={() => openFile(item)}
            >
              {item.type === "folder" ? "📁" : "📄"} {item.name}
            </div>
          ))}
        </div>
      </aside>

      <main className="reader">
        {selectedFile ? (
          <>
            <h2>{selectedFile}</h2>

            <pre>
              {fileText}
            </pre>
          </>
        ) : (
          <div className="empty-reader">
            Select a file to begin reading your universe.
          </div>
        )}
      </main>

      <footer className="footer">
        Garden of Mars v0.1.1 — The First Workspace
      </footer>

    </div>
  );
}

export default App;