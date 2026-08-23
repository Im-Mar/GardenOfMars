import type {
    VaultLikeItem,
    VaultResolution,
} from "./types";

import {
    resolveVaultReferenceFast,
} from "./vaultFastIndex";


function stripExtension(
    value: string
): string {

    return value.replace(
        /\.[^/.]+$/,
        ""
    );

}


function basename(
    value: string
): string {

    const normalized =
        value.replace(
            /\\/g,
            "/"
        );


    return normalized
        .split("/")
        .pop() ??
        normalized;

}


export function displayReferenceName(
    reference: string
): string {

    return stripExtension(
        basename(
            reference
        )
    );

}


export function resolveVaultReference(
    reference: string,
    vault: VaultLikeItem[],
    allowedExtensions?: string[]
): VaultResolution {

    return resolveVaultReferenceFast(
        reference,
        vault,
        allowedExtensions
    );

}
