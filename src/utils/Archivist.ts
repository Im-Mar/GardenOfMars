import type { VaultItem } from "../context/ArchivistContext";

import {

    byName,

    byFullName,

} from "./ArchivistIndex";

export function findThread(

    _vault: VaultItem[],

    name: string

): VaultItem | undefined {

    console.log(

        "🔎 The Archivist searches for:",

        name

    );

    const query =
        name
            .trim()
            .toLowerCase();

    //--------------------------------------------------
    // Explicit filename
    //--------------------------------------------------

    if (
        /\.[^/.]+$/.test(query)
    ) {

        const exact =
            byFullName.get(query);

        if (exact) {

            console.log(

                "✨ Exact artifact:",

                exact.path

            );

            return exact;

        }

    }

    //--------------------------------------------------
    // Wiki page
    //--------------------------------------------------

    const page =
        byName.get(query);

    if (page) {

        console.log(

            "📖 Page:",

            page.path

        );

        return page;

    }

    console.warn(

        "🌑 Nothing found:",

        name

    );

    return undefined;

}