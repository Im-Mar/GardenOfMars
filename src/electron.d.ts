export {};

type VaultItem = {
  name: string;

  path: string;

  type: "file" | "folder";

  // The Weave threads this star touches
  links?: string[];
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

deleteItem: (
  path: string
) => Promise<boolean>;
getSetting: (
  key: string
) => Promise<string | null>;
    };
  }
}
