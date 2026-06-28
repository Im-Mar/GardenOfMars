type Props = {

    current: number;

    maximum: number;

    color: string;

};

export default function ResourceBar({

    current,

    maximum,

    color

}: Props) {

    const percent =

        maximum <= 0

            ? 0

            : Math.min(

                100,

                Math.max(

                    0,

                    (current / maximum) * 100

                )

            );

    return (

        <div className="resource-bar">

            <div

                className="resource-bar-fill"

                style={{

                    width: `${percent}%`,

                    background: color

                }}

            />

        </div>

    );

}