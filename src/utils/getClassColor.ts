const classColors: Record<string, string> = {

    Artificer: "#8fc6d8",
    Barbarian: "#d44949",
    Bard: "#ff88cc",
    Bender: "#66ccff",
    Cleric: "#ffd85a",
    Druid: "#55bb55",
    Fighter: "#66c2ff",
    Monk: "#4aa3ff",
    Paladin: "#ffe066",
    Ranger: "#66dd66",
    Sorcerer: "#bb77ff",
    Tamer: "#66ddaa",
    Warlock: "#9d6bff",
    Wizard: "#6699ff"

};

export function getClassColor(
    className: string
): string {

    return (

        classColors[className]

        ??

        "#cccccc"

    );

}