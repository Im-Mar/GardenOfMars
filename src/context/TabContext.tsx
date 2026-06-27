import {
    createContext,
    useContext
} from "react";

import type {
    VaultItem
} from "./ArchivistContext";

export type OpenTab = {

    id: string;

    name: string;

    path: string;

    type:
        | "markdown"
        | "pcs"
        | "image"
        | "pdf"
        | "unknown";

    content: string;

    artifactData: string | null;

    backlinks: VaultItem[];

    editMode: boolean;

    saveStatus:
        | "saved"
        | "saving"
        | "unsaved";

};

type TabContextType = {

    tabs: OpenTab[];

    selectedTabId: string | null;

    setTabs: React.Dispatch<
        React.SetStateAction<OpenTab[]>
    >;

    setSelectedTabId:
        React.Dispatch<
            React.SetStateAction<
                string | null
            >
        >;

};

const TabContext =
createContext<TabContextType>(
null as any
);

export function useTabs() {

    return useContext(
        TabContext
    );

}

export default TabContext;