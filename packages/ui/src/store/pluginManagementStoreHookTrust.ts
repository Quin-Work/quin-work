import type { IPluginManagementService } from "@quin/services";
import { logger } from "@/logger.js";
import { resolvePluginHookTrustFailureMessageId } from "@/settings/pluginHookTrustView.js";
import { loadInto } from "@/store/pluginManagementStoreLoading.js";
import type { PluginManagementState } from "@/store/pluginManagementStore.js";

/**
 * 插件 hook 授权 / 撤销（PRD-Quin-Work.md FR-6.12）的 store 动作。
 *
 * 两条与 `setPluginEnabled` 不同的取舍：
 *
 * 1. **不做乐观投影**。启停开关每点一次都要立刻响应，所以那边先投影、失败再回滚；
 *    而授权是一个"看完命令再决定"的动作——用户按下之后等一两百毫秒并不突兀，
 *    反而**不该**在写入还没落盘时就把界面显示成"已授权"（这个状态关系到"命令能不能执行"，
 *    乐观显示它的代价比开关大得多）。所以这里只标 pending，成功后**重新拉列表**为准。
 * 2. **pending 用独立字段**（`hookTrustPendingPluginId`）。复用 `togglingPluginId` 会让
 *    "启用中"的开关因为一次授权请求而显示成正在切换，用户分不清哪一步在等。
 */
export async function setPluginHookTrustRequest(input: {
  get: () => PluginManagementState;
  pluginId: string;
  pluginService: IPluginManagementService;
  set: (partial: Partial<PluginManagementState>) => void;
  trusted: boolean;
}): Promise<boolean> {
  const { workspacePath, workspaceIdentity, configScope } = input.get();
  if (!workspacePath) return false;

  const { get, set, pluginId, trusted } = input;
  set({ error: null, hookTrustPendingPluginId: pluginId, lastFailedPluginId: null });
  try {
    const result = await input.pluginService.setPluginHookTrust({
      workspacePath,
      ...(workspaceIdentity ? { workspaceIdentity } : {}),
      pluginId,
      trusted,
    });
    // 拒绝回包不抛错（协议契约：拒绝要带可判别原因码），只等 await 结束会走成功路径，
    // 用户看到的是「点了没反应」。手机远控页的 UI 已不渲染入口，这里是第二道兜底：
    // 绕过 UI 的调用（键盘/脚本/旧缓存页面）同样要把原因落到共享 error 上。
    // error 里存的是 i18n message id，由设置页用 intl 解析成文案（store 没有 locale）。
    if ("accepted" in result && result.accepted === false) {
      const messageId = resolvePluginHookTrustFailureMessageId(result.reasonCode);
      logger.warn("[plugins] set hook trust rejected", {
        pluginId,
        trusted,
        reasonCode: result.reasonCode,
      });
      set({ error: messageId, lastFailedPluginId: pluginId });
      return false;
    }
    // 写入已落盘，以列表为准刷新（协议回包里的 plugin 只是同一次写入的回显，
    // 真正的事实是下一次 list —— 与"授权到底有没有生效"直接相关，不用回显替代）。
    await loadInto(set, get, {
      workspacePath,
      workspaceIdentity,
      configScope,
      pluginService: input.pluginService,
    });
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logger.error("[plugins] set hook trust failed", { pluginId, trusted, error: message });
    set({ error: message, lastFailedPluginId: pluginId });
    return false;
  } finally {
    if (get().hookTrustPendingPluginId === pluginId) {
      set({ hookTrustPendingPluginId: null });
    }
  }
}
