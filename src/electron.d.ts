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
      openVault: () => Promise<string | null>;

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

getSetting: (
  key: string
) => Promise<string | null>;
    };
  }
}
