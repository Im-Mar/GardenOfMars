import type {
  ParsedFeature,
} from "./parseFeatures";

export function getUnlockedFeatures(
  features: ParsedFeature[],
  className: string,
  classLevel: number
) {

  return features.filter(
    (feature) => {

      const tags =
        feature.tags;

      if (
        !tags.className
      ) {
        return false;
      }

      if (
        tags.className.toLowerCase() !==
        className.toLowerCase()
      ) {
        return false;
      }

      return (
        (tags.level || 0)
        <= classLevel
      );

    }
  );

}