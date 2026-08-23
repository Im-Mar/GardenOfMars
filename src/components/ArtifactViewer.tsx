type Props = {
  type: "image" | "pdf";
  data: string | null;
  name: string | null;
};


function ArtifactViewer({
  type,
  data,
  name,
}: Props) {


  if (!data) {

    return (
      <p>
        🔥 The artifact could not be summoned.
      </p>
    );

  }


  if (type === "image") {

    return (
      <img
        src={data}
        alt={name ?? "Artifact"}
        className="artifact-image"
      />
    );

  }


  if (type === "pdf") {

    return (

        <iframe
            src={data}
            title={name ?? "PDF"}
            className="artifact-pdf"
        />

    );

}


  return null;

}


export default ArtifactViewer;