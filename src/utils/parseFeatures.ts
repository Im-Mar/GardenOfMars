import {
  parseFeatureTags,
} from "./parseFeatureTags";

import type {
  FeatureTags,
} from "./parseFeatureTags";

export type ParsedFeature = {

  name: string;

  body: string;

  tags: FeatureTags;

};

export function parseFeatures(
  markdown: string
): ParsedFeature[] {

  const features: ParsedFeature[] = [];

  const lines =
    markdown.split("\n");

  let currentTags = "";
let pendingTags = "";

  let currentName =
    "";

  let currentBody =
    "";

  for (
    const line of lines
  ) {

    const trimmed =
      line.trim();

    // ==========================
    // Tag
    // ==========================

    if (
  trimmed.startsWith("<") &&
  trimmed.endsWith(">")
) {

  pendingTags +=
    trimmed + "\n";

  continue;

}

    // ==========================
    // Feature Heading
    // ==========================

    if (
      trimmed.startsWith("## ")
    ) {

      if (
        currentName
      ) {

        features.push({

          name:
            currentName,

          body:
            currentBody.trim(),

          tags:
            parseFeatureTags(
              currentTags
            ),

        });

      }

      currentName =
  trimmed.replace(
    "## ",
    ""
  );

currentTags =
  pendingTags;

pendingTags =
  "";

currentBody =
  "";

      continue;

    }

    // ==========================
    // Feature Text
    // ==========================

    if (
      currentName
    ) {

      currentBody +=
        line + "\n";

    }

  }

  // ==========================
  // Last Feature
  // ==========================

  if (
    currentName
  ) {

    features.push({

      name:
        currentName,

      body:
        currentBody.trim(),

      tags:
        parseFeatureTags(
          currentTags
        ),

    });

  }

  return features;

}