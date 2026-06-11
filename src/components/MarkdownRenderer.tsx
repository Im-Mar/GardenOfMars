import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkWeave from "../plugins/remarkWeave";
import WeaveLink from "./WeaveLink";

type Props = {
  content: string;
  followThread: (name: string) => void;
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

          if (
            href &&
            href.startsWith("https://weave/")
          ) {

            const name =
              decodeURIComponent(
                href.replace(
                  "https://weave/",
                  ""
                )
              );

            return (
              <WeaveLink
                text={name}
                onOpen={followThread}
              />
            );
          }

          return (
            <a href={href}>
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