export type VaultItem = {
    name: string;
    path: string;
    type: "file" | "folder";

    links?: string[];
    children?: VaultItem[];
    expanded?: boolean;
};