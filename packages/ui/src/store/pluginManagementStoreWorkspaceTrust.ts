import type { IPluginManagementService } from "@quin/services";
import { logger } from "@/logger.js";
import { loadInto } from "@/store/pluginManagementStoreLoading.js";
import type { PluginManagementState } from "@/store/pluginManagementStore.js";

/**
 * 项目目录插件信任（规格：项目目录插件信任）的 store 动作。
 *
 * 与 `setPluginHookTrust` 一样**不做乐观投影**：信任决定的是「这个目录里的 hook / MCP /
 * 命令接下来能不能跑」，界面在写入落盘前显示成「已信任」的代价比开关大得多。
 * 因此这里只标 pending，成功后重新拉列表，以 Host 回读的状态为准。
 *
 * pending 用独立字段（`workspaceTrustPendingPluginIds`）而不是复用 `operationId`：
 * 「全部信任」是并发多项写入，若借共享的 `operationId` 表达进行中态，会把页面上无关的
 * 安装 / 更新按钮一起置灰。
 */

/** 单项或批量信任的结果统计；调用方据此挑选提示文案，不读共享的 `error`。 */
export interface WorkspacePluginTrustOutcome {
  /** 写入成功（摘要匹配）。 */
  accepted: number;
  /** 摘要已变：磁盘上的声明与展示的那份不一致，需重新确认。 */
  changed: number;
  /** RPC 失败或信任服务不可用。 */
  failed: number;
}

function toMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** 一次待信任项：pluginRoot + 声明摘要（+ 插件 id，仅用于回写列表与提示）。 */
interface TrustTarget {
  pluginId: string;
  pluginRoot: string;
  declarationDigest: string;
}

/**
 * 从当前列表解析信任的定位键。
 *
 * `pluginRoot` 与 `declarationDigest` 只存在于列表下发的 `workspaceTrust` 里；
 * 找不到（例如列表刚换了 target）就跳过，绝不拿拼凑的值去写用户域记录。
 */
function resolveTrustTargets(
  state: PluginManagementState,
  pluginIds: readonly string[],
): TrustTarget[] {
  const pluginsById = new Map(state.plugins.map((plugin) => [plugin.id, plugin]));
  return pluginIds.flatMap((pluginId) => {
    const trust = pluginsById.get(pluginId)?.workspaceTrust;
    return trust
      ? [{ pluginId, pluginRoot: trust.pluginRoot, declarationDigest: trust.declarationDigest }]
      : [];
  });
}

/**
 * 执行一次信任 / 撤销。解析出的目标为空时直接返回空结果——调用方不必自己判空。
 *
 * 逐项串行而不是并发：每项都在 Host 侧拿同一个用户域记录文件的锁，并发只会排队，
 * 却让失败归属变得难以解释。
 */
export async function setWorkspacePluginTrustRequest(input: {
  get: () => PluginManagementState;
  set: (partial: Partial<PluginManagementState>) => void;
  pluginService: IPluginManagementService;
  pluginIds: readonly string[];
  trusted: boolean;
}): Promise<WorkspacePluginTrustOutcome> {
  const { get, set, trusted } = input;
  const targets = resolveTrustTargets(get(), input.pluginIds);
  const outcome: WorkspacePluginTrustOutcome = { accepted: 0, changed: 0, failed: 0 };
  const { workspacePath, workspaceIdentity, configScope } = get();
  if (!workspacePath || targets.length === 0) return outcome;

  const pendingIds = targets.map((target) => target.pluginId);
  set({
    error: null,
    lastFailedPluginId: null,
    workspaceTrustPendingPluginIds: pendingIds,
  });

  let lastError: string | null = null;
  let lastFailedPluginId: string | null = null;
  try {
    for (const target of targets) {
      try {
        const result = await input.pluginService.setWorkspacePluginTrust({
          workspacePath,
          ...(workspaceIdentity ? { workspaceIdentity } : {}),
          pluginRoot: target.pluginRoot,
          declarationDigest: target.declarationDigest,
          trusted,
        });
        if (result.accepted) {
          outcome.accepted += 1;
        } else if (result.reasonCode === "workspace_plugin_declaration_changed") {
          outcome.changed += 1;
        } else {
          outcome.failed += 1;
          lastFailedPluginId = target.pluginId;
          lastError = result.reasonCode ?? "workspace_plugin_trust_unavailable";
        }
      } catch (error) {
        outcome.failed += 1;
        lastFailedPluginId = target.pluginId;
        lastError = toMessage(error);
        logger.error("[plugins] set workspace plugin trust failed", {
          pluginId: target.pluginId,
          trusted,
          error: lastError,
        });
      }
    }

    // 有写入成功就重拉列表：pending/trusted 的切换、以及被强制停用的插件的新状态都在回包里。
    if (outcome.accepted > 0) {
      await loadInto(set, get, {
        workspacePath,
        workspaceIdentity,
        configScope,
        pluginService: input.pluginService,
      });
    }
    if (outcome.failed > 0) {
      set({ error: lastError, lastFailedPluginId });
    }
    return outcome;
  } finally {
    // 只有自己仍是这批操作时才清理，避免较慢的旧批次把新批次的 pending 清掉。
    const current = get().workspaceTrustPendingPluginIds;
    if (current.length === pendingIds.length && current.every((id, i) => id === pendingIds[i])) {
      set({ workspaceTrustPendingPluginIds: [] });
    }
  }
}
