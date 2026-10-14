import { useQuinStoreWithDefault } from "@/store/StoreProvider.js";

export function useIsOfficeMode(): boolean {
  return useQuinStoreWithDefault((state) => state.interfaceMode === "office", false);
}
