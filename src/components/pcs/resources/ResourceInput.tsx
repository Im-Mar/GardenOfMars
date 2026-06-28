import { useState } from "react";

type Props = {

    onCommit: (change: number) => void;

};

export default function ResourceInput({

    onCommit

}: Props) {

    const [value, setValue] =

        useState("");

    function commit() {

        const text = value.trim();

        //--------------------------------
        // Must start with + or -
        //--------------------------------

        if (

            !text.startsWith("+") &&

            !text.startsWith("-")

        ) {

            return;

        }

        const amount = Number(text);

        if (

            Number.isNaN(amount)

        ) {

            return;

        }

        onCommit(amount);

        setValue("");

    }

    const valid =

        value.startsWith("+") ||

        value.startsWith("-");

    return (

        <div className="resource-input">

            <input

                type="text"

                value={value}

                placeholder="+5  or  -12"

                onChange={(event) =>

                    setValue(

                        event.target.value

                    )

                }

                onKeyDown={(event) => {

                    if (

                        event.key === "Enter"

                    ) {

                        commit();

                    }

                }}

            />

            <button

                onClick={commit}

            >

                Commit

            </button>

            {

                value.length > 0 &&

                !valid && (

                    <span className="resource-warning">

                        + or - ??

                    </span>

                )

            }

        </div>

    );

}