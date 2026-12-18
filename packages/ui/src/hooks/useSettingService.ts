/**
 * useSettingService —— 设置服务 hooks
 */
import { useState, useEffect, useCallback, useSyncExternalStore } from "react";
import {
  APP_RUNTIME_PREFERENCES_CHANGED_BROADCAST_CHANNEL,
  CUA_APP_GRANTS_CHANGED_CHANNEL,
  DEFAULT_BROWSER_USE_DEFAULT_BROWSER,
  type AppSettings,
  type BrowserUseDefaultBrowser,
} from "@quin/shared";
import type { ISettingService } from "@quin/services";
import { useServices } from "./useServices.js";
import { useOptionalBaseWorkspaceServices } from "./useWorkspaceServices.js";
import { usePlatform } from "./usePlatform.js";

export type SettingsSnapshot = {
  settings: AppSettings | null;
  loading: boolean;
  error: unknown | null;
};

export interface SettingsStore {
  snapshot: SettingsSnapshot;
  inflightRefresh: Promise<void> | null;
  listeners: Set<(snapshot: SettingsSnapshot) => void>;
}

// SettingsPage 外层与模型配置页内层可能分别绑定 Local/Remote Service；
// 共享一份 snapshot/inflight 会让一次 Environment 的刷新结果覆盖另一份事实源。
// 按 Service 实例隔离 store，保持同一 Environment 内的组件共享，同时阻断跨 Environment 串写。
const stores = new WeakMap<object, SettingsStore>();
const unavailableSettingsStore: SettingsStore = {
  snapshot: {
    settings: null,
    loading: true,
    error: null,
  },
  inflightRefresh: null,
  listeners: new Set(),
};

/** 供需要「无 ServiceProvider 也要安全读取」的调用方复用同一份快照；未注入服务时返回不可用快照。 */
export function getSettingsStore(settingService: ISettingService | undefined): SettingsStore {
  if (
    !settingService ||
    (typeof settingService !== "object" && typeof settingService !== "function")
  ) {
    return unavailableSettingsStore;
  }
  const existing = stores.get(settingService);
  if (existing) {
    return existing;
  }
  const created: SettingsStore = {
    snapshot: {
      settings: null,
      loading: true,
      error: null,
    },
    inflightRefresh: null,
    listeners: new Set(),
  };
  stores.set(settingService, created);
  return created;
}

function emitSettingsSnapshot(store: SettingsStore) {
  for (const listener of store.listeners) {
    listener(store.snapshot);
  }
}

export async function refreshSettingsStore(settingService: ISettingService | undefined) {
  const store = getSettingsStore(settingService);
  if (!settingService) {
    return;
  }
  if (store.inflightRefresh) {
    return store.inflightRefresh;
  }

  store.snapshot = {
    ...store.snapshot,
    loading: true,
    error: null,
  };
  emitSettingsSnapshot(store);

  store.inflightRefresh = (async () => {
    try {
      const result = await settingService.get();
      store.snapshot = {
        settings: result,
        loading: false,
        error: null,
      };
      emitSettingsSnapshot(store);
    } catch (error) {
      store.snapshot = {
        // 设置读取失败时保留旧快照，避免一次刷新错误把已可用的设置页降级为空状态。
        settings: store.snapshot.settings,
        loading: false,
        error,
      };
      emitSettingsSnapshot(store);
    }
  })().finally(() => {
    store.inflightRefresh = null;
  });

  return store.inflightRefresh;
}

/**
 * 只读「默认浏览器」偏好（`browserUseDefaultBrowser`）。
 * 无 ServiceProvider 的宿主（分享页 / 普通 Web）没有 base 设置服务，返回默认值 `iab`；
 * 消息外链左键的默认目标据此决定是否用内置浏览器面板。
 */
export function useDefaultBrowserPreference(): BrowserUseDefaultBrowser {
  const services = useOptionalBaseWorkspaceServices();
  const settingService = services?.settingService;
  const store = getSettingsStore(settingService);
  const subscribe = useCallback(
    (listener: () => void) => {
      store.listeners.add(listener);
      return () => store.listeners.delete(listener);
    },
    [store],
  );
  // 第三参给 SSR：消息 Markdown 会在 renderToStaticMarkup 下渲染（分享页/预览），
  // 缺 getServerSnapshot 会直接抛错并退化成客户端渲染。
  const snapshot = useSyncExternalStore(
    subscribe,
    () => store.snapshot,
    () => store.snapshot,
  );
  useEffect(() => {
    void refreshSettingsStore(settingService);
  }, [settingService]);
  return snapshot.settings?.browserUseDefaultBrowser ?? DEFAULT_BROWSER_USE_DEFAULT_BROWSER;
}

