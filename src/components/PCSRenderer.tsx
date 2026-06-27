import { useEffect, useState } from "react";
import * as yaml from "js-yaml";
import {
  parseFeatures
} from "../utils/parseFeatures";
import MarkdownRenderer
from "./MarkdownRenderer";
import {
  getUnlockedFeatures
} from "../utils/getUnlockedFeatures";
import { useArchivist } from "../context/ArchivistContext";
import CollapsibleSection
from "./CollapsibleSection";

type Props = {

    content: string;

    filePath?: string | null;

    followThread: (
        name: string
    ) => void;

    onSave?: (
        content: string
    ) => void;

    editMode: boolean;

};

 function PCSRenderer({
    content,
    filePath,
    onSave,
    followThread,
    editMode
}: Props) {
  const vaultIndex = useArchivist();


const [
  pcsData,
  setPCSData
] = useState<any>(null);

const [
  notesText,
  setNotesText
] = useState("");
const [
  ancestryMarkdown,
  setAncestryMarkdown
] = useState("");

const [
  professionMarkdown,
  setProfessionMarkdown
] = useState("");
const [
  unlockedFeatures,
  setUnlockedFeatures
] = useState<any[]>([]);
  // ===============================
  // Split YAML + Notes
  // ===============================

  const parts =
    content.split("---");

  if (
    parts.length < 3
  ) {

    return (

      <div className="pcs-sheet">

        <pre>
          {content}
        </pre>

      </div>

    );

  }

  const yamlText =
    parts[1];

  const notes =
    parts
      .slice(2)
      .join("---");
function findVaultPage(
  pageName: string
) {

  return vaultIndex.find(
    item =>

      item.type === "file" &&

      item.name
        .replace(".md", "")
        .toLowerCase() ===
      pageName
        .toLowerCase()

  );

}
  // ===============================
  // Parse PCS Data
  // ===============================

  let data: any = {};

  try {

    data =
      yaml.load(
        yamlText
      ) || {};

  }

  catch (error) {

    return (

      <div
        className="pcs-error"
      >

        Failed to parse PCS file.

        <pre>
          {
            String(error)
          }
        </pre>

      </div>

    );

  }
useEffect(() => {

  if (
    pcsData === null
  ) {

    setPCSData(
      structuredClone(
        data
      )
    );

    setNotesText(
      notes.trim()
    );

  }

}, [
  pcsData,
  data,
  notes
]);
const overview =
  pcsData?.overview || {};
useEffect(() => {

  async function loadPages() {

    // ==================
    // Ancestry
    // ==================

    if (
      overview.ancestry
    ) {

      const file =
        findVaultPage(
          overview.ancestry
        );

      if (file) {

        const markdown =
          await window
            .gardenOfMars
            .readFile(
              file.path
            );

        setAncestryMarkdown(
          markdown
        );

      }

    }

    // ==================
    // Profession
    // ==================

    if (
      overview.profession
    ) {

      const file =
        findVaultPage(
          overview.profession
        );

      if (file) {

        const markdown =
          await window
            .gardenOfMars
            .readFile(
              file.path
            );

        setProfessionMarkdown(
          markdown
        );

      }

    }

  }

  loadPages();

}, [
  overview.ancestry,
  overview.profession,
  vaultIndex
]);
  // ===============================
  // Overview
  // ===============================

  

const classes =
  pcsData?.classes || [];

const stats =
  pcsData?.stats || {};
  const skills =
  pcsData?.skills || {};

  // ===============================
  // Player Level
  // ===============================
const playerLevel =
  classes.reduce(
    (
      total: number,
      current: any
    ) =>
      total +
      (current.level || 0),
    0
  );
  

  
  // ===============================
  // Primary Class
  // ===============================

  let primaryClass:
  any = null;

  for (
    const cls
    of classes
  ) {

    if (
      !primaryClass ||
      cls.level >
        primaryClass.level
    ) {

      primaryClass =
        cls;

    }

  }

  // ===============================
  // Stat Modifier
  // ===============================

  function getModifier(
    score: number
  ) {

    return Math.floor(
      (score - 10) / 2
    );

  }

  function formatMod(
    mod: number
  ) {

    if (mod >= 0) {

      return `+${mod}`;

    }

    return `${mod}`;

  }
function updateOverview(
  key: string,
  value: string
) {

  setPCSData(
    (previous: any) => ({

      ...previous,

      overview: {

        ...previous.overview,

        [key]: value,

      },

    })
  );

}
function updateStat(
  key: string,
  value: number
) {

  setPCSData(
    (previous: any) => ({

      ...previous,

      stats: {

        ...previous.stats,

        [key]: value,

      },

    })
  );

}
function updateClassName(
  index: number,
  value: string
) {

  setPCSData(
    (previous: any) => {

      const updated =
        [...previous.classes];

      updated[index] = {

        ...updated[index],

        name: value,

      };

      return {

        ...previous,

        classes: updated,

      };

    }
  );

}


    
function updateClassLevel(
  index: number,
  value: number
) {

  value =
    Math.max(
      1,
      Math.min(
        20,
        value
      )
    );

  setPCSData(
    (previous: any) => {

      const updated =
        [...previous.classes];

      updated[index] = {

        ...updated[index],

        level: value,

      };

      return {

        ...previous,

        classes: updated,

      };

    }
  );

}
function addClass() {

  setPCSData(
    (previous: any) => ({

      ...previous,

      classes: [

        ...previous.classes,

        {

          name: "",

          level: 1,

        },

      ],

    })
  );

}
function removeClass(
  index: number
) {

  setPCSData(
    (previous: any) => ({

      ...previous,

      classes:
        previous.classes.filter(
          (
            _: any,
            i: number
          ) =>
            i !== index
        ),

    })
  );

}
function buildPCSContent() {

  if (!pcsData) {
    return content;
  }

  const yamlSection =
    yaml.dump(pcsData);

  return (
    "---\n" +
    yamlSection +
    "---\n\n" +
    notesText
  );

}

useEffect(() => {

  if (
    !pcsData ||
    !filePath
  ) {
    return;
  }

  const timer =
    setTimeout(
      async () => {

        const newContent =
          buildPCSContent();

        try {

          await window
            .gardenOfMars
            .saveFile(
              filePath,
              newContent
            );

          onSave?.(
            newContent
          );

          console.log(
            "💾 PCS Saved"
          );

        }

        catch (error) {

          console.error(
            "Failed to save PCS",
            error
          );

        }

      },

      500
    );

  return () =>
    clearTimeout(
      timer
    );

}, 

[
  pcsData,
  notesText,
  filePath
]);
useEffect(() => {

  async function loadFeatures() {

    if (!classes.length) {

      setUnlockedFeatures([]);

      return;

    }

    const allFeatures = [];

    for (
      const cls of classes
    ) {

      if (!cls.name) {
        continue;
      }

      const classPath =
        `Player Options/Classes/${cls.name}/${cls.name}.md`;
console.log(
  "🧪 Looking for:",
  classPath
);
      try {

        const markdown =
          await window
            .gardenOfMars
            .findVaultFile(
              classPath
            );
console.log(
  "🧪 Markdown:",
  markdown
);
        if (!markdown) {
          continue;
        }

        const features =
          parseFeatures(
            markdown
          );
console.log(
  "🧪 Parsed:",
  features
);
        const unlocked =
          getUnlockedFeatures(
            features,
            cls.name,
            cls.level
          );
console.log(
  "🧪 Unlocked:",
  unlocked
);
        allFeatures.push({

          className:
            cls.name,

          level:
            cls.level,

          features:
            unlocked,

        });

      }

      catch (error) {

        console.error(
          "Failed to load class",
          cls.name,
          error
        );

      }

    }

    setUnlockedFeatures(
      allFeatures
    );

  }

  loadFeatures();

}, [classes]);
function getProficiencyBonus(
  primaryClassLevel: number
) {

  if (primaryClassLevel >= 17) return 6;
  if (primaryClassLevel >= 13) return 5;
  if (primaryClassLevel >= 9) return 4;
  if (primaryClassLevel >= 5) return 3;

  return 2;

}
const proficiencyBonus =
  getProficiencyBonus(
    primaryClass?.level || 1
  );
  function getSkillModifier(
  abilityScore: number,
  proficiency: string
) {

  const abilityMod =
    getModifier(
      abilityScore
    );

  switch (
    proficiency
  ) {

    case "half":
      return (
        abilityMod +
        Math.floor(
          proficiencyBonus / 2
        )
      );

    case "proficient":
      return (
        abilityMod +
        proficiencyBonus
      );

    case "expertise":
      return (
        abilityMod +
        proficiencyBonus * 2
      );

    default:
      return abilityMod;

  }

}
function updateSkill(
  skill: string,
  proficiency: string
) {

  setPCSData(
    (previous: any) => ({

      ...previous,

      skills: {

        ...previous.skills,

        [skill]: {

          proficiency,

        },

      },

    })
  );

}
const skillGroups = {

  str: [
  { key: "strSave", label: "Saving Throw" },
    { key: "athletics", label: "Athletics" },
    { key: "carryCapacity", label: "Carry Capacity" },
    { key: "push", label: "Push " },
    { key: "drag", label: "Drag" },
    { key: "lift", label: "Lift" },
    { key: "highJump", label: "High Jump" },
    { key: "longJump", label: "Long Jump" },
  ],

  dex: [
  { key: "dexSave", label: "Saving Throw" },
    { key: "acrobatics", label: "Acrobatics" },
    { key: "movementSpeed", label: "Movement Speed" },
    { key: "sleightOfHand", label: "Sleight of Hand" },
    { key: "stealth", label: "Stealth" },
  ],

  con: [
    { key: "conSave", label: "Saving Throw" },
    { key: "maxHp", label: "Maximum HP" },
    { key: "damageReduction", label: "Damage Reduction" },
  ],

  int: [
  { key: "intSave", label: "Saving Throw" },
    { key: "arcana", label: "Arcana" },
    { key: "history", label: "History" },
    { key: "investigation", label: "Investigation" },
    { key: "nature", label: "Nature" },
    { key: "religion", label: "Religion" },
  ],

  wis: [
  { key: "wisSave", label: "Saving Throw" },
    { key: "animalHandling", label: "Animal Handling" },
    { key: "insight", label: "Insight" },
    { key: "medicine", label: "Medicine" },
    { key: "perception", label: "Perception" },
    { key: "survival", label: "Survival" },
  ],

  cha: [
  { key: "chaSave", label: "Saving Throw" },
    { key: "deception", label: "Deception" },
    { key: "intimidation", label: "Intimidation" },
    { key: "performance", label: "Performance" },
    { key: "persuasion", label: "Persuasion" },
  ],

};
const abilityNames = {

  str: "STR",
  dex: "DEX",
  con: "CON",
  int: "INT",
  wis: "WIS",
  cha: "CHA",

};
function getPrimaryClassLevel() {

  return (
    primaryClass?.level || 1
  );

}
function getSkillEffect(
  skillKey: string,
  modifier: number
) {

  switch (
    skillKey
  ) {

    case "maxHp":

      return `+${
        modifier *
        getPrimaryClassLevel()
      } HP`;

    case "damageReduction":

      return `+${
        modifier
      } DR`;

    case "carryCapacity":

      return `+${
        modifier * 30
      } lbs`;

    case "push":

      return `+${
        modifier * 60
      } lbs`;

    case "drag":

      return `+${
        modifier * 60
      } lbs`;
      
    case "lift":

      return `+${
        modifier * 60
      } lbs`;

    case "highJump":

      return `+${
        modifier * 2
      } ft`;

    case "longJump":

      return `+${
        modifier * 4
      } ft`;

    case "movementSpeed":

      return `+${
        modifier * 5
      } ft`;

    default:

      return null;

  }

}
// ===============================
  // Render
  // ===============================

  return (

    <div
  className="pcs-sheet"
>

  

      {/* ====================== */}
      {/* Overview */}
      {/* ====================== */}

      <section
        className="pcs-card"
      >

        {

  editMode ? (

    <input

      value={
        overview.name || ""
      }

      onChange={(
        event
      ) => {

        updateOverview(
          "name",
          event.target.value
        );

      }}

      placeholder="Character Name"

    />

  ) : (

    <h2 className="pcs-name">
    {overview.name}
</h2>

  )

}

        <p>

          <strong>
            Player Level:
          </strong>

          {" "}

          {playerLevel}

        </p>

        {

          primaryClass && (

            <p>

              <strong>
                Primary Class:
              </strong>

              {" "}

              {
                primaryClass.name
              }

              {" "}

              (Lvl {

                primaryClass.level

              })

            </p>

          )

        }

       {

  editMode ? (

    <>

      <div>

        <label>
          Ancestry
        </label>

        <input

          value={
            overview.ancestry || ""
          }

          onChange={(event) =>

            updateOverview(
              "ancestry",
              event.target.value
            )

          }

        />

      </div>

      <div>

        <label>
          Profession
        </label>

        <input

          value={
            overview.profession || ""
          }

          onChange={(event) =>

            updateOverview(
              "profession",
              event.target.value
            )

          }

        />

      </div>

      <div>

        <label>
          Age
        </label>

        <input

          value={
            overview.age || ""
          }

          onChange={(event) =>

            updateOverview(
              "age",
              event.target.value
            )

          }

        />

      </div>

    </>

  ) : (

    <>

      <p>

        <strong>
          Ancestry:
        </strong>

        {" "}

        {
          overview.ancestry || "-"
        }

      </p>

      <p>

        <strong>
          Profession:
        </strong>

        {" "}

        {
          overview.profession || "-"
        }

      </p>

      <p>

        <strong>
          Age:
        </strong>

        {" "}

        {
          overview.age || "-"
        }

      </p>

    </>

  )

}

      </section>
      <CollapsibleSection
  title="Ancestry"
  defaultOpen={false}
>

  <MarkdownRenderer
    content={ancestryMarkdown}
    followThread={
  followThread ??
  (() => {})
}
  />

</CollapsibleSection>

<CollapsibleSection
  title="Profession"
  defaultOpen={false}
>

  

  <MarkdownRenderer
    content={
      professionMarkdown
    }
    followThread={
  followThread ??
  (() => {})
}
  />

</CollapsibleSection>
<CollapsibleSection
  title="Class Features"
>

 

  {

    unlockedFeatures.map(
      (
        classData: any,
        index: number
      ) => (

        <div
          key={index}
          style={{
            marginBottom: "16px",
          }}
        >

          <h4>

            {
              classData.className
            }

            {" "}

            (Lvl {

              classData.level

            })

          </h4>

          {

            classData.features.map(
  (
    feature: any,
    featureIndex: number
  ) => (

    <CollapsibleSection
  key={featureIndex}
  title={
    <MarkdownRenderer
  content={feature.name}
  followThread={
    followThread ??
    (() => {})
  }
/>
  }
  defaultOpen={false}
>

      <MarkdownRenderer
        content={feature.body}
        followThread={
  followThread ??
  (() => {})
}
      />

    </CollapsibleSection>

  )
)

          }

        </div>

      )
    )

  }

</CollapsibleSection>
      {/* ====================== */}
{/* Classes */}
{/* ====================== */}

<CollapsibleSection
  title="Classes"
>

 

  {

    editMode ? (

      <>

        {

          classes.map(
            (
              cls: any,
              index: number
            ) => (

              <div
                key={index}
                style={{
                  display: "flex",
                  gap: "10px",
                  marginBottom: "8px",
                }}
              >

                <input

                  value={
                    cls.name || ""
                  }

                  placeholder="Class"

                  onChange={(
                    event
                  ) =>

                    updateClassName(
                      index,
                      event.target.value
                    )

                  }

                />

                <input

                  type="number"

                  min={1}

                  max={20}

                  value={
                    cls.level || 1
                  }

                  onChange={(
                    event
                  ) =>

                    updateClassLevel(
                      index,
                      Number(
                        event.target.value
                      )
                    )

                  }

                />

                <button
                  onClick={() =>
                    removeClass(
                      index
                    )
                  }
                >

                  ✖

                </button>

              </div>

            )
          )

        }

        <button
          onClick={
            addClass
          }
        >

          + Add Class

        </button>

      </>

    ) : (

      classes.map(
        (
          cls: any,
          index: number
        ) => (

          <div
            key={index}
          >

            {
              cls.name
            }

            {" "}

            (Lvl {

              cls.level

            })

          </div>

        )
      )

    )

  }

</CollapsibleSection>

      {/* ====================== */}
      {/* Stats */}
      {/* ====================== */}

      <section
        className="pcs-card"
      >

        <h3>
          Stats
        </h3>

        <div>

  <strong>
    STR:
  </strong>

  {" "}

  {

    editMode ? (

      <input

        type="number"

        value={
          stats.str ?? 10
        }

        onChange={(event) =>

          updateStat(
            "str",
            Number(
              event.target.value
            )
          )

        }

      />

    ) : (

      <>

        {stats.str}

        {" ("}

        {

          formatMod(
            getModifier(
              stats.str || 10
            )
          )

        }

        {")"}

      </>

    )

  }

</div>

        <div>

  <strong>
    DEX:
  </strong>

  {" "}

  {

    editMode ? (

      <input

        type="number"

        value={
          stats.dex ?? 10
        }

        onChange={(event) =>

          updateStat(
            "dex",
            Number(
              event.target.value
            )
          )

        }

      />

    ) : (

      <>

        {stats.dex}

        {" ("}

        {

          formatMod(
            getModifier(
              stats.dex || 10
            )
          )

        }

        {")"}

      </>

    )

  }

</div>
        <div>

  <strong>
    CON:
  </strong>

  {" "}

  {

    editMode ? (

      <input

        type="number"

        value={
          stats.con ?? 10
        }

        onChange={(event) =>

          updateStat(
            "con",
            Number(
              event.target.value
            )
          )

        }

      />

    ) : (

      <>

        {stats.con}

        {" ("}

        {

          formatMod(
            getModifier(
              stats.con || 10
            )
          )

        }

        {")"}

      </>

    )

  }

</div>

        <div>

  <strong>
    INT:
  </strong>

  {" "}

  {

    editMode ? (

      <input

        type="number"

        value={
          stats.int ?? 10
        }

        onChange={(event) =>

          updateStat(
            "int",
            Number(
              event.target.value
            )
          )

        }

      />

    ) : (

      <>

        {stats.int}

        {" ("}

        {

          formatMod(
            getModifier(
              stats.int || 10
            )
          )

        }

        {")"}

      </>

    )

  }

</div>
        <div>

  <strong>
    WIS:
  </strong>

  {" "}

  {

    editMode ? (

      <input

        type="number"

        value={
          stats.wis ?? 10
        }

        onChange={(event) =>

          updateStat(
            "wis",
            Number(
              event.target.value
            )
          )

        }

      />

    ) : (

      <>

        {stats.wis}

        {" ("}

        {

          formatMod(
            getModifier(
              stats.wis || 10
            )
          )

        }

        {")"}

      </>

    )

  }

</div>

        <div>

  <strong>
    CHA:
  </strong>

  {" "}

  {

    editMode ? (

      <input

        type="number"

        value={
          stats.cha ?? 10
        }

        onChange={(event) =>

          updateStat(
            "cha",
            Number(
              event.target.value
            )
          )

        }

      />

    ) : (

      <>

        {stats.cha}

        {" ("}

        {

          formatMod(
            getModifier(
              stats.cha || 10
            )
          )

        }

        {")"}

      </>

    )

  }

</div>

      </section>
      
<CollapsibleSection
  title="Skills"
  defaultOpen={false}
>

  
{

  Object.entries(
    skillGroups
  ).map(
    ([
      ability,
      groupSkills
    ]) => (

      <div
        key={ability}
        style={{
          marginBottom: "20px",
        }}
      >

        <h4>

          {
            abilityNames[
              ability as keyof typeof abilityNames
            ]
          }

        </h4>

        {

          groupSkills.map(
            (skill) => {

              const proficiency =
                skills[
                  skill.key
                ]
                  ?.proficiency ||
                "none";

              let borderColor =
                "#444";

              if (
                proficiency ===
                "half"
              ) {

                borderColor =
                  "#cd7f32";

              }

              else if (
                proficiency ===
                "proficient"
              ) {

                borderColor =
                  "#c0c0c0";

              }

              else if (
                proficiency ===
                "expertise"
              ) {

                borderColor =
                  "#d4af37";

              }

              const score =
                stats[
                  ability
                ] || 10;

              const modifier =
                getSkillModifier(
                  score,
                  proficiency
                );

              return (

                <div

                  key={
                    skill.key
                  }

                  style={{

                    border:
                      `2px solid ${borderColor}`,

                    borderRadius:
                      "8px",

                    padding:
                      "8px",

                    marginBottom:
                      "6px",

                  }}

                >

                  {

                    editMode ? (

                      <>

                        <span>

                          {
                            skill.label
                          }

                        </span>

                        {" "}

                        <select

                          value={
                            proficiency
                          }

                          onChange={(
                            event
                          ) =>

                            updateSkill(
                              skill.key,
                              event.target.value
                            )

                          }

                        >

                          <option value="none">
                            None
                          </option>

                          <option value="half">
                            Half
                          </option>

                          <option value="proficient">
                            Proficient
                          </option>

                          <option value="expertise">
                            Expertise
                          </option>

                        </select>

                      </>

                    ) : (

                      <>

                        {

                          skill.label

                        }

                        {" ("}

                        {

                          ability.toUpperCase()

                        }

                        {") : "}

                        {formatMod(modifier)}

{

  getSkillEffect(
    skill.key,
    modifier
  ) && (

    <>
      {" "}
      (
      {
        getSkillEffect(
          skill.key,
          modifier
        )
      }
      )
    </>

  )

}

                      </>

                    )

                  }

                </div>

              );

            }
          )

        }

      </div>

    )
  )

}
</CollapsibleSection>
      
      {/* ====================== */}
      {/* Notes Placeholder */}
      {/* ====================== */}

      <section
        className="pcs-card"
      >

        <h3>
          Notes
        </h3>

        <pre>

          {notes.trim()}

        </pre>

      </section>

    </div>

  );

}

export default PCSRenderer;