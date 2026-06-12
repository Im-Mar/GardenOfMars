import {
  useEffect,
  useState,
} from "react";

import ArtifactViewer from "./ArtifactViewer";

import {
  useArchivist,
} from "../context/ArchivistContext";

import {
  findThread,
} from "../utils/Archivist";


type ArtifactType =
  "image" |
  "pdf";


type Props = {
  target: string;
};


function ArtifactEmbed({
  target,
}: Props) {


  const vaultIndex =
    useArchivist();


  const [source, setSource] =
    useState<string | null>(null);


  const [type, setType] =
    useState<ArtifactType | null>(null);


  useEffect(() => {


    async function summonArtifact() {


      console.log(
        "🌌 Summoning embedded artifact:",
        target
      );


      const thread =
        findThread(
          vaultIndex,
          target
        );


      if (!thread) {


        console.warn(
          "❌ Embedded artifact lost:",
          target
        );


        return;

      }


      const extension =
        thread.name
          .split(".")
          .pop()
          ?.toLowerCase();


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


        setType("image");


      }


      // ===============================
      // PDFs
      // ===============================

      else if (
        extension === "pdf"
      ) {


        setType("pdf");


      }


      // ===============================
      // Not a supported artifact
      // ===============================

      else {


        console.warn(
          "📜 Embedded pages are coming soon:",
          target
        );


        return;


      }


      const artifact =
        await window.gardenOfMars.readArtifact(
          thread.path
        );


      if (!artifact) {


        console.error(
          "🔥 The artifact vanished:",
          target
        );


        return;


      }


      setSource(artifact);


    }


    summonArtifact();


  }, [
    target,
    vaultIndex,
  ]);


  // ===============================
  // Loading
  // ===============================

  if (!source) {


    return (

      <div className="embedded-loading">

        🌌 Summoning artifact...

      </div>

    );


  }


  // ===============================
  // Reveal Artifact
  // ===============================

  return (

    <div className="artifact-embed">

      <ArtifactViewer
        type={type!}
        source={source}
        name={target}
      />

    </div>

  );

}


export default ArtifactEmbed;