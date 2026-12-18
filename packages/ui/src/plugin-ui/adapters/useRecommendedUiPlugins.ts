import { useEffect, useMemo, useRef, useState } from "react";
import { useServices } from "@/hooks/useServices.js";
import { useScopedPluginManagementStore } from "@/store/pluginManagementStore.js";
import { buildStoreItems, isItemBusy, type StorePluginItem } from "@/settings/pluginStoreListing.js";
import { useUiPluginRecommendations } from "@/plugin-ui/adapters/useUiPluginRecommendations.js";
import { invalidateDeferredDraftSessionForSkillChange } from "@/lib/quinDraftSkillInvalidation.js";
import { refreshSharedSkillStoreForWorkspace } from "@/lib/skillStoreRefresh.js";
import { logger } from "@/logger.js";

/**
 * 推荐曝光读取完整市场目录；安装和启用继续由现有管理 store 与 CLI 负责。
 *
 * Quin 差异（与上游同义）：上游把插件管理 service 包一层 `withPluginTelemetry` 再传给
 * management 方法；Quin 零遥测，直接用原 service，操作本身的失败仍由 store.error 呈现。
 */
/**
 * 服务端没有下发推荐时的本地兜底：官方市场的四个文档面板。
 * 上游完全依赖 `clientConfig.uiPluginRecommendations`；Quin 的服务端可能不下发该字段，
 * 会让起始页「应用插件」整块空掉，因此按固定 pluginId 从官方市场清单里取（不额外联网）。
 * 一旦服务端下发了推荐，仍以服务端清单为准。
 */
const FALLBACK_OFFICIAL_UI_PLUGIN_IDS = [
  "pdf@zcode-plugins-official",
  "presentations@zcode-plugins-official",
  "spreadsheets@zcode-plugins-official",
  "documents@zcode-plugins-official",
] as const;

export function useRecommendedUiPlugins(target: {
  workspacePath: string;
  workspaceIdentity?: string;
  sessionId: string | null;
  paneId?: string;
  remoteSessionId?: string | null;
}) {
  const { pluginManagementService: service, skillsService, pluginUiBridgeService: bridge } =
    useServices();
  const store = useScopedPluginManagementStore(service);
  const state = store();
  const { recommendations, loading: configLoading } = useUiPluginRecommendations(true);
  const key = JSON.stringify([
    target.workspacePath,
    target.workspaceIdentity,
    target.sessionId,
    target.paneId,
    target.remoteSessionId,
  ]);
  const context = useMemo(() => ({ key, service }), [key, service]);
  const current = useRef<typeof context | null>(context);
  current.current = context;
  const [ready, setReady] = useState<typeof context>();
  const [failure, setFailure] = useState<{ context: typeof context; message: string }>();
  useEffect(() => {
    let active = true;
    current.current = context;
    setReady(undefined);
    // 草稿 / 空态也要展示推荐：目录来自工作区级市场清单，不依赖会话是否存在。
    if (service) {
      void store
        .getState()
        .initialize({
          workspacePath: target.workspacePath,
          workspaceIdentity: target.workspaceIdentity,
          pluginService: service,
        })
        .then(() => {
          if (active) setReady(context);
        });
    }
    return () => {
      active = false;
      current.current = null;
    };
  }, [context, service, store, target.workspaceIdentity, target.workspacePath, target.sessionId]);
  const items = ready === context ? buildStoreItems(state) : [];
  // 服务端有推荐就用推荐；没有时退回官方文档四件套（只取市场清单里已存在的条目）。
  const effectiveRecommendations: readonly { pluginId: string; surfaceId: string }[] =
    recommendations.length > 0
      ? recommendations
      : ready === context
        ? FALLBACK_OFFICIAL_UI_PLUGIN_IDS.flatMap((pluginId) =>
            items.some((item) => item.id === pluginId) ? [{ pluginId, surfaceId: "" }] : [],
          )
        : [];
  const entries = effectiveRecommendations.flatMap((entry, index) => {
    const item = items.find((candidate) => candidate.id === entry.pluginId);
    if (
      !item ||
      effectiveRecommendations.findIndex(
        (candidate) =>
          candidate.pluginId === entry.pluginId && candidate.surfaceId === entry.surfaceId,
      ) !== index
    )
      return [];
    return [{ ...entry, item }];
  });
  // 已安装插件优先展示；稳定排序保留各组原有的推荐顺序，暂停的插件仍算已安装。
  entries.sort((a, b) => Number(b.item.installed) - Number(a.item.installed));
  const isCurrent = () => current.current === context;
  const prepare = async (item: StorePluginItem) => {
    // 读取 store 的即时状态，同插件重复点击被拦截，其他插件不受影响。
    if (!isCurrent() || !service || isItemBusy(item, store.getState())) return;
    setFailure(undefined);
    try {
      const management = store.getState();
      const succeeded = !item.installed
        ? item.restorable
          ? await management.restoreBuiltin(item.id, service)
          : await management.installPlugin(item.name, item.marketplace, service, "user")
        : await management.setEnabled(item.id, true, service, "workspace");
      if (!succeeded) {
        const message = store.getState().error;
        if (message && isCurrent()) setFailure({ context, message });
        return;
      }
      if (!item.installed) {
        await invalidateDeferredDraftSessionForSkillChange({
          ...target,
          reason: "settings-plugin-enabled",
        });
        await refreshSharedSkillStoreForWorkspace({ ...target, skillsService });
      }
      // 成功只刷新安装/启用态，不替用户打开面板；旧目标完成也不能打开新会话。
    } catch (error) {
      if (isCurrent()) {
        const message = error instanceof Error ? error.message : String(error);
        logger.warn("[plugin-ui] 推荐插件操作失败", { pluginId: item.id, message });
        setFailure({ context, message });
      }
    }
  };
  const resolveSurface = async (pluginId: string, surfaceId: string) => {
    if (!bridge) return null;
    try {
      const surfaces = await bridge.listSurfaces({
        workspacePath: target.workspacePath,
        workspaceIdentity: target.workspaceIdentity,
      });
      if (!isCurrent()) return undefined;
      // 兜底条目没有 surfaceId（服务端没给推荐）：取该插件的第一个面板。
      return surfaceId
        ? (surfaces.find(
            (surface) => surface.pluginId === pluginId && surface.id === surfaceId,
          ) ?? null)
        : (surfaces.find((surface) => surface.pluginId === pluginId) ?? null);
    } catch (error) {
      if (!isCurrent()) return undefined;
      logger.warn("[plugin-ui] 推荐面板读取失败", { pluginId, message: String(error) });
      return null;
    }
  };
  return {
    entries,
    loading: Boolean(service) && (configLoading || ready !== context),
    resolveSurface,
    prepare,
    isBusy: (item: StorePluginItem) => isItemBusy(item, state),
    error: failure?.context === context ? failure.message : undefined,
  };
}
