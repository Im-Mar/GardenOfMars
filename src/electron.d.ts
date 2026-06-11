export {};

type VaultItem = {
  name: string;
  path: string;
  type: "file" | "folder";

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
) => Promise<
  {
    name: string;
    path: string;
    type: "file" | "folder";
  }[]
>;
      readFile: (
        path: string
      ) => Promise<string>;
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
