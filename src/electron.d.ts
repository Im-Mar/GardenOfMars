export {};

type VaultItem = {
    name: string;
    path: string;
    type: "file" | "folder";
    links?: string[];
};

type RollRecord = {
    id: string;
    pcId?: string;
    pcName?: string;
    skill?: string;
    label?: string;

    dice: string;
    roll: number;
    modifier: number;
    modifierExpression?: string;
    total: number;

    advantage?: boolean;
    disadvantage?: boolean;

    timestamp: number;
};

declare global {
    interface Window {
        gardenOfMars: {
            setVaultPath: (
                path: string
            ) => Promise<boolean>;

            openVault: () => Promise<string | null>;

            saveFile: (
                path: string,
                content: string
            ) => Promise<boolean>;

            readDirectory: (
                path: string
            ) => Promise<VaultItem[]>;

            scanVault: (
                path: string
            ) => Promise<VaultItem[]>;

            getBacklinks: (
                page: string
            ) => Promise<string[]>;

            readFile: (
                path: string
            ) => Promise<string>;

            readArtifact: (
                path: string
            ) => Promise<string | null>;

            saveSetting: (
                key: string,
                value: string
            ) => Promise<void>;

            getSetting: (
                key: string
            ) => Promise<string | null>;

            createFile: (
                path: string,
                content: string
            ) => Promise<boolean>;

            findVaultFile: (
                relativePath: string
            ) => Promise<string | null>;

            createFolder: (
                path: string
            ) => Promise<boolean>;

            renameItem: (
                oldPath: string,
                newPath: string
            ) => Promise<boolean>;

            deleteItem: (
                path: string
            ) => Promise<boolean>;

            // ================================================
            // Roll History
            // ================================================

            getRollHistory: () =>
                Promise<RollRecord[]>;

            addRollHistory: (
                roll: RollRecord
            ) => Promise<boolean>;

            clearRollHistory: () =>
                Promise<boolean>;
        };
    }
}