import { useSyncExternalStore } from "react";
import { buildPluginUiSessionKey, type PluginUiSessionScope } from "@/plugin-ui/contract.js";
import { usePaneLayoutStore, V4_PRIMARY_PANE_ID, type PaneBinding } from "@/v4/paneLayoutStore.js";
import { useWorkbenchGroupStore } from "@/v4/workbenchGroupStore.js";

/**
 * 插件 UI 的「pane 有效会话」投影。
 *
 * Quin 的 pane 模型里，一个 pane 的会话身份由 `PaneBinding.sessionId` 唯一决定：
 * - 正式会话：就是 CLI session id；
 * - 草稿（protocol-v4）：binding.sessionId 为 null，会话由 pane 本地预热，身份要等
 *   协调器注册后才存在（见 `paneSessionId` 快照比对）；
 * - primary pane 是保留叶子，不入 `panes` 表，身份沿壳层的 `shell.sessionId`。
 *
 * 本模块只做**投影**：创建、换代与回收仍由草稿协调器唯一持有，避免两处各写一份换代逻辑。
 */

type RetainSession = (onInvalidated: () => void) => () => void;

interface PaneSession {
  /** 注册时的 pane 绑定快照；与当前绑定不等即说明 pane 已换会话，旧注册作废。 */
  paneSessionId: string | null;
  scope: PluginUiSessionScope;
  retain?: RetainSession;
}

const sessions = new Map<string, PaneSession>();
const listeners = new Set<() => void>();
const keyOf = (workspaceKey: string, paneId: string) => JSON.stringify([workspaceKey, paneId]);

const notify = () => {
  for (const listener of listeners) listener();
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export function getPluginUiPaneSession(
  workspaceKey: string,
  paneId: string,
): PaneSession | null {
  return sessions.get(keyOf(workspaceKey, paneId)) ?? null;
}

export function registerPluginUiPaneSession(
  paneId: string,
  paneSessionId: string | null,
  scope: PluginUiSessionScope,
  retain?: RetainSession,
): () => void {
  const key = keyOf(scope.workspaceIdentity?.trim() || scope.workspacePath, paneId);
  const value = { paneSessionId, scope, retain };
  sessions.set(key, value);
  notify();
  return () => {
    if (sessions.get(key) !== value) return;
    sessions.delete(key);
    notify();
  };
}

/** 按会话取已注册的保活能力；同一 scope 只认第一个注册者。 */
export function retainPluginUiSession(
  scope: PluginUiSessionScope,
  onInvalidated: () => void,
): (() => void) | undefined {
  const key = buildPluginUiSessionKey(scope);
  for (const session of sessions.values()) {
    if (buildPluginUiSessionKey(session.scope) === key) return session.retain?.(onInvalidated);
  }
  return undefined;
}

/**
 * 当前聚焦 pane 的有效插件 UI 目标。
 *
 * 顺序（与 Quin 的 pane 语义一致）：
 * 1. 有 workbench group 时以 group 的聚焦 pane 为准（session 级分屏）；
 * 2. 否则用全局 `focusedPaneId` 在 `panes` 表里的绑定；
 * 3. primary pane 且该 session 没有被拆出去的 pane 占着时，回落壳层 `shell.sessionId`；
 * 4. 只读 pane（子代理内联）不出插件 UI，返回 null。
 */
export function usePluginUiPaneTarget(
  shell: Omit<PluginUiSessionScope, "sessionId"> & { sessionId: string | null },
) {
  const group = useWorkbenchGroupStore((state) =>
    state.activeGroupId ? state.groups[state.activeGroupId] : undefined,
  );
  const globalFocusedPaneId = usePaneLayoutStore((state) => state.focusedPaneId);
  const panes = usePaneLayoutStore((state) => state.panes);
  const focusedPaneId = group?.focusedPaneId ?? globalFocusedPaneId;
  const binding: PaneBinding | undefined = (group?.panes ?? panes)[focusedPaneId];
  const scope = binding?.workspaceScope ?? shell;
  const shellWorkspaceKey = shell.workspaceIdentity?.trim() || shell.workspacePath;
  const shellOwnedBySplit =
    !group &&
    Boolean(shell.sessionId) &&
    Object.values(panes).some(
      (pane) =>
        pane.sessionId === shell.sessionId &&
        (pane.workspaceScope.workspaceIdentity?.trim() || pane.workspaceScope.workspacePath) ===
          shellWorkspaceKey,
    );
  const paneSessionId = binding
    ? binding.sessionId
    : focusedPaneId === V4_PRIMARY_PANE_ID && !shellOwnedBySplit
      ? shell.sessionId
      : null;
  const workspaceKey = scope.workspaceIdentity?.trim() || scope.workspacePath;
  const projected = useSyncExternalStore(
    subscribe,
    () => getPluginUiPaneSession(workspaceKey, focusedPaneId),
    () => null,
  );
  return {
    ...scope,
    paneId: focusedPaneId,
    sessionId: binding?.readOnly
      ? null
      : projected?.paneSessionId === paneSessionId
        ? projected.scope.sessionId
        : paneSessionId,
  };
}
