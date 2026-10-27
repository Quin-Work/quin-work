import type { IServiceAccessor } from "@quin/services";
import { isRemoteWorkspaceIdentity, type IPlatformService } from "@quin/shared";
import { logger } from "@/logger.js";
import { buildPluginUiSurfaceKey, type PluginUiPresentation } from "@/plugin-ui/contract.js";
import { resolvePluginUiLogicalScope } from "@/plugin-ui/domain/pluginUiLogicalScope.js";
import { buildPluginUiToolResult } from "@/plugin-ui/domain/pluginUiToolFeed.js";
import { createPage } from "@/plugin-ui/adapters/pluginUiManagedPage.js";
import { acquirePluginUiPage } from "@/plugin-ui/adapters/pluginUiPageRegistry.js";
import type { UsePluginUiHostInput } from "@/plugin-ui/adapters/pluginUiHostTypes.js";

/**
 * 上游 `PluginUiToolResultNotification` 的窗口级形状（独立于 conversation 订阅，不用于历史回放）。
 * 生产链：CLI `v4/plugin-ui/tool-result` → quinAgentService 只转发本机 desktop-continuous 结果。
 * 仍按可选能力接入：Web / 旧 Host 不提供该事件时后台接收器保持空转。
 */
interface PluginUiToolResultNotice {
  sessionId: string;
  toolCallId: string;
  serverName: string;
  ui: Omit<PluginUiPresentation, "serverName">;
  input?: Record<string, unknown>;
  workspacePath: string;
  workspaceIdentity?: string;
}

type PluginUiToolResultSource = {
  onDynamicPluginUiToolResult?(): (
    listener: (result: PluginUiToolResultNotice) => void,
  ) => { dispose(): void };
};

/** 窗口订阅真实工具结果；会话组件卸载不会撤掉创建入口。 */
export function attachPluginUiToolResults(
  services: IServiceAccessor,
  platform: IPlatformService,
  settings: () => Pick<UsePluginUiHostInput, "theme" | "locale">,
): () => void {
  if (!platform.pluginSandbox || !services.pluginUiBridgeService) return () => {};
  const source = services.quinAgentService as unknown as PluginUiToolResultSource | undefined;
  // 原因：UI 不臆造协议。生产该通知的 agent 侧链路未迁移前，窗口接收器不订阅、不创建页面。
  if (!source?.onDynamicPluginUiToolResult) return () => {};
  let disposed = false;
  const subscription = source.onDynamicPluginUiToolResult()((result) => {
    if (disposed || isRemoteWorkspaceIdentity(result.workspaceIdentity ?? "")) return;
    const presentation: PluginUiPresentation = { ...result.ui, serverName: result.serverName };
    const scope = {
      workspacePath: result.workspacePath,
      workspaceIdentity: result.workspaceIdentity,
      sessionId: result.sessionId,
      scope: resolvePluginUiLogicalScope(presentation, {
        kind: "toolCall",
        toolCallId: result.toolCallId,
      }),
    };
    const input: UsePluginUiHostInput = {
      ...settings(),
      presentation,
      scope,
      displayMode: "inline",
      width: 0,
      hostVersion: "quin",
      toolCallId: result.toolCallId,
      toolInput: result.input,
      toolResult: buildPluginUiToolResult(
        { status: "completed", input: result.input },
        presentation,
      ),
    };
    const key = buildPluginUiSurfaceKey({ ...scope, ...presentation }, scope.scope);
    // 原因：React 工具行未挂载时没有 effect。与前台共用准入，不能另建后台 guest；
    // 后续结果只投喂工具数据，不能覆盖已有侧栏的尺寸、展示模式与交互回调。
    void acquirePluginUiPage(key, () => createPage(key, input, platform, services)).then(
      (page) => {
        if (!disposed) page.updateToolFeed(input);
      },
      (error) =>
        logger.warn("[plugin-ui] background admission failed", {
          sessionId: result.sessionId,
          pluginId: presentation.pluginId,
          error: String(error),
        }),
    );
  });
  return () => {
    disposed = true;
    subscription.dispose();
  };
}
