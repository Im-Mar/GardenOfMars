import { useEffect, useState } from "react";
import ArtifactViewer from "./ArtifactViewer";
import MarkdownRenderer from "./MarkdownRenderer";

import { useArchivist } from "../context/ArchivistContext";
import { findThread } from "../utils/Archivist";


type Props = {
  target: string;
};


function ArtifactEmbed({
  target,
}: Props) {

  const vaultIndex =
    useArchivist();


  const [data, setData] =
    useState<string | null>(null);


  const [content, setContent] =
    useState("");


  const [type, setType] =
    useState<
      "image" |
      "pdf" |
      "markdown" |
      null
    >(null);


  useEffect(() => {

    async function summonArtifact() {

      console.log(
        "🌌 Summoning embedded artifact:",
        target
      );


      // Reset previous artifact
      setData(null);
      setContent("");


      // ===============================
      // Determine artifact type
      // ===============================

      const extension =
        target
          .split(".")
          .pop()
          ?.toLowerCase();


      let artifactType:
        "image" |
        "pdf" |
        "markdown";


      if (
        extension === "png" ||
        extension === "jpg" ||
        extension === "jpeg" ||
        extension === "gif" ||
        extension === "webp"
      ) {

        artifactType = "image";

      }

      else if (
        extension === "pdf"
      ) {

        artifactType = "pdf";

      }

      else {

        // No extension = assume Codex page
        artifactType = "markdown";

      }


      setType(
        artifactType
      );


      // ===============================
      // Ask the Archivist
      // ===============================

      const artifact =
        findThread(
          vaultIndex,
          target
        );


      if (!artifact) {

        console.error(
          "🔥 The Archivist cannot locate:",
          target
        );

        return;

      }


      console.log(
        "📚 The Archivist located:",
        artifact.path
      );


      // ===============================
      // Read Markdown
      // ===============================

      if (
        artifactType === "markdown"
      ) {

        const text =
          await window.gardenOfMars
            .readFile(
              artifact.path
            );


        setContent(
          text
        );


        console.log(
          "📖 The Codex is embedded:",
          target
        );


        return;

      }


      // ===============================
      // Read Image/PDF
      // ===============================

      const fileData =
        await window.gardenOfMars
          .readArtifact(
            artifact.path
          );


      if (!fileData) {

        console.error(
          "🔥 The artifact was lost:",
          artifact.path
        );

        return;

      }


      setData(
        fileData
      );


      console.log(
        "✨ Artifact summoned:",
        target
      );

    }


    summonArtifact();


  }, [
    target,
    vaultIndex
  ]);


  // ===============================
  // Loading states
  // ===============================

  if (!type) {

    return (
      <div className="embedded-loading">
        🌌 The Weave is forming...
      </div>
    );

  }


  if (
    type === "markdown"
  ) {

    if (!content) {

      return (
        <div className="embedded-loading">
          📖 Opening the Codex...
        </div>
      );

    }


    return (

      <div className="embedded-page">

        <MarkdownRenderer
    content={content}
    followThread={() => {}}
/>

      </div>

    );

  }


  if (!data) {

    return (
      <div className="embedded-loading">
        🖼️ Summoning artifact...
      </div>
    );

  }


  // ===============================
  // Display Image / PDF
  // ===============================

  return (

    <ArtifactViewer
      type={type}
      data={data}
      name={target}
    />

  );

}


export default ArtifactEmbed;