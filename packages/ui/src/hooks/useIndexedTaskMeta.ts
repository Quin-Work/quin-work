import { useEffect, useState } from "react";
import type { QuinTaskMeta } from "@quin/shared";
import { useOptionalBaseWorkspaceServices } from "@/hooks/useWorkspaceServices.js";
import { logger } from "@/logger.js";
import { selectWorkspaceQuinState, useQuinSessionStore } from "@/store/quinSessionStore.js";

/**
 * 任务元数据只读 Host 的 tasks-index（唯一数据源）：先订阅再读取，任务列表或项目变化时重读。
 * 会话头部与按 cwd 工作的界面（Git 面板、fork 目的地）共用这一份读取逻辑。
 *
 * 用可选服务：没有 ServiceProvider 的壳（手机、预览、单测直渲染）里返回 null，
 * 让 cwd 退回 workspace，而不是把整棵时间线炸掉。
 */
export function useIndexedTaskMeta({
  workspacePath,
  workspaceIdentity,
  remoteSessionId,
  taskId,
}: {
  workspacePath: string;
  workspaceIdentity?: string;
  remoteSessionId?: string | null;
  taskId: string | null;
}): QuinTaskMeta | null {
  const baseServices = useOptionalBaseWorkspaceServices();
  const service = baseServices?.quinTaskService;
  const version = useQuinSessionStore(
    (state) => selectWorkspaceQuinState(state, workspacePath, workspaceIdentity).taskListVersion,
  );
  const targetKey = JSON.stringify([
    workspaceIdentity?.trim() || workspacePath,
    taskId,
    remoteSessionId ?? null,
  ]);
  const [indexed, setIndexed] = useState<{
    service: typeof service;
    targetKey: string;
    meta: QuinTaskMeta | null;
  } | null>(null);
  useEffect(() => {
    if (!taskId || !service) return;
    let disposed = false;
    let serial = 0;
    const target = { workspacePath, workspaceIdentity, taskId };
    const refresh = async () => {
      const request = ++serial;
      try {
        // 标题与 cwd 只读 Host 索引：正文冷恢复是否就绪不影响这里的可用性。
        const meta = await service.getTaskMeta(target);
        if (!disposed && request === serial) setIndexed({ service, targetKey, meta });
      } catch (error) {
        if (!disposed && request === serial)
          logger.warn("[active-task-meta] 读取 Host 任务元数据失败", { ...target, error });
      }
    };
    // 先订阅再查询，避免读取与订阅之间漏掉重命名/归档；同目标的迟到结果也不能覆盖新结果。
    const events = service.onDynamicWorkspaceEvent(target)((event) => {
      if (event.type === "workspace_task_list_changed") void refresh();
    });
    const projects = baseServices?.broadcastService?.onMessage((event) => {
      if (event.channel === "state:projects") void refresh();
    });
    void refresh();
    return () => {
      disposed = true;
      events.dispose();
      projects?.dispose();
    };
  }, [service, baseServices, workspacePath, workspaceIdentity, taskId, targetKey, version]);
  // 同 ID 可存在于不同远端；渲染时即拒绝旧目标，不能等 effect 才清标题。
  const indexedMeta =
    service && indexed?.service === service && indexed.targetKey === targetKey
      ? indexed.meta
      : null;
  return indexedMeta;
}
