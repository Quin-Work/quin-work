import type { IPluginManagementService } from "@quin/services";
import { logger } from "@/logger.js";
import type { PluginManagementState } from "@/store/pluginManagementStore.js";

/**
 * 按需拉取插件组件清单（名称 + 描述）并写入 `describeCache`。
 *
 * 单独成文件是纯体积原因：这段逻辑自成一块（缓存命中、diagnostics 降级、错误态），
 * 放在主 store 里会把那个聚合文件顶到行数上限，而它和其余动作没有共享状态。
 */
export async function describePluginRequest(input: {
  get: () => PluginManagementState;
  pluginId: string;
  pluginName: string;
  marketplace: string;
  pluginService: IPluginManagementService;
  set: (partial: Partial<PluginManagementState>) => void;
  force?: boolean;
}): Promise<void> {
  const { get, set, pluginId, pluginName, marketplace, pluginService, force = false } = input;
  const { workspacePath, workspaceIdentity, describeCache } = get();
  if (!workspacePath) return;
  const cached = describeCache[pluginId];
  // 已加载或正在加载时命中缓存，不重复请求；force 时强制重试。
  if (!force && cached && cached.status !== "error") return;
  set({
    describeCache: { ...get().describeCache, [pluginId]: { status: "loading" } },
  });
  try {
    const data = await pluginService.describePlugin({
      workspacePath,
      ...(workspaceIdentity ? { workspaceIdentity } : {}),
      marketplace,
      pluginName,
    });
    const blockingDiagnostic = data.diagnostics?.find(
      (diagnostic) => diagnostic.severity === "error",
    );
    if (data.components.length === 0 && blockingDiagnostic) {
      // CLI 的 describe 对不可解析来源采用 diagnostics 回包而非 RPC reject。
      // 旧 UI 把该回包缓存为 loaded，详情只显示空白且永远没有重试入口；这里将无组件的
      // error diagnostic 映射成可恢复错误态，同时保留正常的部分成功回包。
      set({
        describeCache: {
          ...get().describeCache,
          [pluginId]: { status: "error", error: blockingDiagnostic.message },
        },
      });
      return;
    }
    set({
      describeCache: {
        ...get().describeCache,
        [pluginId]: { status: "loaded", data },
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logger.error("[plugins] describe failed", {
      pluginId,
      marketplace,
      error: message,
    });
    set({
      describeCache: {
        ...get().describeCache,
        [pluginId]: { status: "error", error: message },
      },
    });
  }
}
