import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkWeave from "../plugins/remarkWeave";
import WeaveLink from "./WeaveLink";
import ArtifactEmbed from "./ArtifactEmbed";


type Props = {
  content: string;
  followThread: (name: string) => void;
};


type WeaveData = {
  target: string;
  display: string;
  section: string;
  embed: boolean;
};


function MarkdownRenderer({
  content,
  followThread,
}: Props) {

  return (

    <ReactMarkdown
      remarkPlugins={[
        remarkGfm,
        remarkWeave,
      ]}

      components={{

        a({ href, children }) {


          // ==========================
          // The Weave
          // ==========================

          if (
            href &&
            href.startsWith(
              "https://weave/"
            )
          ) {


            const encoded =
              href.replace(
                "https://weave/",
                ""
              );


            const weave: WeaveData =
              JSON.parse(
                decodeURIComponent(encoded)
              );


            console.log(
              "🌌 The Reader understands:",
              weave
            );


            // ==========================
            // Embedded threads
            // ==========================

            
if (weave.embed) {

  console.log(
    "🖼️ The Weave summons an artifact:",
    weave.target
  );

  return (
    <ArtifactEmbed
      target={weave.target}
    />
  );

}
           

            // ==========================
            // Normal thread
            // ==========================

            return (

              <WeaveLink
                text={weave.display}
                target={weave.target}
                onOpen={followThread}
              />

            );

          }


          // ==========================
          // Normal web links
          // ==========================

          return (

            <a
              href={href}
              target="_blank"
              rel="noreferrer"
            >

              {children}

            </a>

          );

        },

      }}

    >

      {content}

    </ReactMarkdown>

  );

}


export default MarkdownRenderer;