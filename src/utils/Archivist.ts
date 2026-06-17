import type { VaultItem } from "./context/ArchivistContext";


export function findThread(
  vaultIndex: VaultItem[],
  name: string
): VaultItem | undefined {

  console.log(
    "🔎 The Archivist searches for:",
    name
  );


  const query =
    name
      .trim()
      .replace(/\\/g, "/")
      .toLowerCase();


  const hasExtension =
    /\.[^/.]+$/.test(query);


  // ===============================
  // Exact artifact search
  // ===============================

  if (hasExtension) {

    const exact =
      vaultIndex.find(item =>
        item.type === "file" &&
        item.name.toLowerCase() === query
      );


    if (exact) {

      console.log(
        "✨ The Archivist found exact artifact:",
        exact.path
      );

      return exact;

    }

  }


  // ===============================
  // Prefer Markdown pages
  // ===============================

  const page =
    vaultIndex.find(item => {

      if (item.type !== "file") {

        return false;

      }


      const baseName =
        item.name
          .replace(/\.[^/.]+$/, "")
          .toLowerCase();


      return (
        baseName === query &&
        item.name
          .toLowerCase()
          .endsWith(".md")
      );

    });


  if (page) {

    console.log(
      "📖 The Archivist found a page:",
      page.path
    );

    return page;

  }


  // ===============================
  // Other artifacts
  // ===============================

  const artifact =
    vaultIndex.find(item => {

      if (item.type !== "file") {

        return false;

      }


      const baseName =
        item.name
          .replace(/\.[^/.]+$/, "")
          .toLowerCase();


      return baseName === query;

    });


  if (artifact) {

    console.log(
      "🖼️ The Archivist found an artifact:",
      artifact.path
    );

    return artifact;

  }


  // ===============================
  // Path links
  // ===============================

  const pathMatch =
    vaultIndex.find(item => {

      const path =
        item.path
          .replace(/\\/g, "/")
          .replace(/\.[^/.]+$/, "")
          .toLowerCase();


      return path.endsWith(query);

    });


  if (pathMatch) {

    console.log(
      "🧭 The Archivist followed a path:",
      pathMatch.path
    );

    return pathMatch;

  }


  console.warn(
    "🌑 No star matches the thread:",
    name
  );


  return undefined;

}