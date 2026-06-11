import { visit } from "unist-util-visit";

export default function remarkWeave() {
  return (tree: any) => {
    visit(
      tree,
      "text",
      (
        node: any,
        index: number | undefined,
        parent: any
      ) => {

        if (
          index === undefined ||
          !parent
        ) {
          return;
        }

        if (!node.value.includes("[[")) {
          return;
        }

        const pieces =
          node.value.split(
            /(\[\[.*?\]\])/g
          );

        const newNodes =
          pieces.map((piece: string) => {

            const match =
              piece.match(/\[\[(.*?)\]\]/);

            if (match) {

              const name = match[1];

              return {
                type: "link",
                url: `https://weave/${encodeURIComponent(name)}`,
                children: [
                  {
                    type: "text",
                    value: name,
                  },
                ],
              };
            }

            return {
              type: "text",
              value: piece,
            };
          });

        parent.children.splice(
          index,
          1,
          ...newNodes
        );
      }
    );
  };
}