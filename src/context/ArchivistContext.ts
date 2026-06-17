import { createContext, useContext } from "react";


export type VaultItem = {
  name: string;
  path: string;
  type: "file" | "folder";
};


const ArchivistContext =
  createContext<VaultItem[]>([]);


export function useArchivist() {

  return useContext(
    ArchivistContext
  );

}


export default ArchivistContext;