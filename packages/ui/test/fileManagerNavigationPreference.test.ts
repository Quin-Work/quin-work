import type { IBroadcastService } from "@quin/services";
import { beforeEach, describe, expect, it } from "vitest";
import { createQuinStore } from "@/store/index.js";
import { FILE_MANAGER_NAVIGATION_PREFERENCES_STORAGE_KEY } from "@/store/fileManagerNavPrefs.js";

const localStorageState = new Map<string, string>();

Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: {
    getItem: (key: string) => localStorageState.get(key) ?? null,
    setItem: (key: string, value: string) => {
      localStorageState.set(key, value);
    },
    removeItem: (key: string) => {
      localStorageState.delete(key);
    },
    clear: () => {
      localStorageState.clear();
    },
  },
});

Object.defineProperty(globalThis, "document", {
  configurable: true,
  value: {
    documentElement: {
      classList: {
        contains: () => false,
        toggle: () => {},
      },
    },
  },
});

const mockBroadcastService: IBroadcastService = {
  send: async () => {},
  onMessage: () => ({ dispose: () => {} }),
};

function isNavigationOpen(
  store: ReturnType<typeof createQuinStore>,
  workspaceKey: string,
): boolean {
  return store.getState().fileManagerNavigationOpenByWorkspace[workspaceKey] ?? true;
}

describe("file manager navigation preference", () => {
  beforeEach(() => {
    localStorageState.clear();
  });

  it("同一 workspace 跨 store 重建恢复最后显隐状态", () => {
    const firstStore = createQuinStore(mockBroadcastService);

    firstStore.getState().setFileManagerNavigationOpen("workspace-a", false);

    expect(isNavigationOpen(firstStore, "workspace-a")).toBe(false);
    expect(isNavigationOpen(createQuinStore(mockBroadcastService), "workspace-a")).toBe(false);
  });

  it("不同 workspace 各自保存显隐状态", () => {
    const store = createQuinStore(mockBroadcastService);

    store.getState().setFileManagerNavigationOpen("workspace-a", false);

    expect(isNavigationOpen(store, "workspace-a")).toBe(false);
    expect(isNavigationOpen(store, "workspace-b")).toBe(true);

    store.getState().setFileManagerNavigationOpen("workspace-b", false);
    store.getState().setFileManagerNavigationOpen("workspace-a", true);

    expect(isNavigationOpen(store, "workspace-a")).toBe(true);
    expect(isNavigationOpen(store, "workspace-b")).toBe(false);
  });

  it("损坏或非法持久化数据回退为默认展开", () => {
    localStorageState.set(FILE_MANAGER_NAVIGATION_PREFERENCES_STORAGE_KEY, "not-json");
    expect(isNavigationOpen(createQuinStore(mockBroadcastService), "workspace-a")).toBe(true);

    localStorageState.set(
      FILE_MANAGER_NAVIGATION_PREFERENCES_STORAGE_KEY,
      JSON.stringify({ "workspace-a": "false", "workspace-b": false }),
    );
    const store = createQuinStore(mockBroadcastService);

    expect(isNavigationOpen(store, "workspace-a")).toBe(true);
    expect(isNavigationOpen(store, "workspace-b")).toBe(false);
  });

  it("空白 workspace key 不会写入偏好", () => {
    const store = createQuinStore(mockBroadcastService);

    store.getState().setFileManagerNavigationOpen("   ", false);

    expect(store.getState().fileManagerNavigationOpenByWorkspace).toEqual({});
    expect(localStorageState.get(FILE_MANAGER_NAVIGATION_PREFERENCES_STORAGE_KEY)).toBeUndefined();
  });
});
