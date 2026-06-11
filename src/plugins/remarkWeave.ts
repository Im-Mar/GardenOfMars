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


        // Nothing for the Weave to discover
        if (
          !node.value.includes("[[")
        ) {
          return;
        }


        // Split while keeping links
        const pieces =
          node.value.split(
            /(!?\[\[.*?\]\])/g
          );


        const newNodes = pieces.map(
          (piece: string) => {


            // =========================
            // Is this a Weave thread?
            // =========================

            const match =
              piece.match(
                /^(!?)\[\[(.*?)\]\]$/
              );


            if (match) {

              const isEmbed =
                match[1] === "!";


              const raw =
                match[2];


              // =========================
              // Parse alias
              // [[Target|Display]]
              // =========================

              let target = raw;
              let display = raw;


              if (raw.includes("|")) {

                const parts =
                  raw.split("|");


                target =
                  parts[0].trim();

                display =
                  parts[1].trim();

              }


              // =========================
              // Parse headings
              // [[Page#Section]]
              // =========================

              let section = "";


              if (target.includes("#")) {

                const parts =
                  target.split("#");


                target =
                  parts[0].trim();


                section =
                  parts[1].trim();

              }


              console.log(
                "🕸️ The Weave discovered:",
                {
                  target,
                  display,
                  section,
                  embed: isEmbed,
                }
              );


              // Create a fake URL that
              // ReactMarkdown can catch
              return {

                type: "link",

                url:
                  "https://weave/" +
                  encodeURIComponent(
                    JSON.stringify({
                      target,
                      display,
                      section,
                      embed: isEmbed,
                    })
                  ),

                children: [
                  {
                    type: "text",
                    value: display,
                  },
                ],

              };

            }


            // Normal text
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