import { createContext, useContext } from "react";
import type { VaultItem } from "../types/VaultItem";

export type { VaultItem };

const ArchivistContext =
    createContext<VaultItem[]>([]);

export function useArchivist() {
    return useContext(ArchivistContext);
}

export default ArchivistContext;