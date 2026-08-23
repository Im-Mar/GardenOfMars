import type { VaultItem } from "../context/ArchivistContext";

export const byPath = new Map<string, VaultItem>();

export const byName = new Map<string, VaultItem>();

export const byFullName = new Map<string, VaultItem>();

export function buildArchivistIndex(
    vault: VaultItem[]
) {

    byPath.clear();
    byName.clear();
    byFullName.clear();

    for (const item of vault) {

        byPath.set(
            item.path.toLowerCase(),
            item
        );

        if (item.type !== "file") {
            continue;
        }

        const fullName =
            item.name.toLowerCase();

        byFullName.set(
            fullName,
            item
        );

        const baseName =
            fullName.replace(
                /\.[^/.]+$/,
                ""
            );

        if (fullName.endsWith(".md")) {

            byName.set(
                baseName,
                item
            );

        }

        else if (!byName.has(baseName)) {

            byName.set(
                baseName,
                item
            );

        }

    }

}