/** 获取和更新应用设置 */
export function useSettings() {
  const { botsService, broadcastService, settingService, quinAgentService } = useServices();
  const platform = usePlatform();
  const settingsStore = getSettingsStore(settingService);
  const [snapshot, setSnapshot] = useState<SettingsSnapshot>(settingsStore.snapshot);

  const refresh = useCallback(async () => {
    await refreshSettingsStore(settingService);
  }, [settingService]);

  useEffect(() => {
    const listener = (nextSnapshot: SettingsSnapshot) => {
      setSnapshot(nextSnapshot);
    };

    settingsStore.listeners.add(listener);
    setSnapshot(settingsStore.snapshot);
    void refresh();

    return () => {
      settingsStore.listeners.delete(listener);
    };
  }, [refresh, settingsStore]);

  useEffect(() => {
    return (
      platform.onSettingsChanged?.(() => {
        void refresh();
      }) ?? (() => {})
    );
  }, [platform, refresh]);

  useEffect(() => {
    // 应用授权表由**宿主**写入（确认框里点"始终允许"）：广播到了就重读设置。
    // 少了这一条，用户刚点完允许，设置页还拿着旧快照说"还没有允许过任何应用"。
    // 广播服务在独立的展示宿主（分享页 / 视觉评审 fixture）里可能缺席，缺了只是不刷新。
    const subscription = broadcastService?.onMessage?.((message) => {
      if (message.channel !== CUA_APP_GRANTS_CHANGED_CHANNEL) return;
      void refresh();
    });
    return () => {
      subscription?.dispose();
    };
  }, [broadcastService, refresh]);

  const update = useCallback(
    async (patch: Partial<AppSettings>) => {
      await settingService.update(patch);
      platform.syncAppSettings?.(patch);
      await refresh();
      if (
        typeof patch.askUserQuestionAutoResolutionEnabled === "boolean" ||
        typeof patch.modelIoFullRetentionEnabled === "boolean" ||
        typeof patch.pluginAutoRecommendationEnabled === "boolean"
      ) {
        const preferences = {
          askUserQuestionAutoResolutionEnabled:
            patch.askUserQuestionAutoResolutionEnabled ??
            settingsStore.snapshot.settings?.askUserQuestionAutoResolutionEnabled !== false,
          modelIoFullRetentionEnabled:
            patch.modelIoFullRetentionEnabled ??
            settingsStore.snapshot.settings?.modelIoFullRetentionEnabled === true,
          pluginAutoRecommendationEnabled:
            patch.pluginAutoRecommendationEnabled ??
            settingsStore.snapshot.settings?.pluginAutoRecommendationEnabled === true,
        };
        const syncResults = await Promise.allSettled([
          quinAgentService.syncAppRuntimePreferences(preferences),
          botsService.syncAppRuntimePreferences(preferences),
        ]);
        const syncError = syncResults.find(
          (result): result is PromiseRejectedResult => result.status === "rejected",
        )?.reason;
        await broadcastService.send({
          channel: APP_RUNTIME_PREFERENCES_CHANGED_BROADCAST_CHANNEL,
          payload: preferences,
        });
        if (syncError) {
          throw syncError;
        }
      }
    },
    [
      botsService,
      broadcastService,
      settingService,
      settingsStore,
      quinAgentService,
      platform,
      refresh,
    ],
  );

  return {
    settings: snapshot.settings,
    loading: snapshot.loading,
    error: snapshot.error,
    update,
    refresh,
  };
}

/** 最近项目列表的便捷 hook */
export function useRecentProjects() {
  const { settings, loading, update } = useSettings();
  return {
    recentProjects: settings?.recentProjects ?? [],
    loading,
    addProject: async (path: string) => {
      const current = settings?.recentProjects ?? [];
      const updated = [path, ...current.filter((p) => p !== path)].slice(0, 10);
      await update({ recentProjects: updated });
    },
  };
}
