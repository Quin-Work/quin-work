import { useLuanStoreWithDefault } from "@/store/StoreProvider.js";

export function useIsOfficeMode(): boolean {
  return useLuanStoreWithDefault((state) => state.interfaceMode === "office", false);
}
