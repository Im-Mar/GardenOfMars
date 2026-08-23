import {
    createContext,
    useContext,
    type ReactNode,
} from "react";

export type TagPCSRuntime = {
    pcPath?: string | null;
    pcName: string;
    pcData: unknown;
    commitPCSData: (
        data: unknown
    ) => void;
};

const TagPCSContext =
    createContext<TagPCSRuntime | null>(null);

type ProviderProps = {
    value: TagPCSRuntime;
    children: ReactNode;
};

export function TagPCSProvider({
    value,
    children,
}: ProviderProps) {
    return (
        <TagPCSContext.Provider value={value}>
            {children}
        </TagPCSContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTagPCS():
    TagPCSRuntime | null {
    return useContext(TagPCSContext);
}
