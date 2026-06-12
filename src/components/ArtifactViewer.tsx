type Props = {
  type: "image" | "pdf";
  source: string;
  name: string;
};


function ArtifactViewer({
  type,
  source,
  name,
}: Props) {


  if (type === "image") {

    return (
      <img
        src={source}
        alt={name}
        className="artifact-image"
      />
    );

  }


  if (type === "pdf") {

    return (
      <iframe
        src={source}
        className="artifact-pdf"
      />
    );

  }


  return null;

}


export default ArtifactViewer;