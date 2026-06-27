export type FeatureTags = {

  className?: string;

  level?: number;

  passive?: boolean;

  unlimited?: boolean;

  spellPointCost?: number | "pb";

  kiPointCost?: number | "pb";

  healthCost?: number | "pb";

  uses?: number | "pb";

  recharge?:
    | "longRest"
    | "shortRest"
    | "longOrShortRest"
    | "dawn"
    | "dusk"
    | "turn";

  turnRecharge?: number;

  activeAtOnce?:
    | number
    | "pb";

};

export function parseFeatureTags(
  text: string
): FeatureTags {

  const tags: FeatureTags = {};

 const matches =
  [...text.matchAll(
    /<([^>]+)>/g
  )].map(
    match => `<${match[1]}>`
  );

  for (
    const tag of matches
  ) {

    const clean =
      tag
        .replace("<", "")
        .replace(">", "")
        .toLowerCase();

    // ==========================
    // Classes
    // ==========================

    const classMatch =
      clean.match(
        /^(artificer|barbarian|bard|bender|cleric|druid|fighter|monk|paladin|ranger|rogue|sorcerer|tamer|warlock|wizard)lvl(\d+)$/
      );

    if (
      classMatch
    ) {

      tags.className =
        classMatch[1];

      tags.level =
        Number(
          classMatch[2]
        );

      continue;

    }

    // ==========================
    // Passive
    // ==========================

    if (
      clean === "passive"
    ) {

      tags.passive =
        true;

      continue;

    }

    // ==========================
    // Unlimited
    // ==========================

    if (
      clean === "unlimited"
    ) {

      tags.unlimited =
        true;

      continue;

    }

    // ==========================
    // SP Cost
    // ==========================

    let match =
      clean.match(
        /^spc(\d+)$/
      );

    if (match) {

      tags.spellPointCost =
        Number(
          match[1]
        );

      continue;

    }

    if (
      clean === "pbspc"
    ) {

      tags.spellPointCost =
        "pb";

      continue;

    }

    // ==========================
    // KP Cost
    // ==========================

    match =
      clean.match(
        /^kpc(\d+)$/
      );

    if (match) {

      tags.kiPointCost =
        Number(
          match[1]
        );

      continue;

    }

    if (
      clean === "pbkpc"
    ) {

      tags.kiPointCost =
        "pb";

      continue;

    }

    // ==========================
    // HP Cost
    // ==========================

    match =
      clean.match(
        /^hpc(\d+)$/
      );

    if (match) {

      tags.healthCost =
        Number(
          match[1]
        );

      continue;

    }

    if (
      clean === "pbhpc"
    ) {

      tags.healthCost =
        "pb";

      continue;

    }

    // ==========================
    // Active At Once
    // ==========================

    match =
      clean.match(
        /^(\d+)aao$/
      );

    if (match) {

      tags.activeAtOnce =
        Number(
          match[1]
        );

      continue;

    }

    if (
      clean === "pbaao"
    ) {

      tags.activeAtOnce =
        "pb";

      continue;

    }

    // ==========================
    // Uses
    // ==========================

    match =
      clean.match(
        /^(\d+)plr$/
      );

    if (match) {

      tags.uses =
        Number(
          match[1]
        );

      tags.recharge =
        "longRest";

      continue;

    }

    if (
      clean === "pbplr"
    ) {

      tags.uses =
        "pb";

      tags.recharge =
        "longRest";

      continue;

    }

    match =
      clean.match(
        /^(\d+)psr$/
      );

    if (match) {

      tags.uses =
        Number(
          match[1]
        );

      tags.recharge =
        "shortRest";

      continue;

    }

    if (
      clean === "pbpsr"
    ) {

      tags.uses =
        "pb";

      tags.recharge =
        "shortRest";

      continue;

    }

    match =
      clean.match(
        /^(\d+)pr$/
      );

    if (match) {

      tags.uses =
        Number(
          match[1]
        );

      tags.recharge =
        "longOrShortRest";

      continue;

    }

    if (
      clean === "pbpr"
    ) {

      tags.uses =
        "pb";

      tags.recharge =
        "longOrShortRest";

      continue;

    }

    match =
      clean.match(
        /^(\d+)pdam$/
      );

    if (match) {

      tags.uses =
        Number(
          match[1]
        );

      tags.recharge =
        "dawn";

      continue;

    }

    match =
      clean.match(
        /^(\d+)pdpm$/
      );

    if (match) {

      tags.uses =
        Number(
          match[1]
        );

      tags.recharge =
        "dusk";

      continue;

    }

    match =
      clean.match(
        /^(\d+)pt$/
      );

    if (match) {

      tags.uses =
        Number(
          match[1]
        );

      tags.recharge =
        "turn";

      continue;

    }

    // ==========================
    // Turn Recharge
    // ==========================

    match =
      clean.match(
        /^(\d+)tr$/
      );

    if (match) {

      tags.turnRecharge =
        Number(
          match[1]
        );

      continue;

    }

  }

  return tags;

}