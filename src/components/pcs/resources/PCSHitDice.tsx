import type {
    HitDiePool,
} from "../../../resources/restSystem";

import "./rest.css";


// ============================================================
// Types
// ============================================================

type Props = {
    pools:
        HitDiePool[];

    onSpend:
        (
            pool:
                HitDiePool
        ) => void |
            Promise<void>;
};


// ============================================================
// Component
// ============================================================

export default function PCSHitDice({
    pools,
    onSpend,
}: Props) {

    if (
        pools.length ===
        0
    ) {

        return (

            <p
                className="pcs-hit-dice-empty"
            >
                No class hit dice available.
            </p>

        );

    }


    return (

        <div
            className="pcs-hit-dice-list"
        >

            {
                pools.map(
                    pool => (

                        <div
                            key={
                                pool.id
                            }
                            className="pcs-hit-die-row"
                        >

                            <div
                                className="pcs-hit-die-identity"
                            >

                                <strong>
                                    {
                                        pool.className
                                    }
                                </strong>

                                <span>
                                    d{
                                        pool.die
                                    }
                                </span>

                            </div>


                            <div
                                className="pcs-hit-die-count"
                            >

                                <strong>
                                    {
                                        pool.current
                                    }
                                    {" / "}
                                    {
                                        pool.maximum
                                    }
                                </strong>

                                <span>
                                    remaining
                                </span>

                            </div>


                            <div
                                className="pcs-hit-die-notation"
                            >
                                {
                                    pool.current
                                }
                                d{
                                    pool.die
                                }
                            </div>


                            <button
                                type="button"
                                disabled={
                                    pool.current <=
                                    0
                                }
                                onClick={() => {
                                    void onSpend(
                                        pool
                                    );
                                }}
                                title={
                                    `Spend 1d${pool.die} and heal by the roll + CON`
                                }
                            >
                                🎲 Spend & Heal
                            </button>

                        </div>

                    )
                )
            }


            <p
                className="pcs-hit-dice-note"
            >
                Spending a Hit Die rolls that class die + CON and heals HP up to its maximum.
                Long Rest currently restores all spent Hit Dice.
            </p>

        </div>

    );

}
