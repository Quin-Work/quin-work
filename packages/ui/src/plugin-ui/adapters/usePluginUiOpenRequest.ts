import { useEffect } from "react";
import { useOpenPluginUi } from "./PluginUiProviders.js";
import { useQuinSessionStore } from "@/store/quinSessionStore.js";
import { V4_PRIMARY_PANE_ID } from "@/v4/paneLayoutStore.js";

/**
 * 消费「草稿态请求打开插件 UI」（C2 的状态机出口）。
 *
 * 只有 primary pane、且处于草稿（`sessionId === null`）时才接手：请求来自市场页，
 * 目标是在用户还没发第一条消息时把插件 UI 开在这个 pane 的预热会话上。
 *
 * 三条拒绝规则，缺一不可：
 * 1. `paneId !== V4_PRIMARY_PANE_ID`：草稿只存在于主 pane，拆出去的分屏没有预热会话；
 * 2. `invalidationVersion` 不匹配：能力换代后旧请求作废，必须清掉而不是打开；
 * 3. 请求对象引用已变：StrictMode 重放与并发新请求下，只认当前那一份。
 */
export function useDraftPluginUiOpenRequest(params: {
  workspacePath: string;
  workspaceIdentity?: string;
  paneId: string;
  focused: boolean;
  /** 当前 pane 已绑定的正式会话；非 null 表示不是草稿，请求不归它处理。 */
  sessionId: string | null;
  readOnly: boolean;
  /** 预热出来的有效会话 id（草稿也要有，否则插件 UI 没有宿主）。 */
  effectiveSessionId: string | null;
  draftRuntimeInvalidationVersion: number;
}): void {
  const {
    workspacePath,
    workspaceIdentity,
    paneId,
    focused,
    sessionId,
    readOnly,
    effectiveSessionId,
    draftRuntimeInvalidationVersion,
  } = params;
  const openPluginUi = useOpenPluginUi();
  const pluginUiOpenRequest = useQuinSessionStore(
    (store) => store.getWorkspaceState(workspacePath, workspaceIdentity).pluginUiOpenRequest,
  );

  useEffect(() => {
    if (
      !pluginUiOpenRequest ||
      paneId !== V4_PRIMARY_PANE_ID ||
      !focused ||
      sessionId !== null ||
      readOnly
    ) {
      return;
    }
    const store = useQuinSessionStore.getState();
    // 请求归属原草稿代际；StrictMode 重放与配置变化不能让旧请求打开新会话。
    if (
      store.getWorkspaceState(workspacePath, workspaceIdentity).pluginUiOpenRequest !==
      pluginUiOpenRequest
    ) {
      return;
    }
    if (pluginUiOpenRequest.invalidationVersion !== draftRuntimeInvalidationVersion) {
      store.clearPluginUiOpenRequest(
        workspacePath,
        pluginUiOpenRequest.requestId,
        workspaceIdentity,
      );
      return;
    }
    if (!effectiveSessionId || !openPluginUi) return;
    store.clearPluginUiOpenRequest(workspacePath, pluginUiOpenRequest.requestId, workspaceIdentity);
    const { requestId: _requestId, invalidationVersion: _version, ...request } = pluginUiOpenRequest;
    openPluginUi({ ...request, parentSessionId: effectiveSessionId });
  }, [
    pluginUiOpenRequest,
    paneId,
    focused,
    sessionId,
    readOnly,
    workspacePath,
    workspaceIdentity,
    draftRuntimeInvalidationVersion,
    effectiveSessionId,
    openPluginUi,
  ]);
}
