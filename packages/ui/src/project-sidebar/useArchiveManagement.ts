// 归档管理的状态机（批量取消归档 / 永久删除）。
//
// 与上游同语义，但数据源换成 Quin 的 ProjectTree + ProjectTask：
// 1. 确认时**冻结**身份集合——搜索变化、新归档的任务不能扩充已确认的批次；
// 2. 删除前逐项预检，三段明细（将删除 / 将保留 / 不可删除）在弹窗里实时刷新；
// 3. 整个操作持有 AbortController，关弹窗即中止；
// 4. 执行按 operationId 幂等，重试不会重复删。
import { useCallback, useEffect, useRef, useState } from "react";
import type { V4SessionDeletionPreview } from "@quin/shared/quin-protocol-v4";
import type { ProjectTask, ProjectTree } from "@/project-sidebar/contract.js";
import { archiveTaskKey } from "@/project-sidebar/archive-view.js";
import {
  permanentlyDeleteProjectTask,
  previewProjectTaskDeletions,
  unarchiveProjectTask,
} from "@/project-sidebar/task-mutation.js";
import { useConfirmChoice } from "@/hooks/useConfirmDialog.js";
import { useOptionalBaseWorkspaceServices } from "@/hooks/useWorkspaceServices.js";
import { resolveRemoteWorkspaceSessionIdForTarget } from "@/hooks/useResolvedRemoteWorkspaceSessionId.js";
import { useRemoteWorkspaceSessionStore } from "@/store/remoteWorkspaceSessionStore.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { clearBrowserRecentVisitsForTask } from "@/store/browserRecentVisitsStore.js";
import { useQuinSessionStore } from "@/store/quinSessionStore.js";
import { forgetWorkspaceConversation } from "@/v4/workspaceConnectionRegistry.js";
import { logger } from "@/logger.js";

export type ArchiveOperation = "unarchive" | "delete";

export interface ArchiveOperationResult {
  succeeded: number;
  failed: number;
  skipped: number;
  details: string[];
}

const BLOCKED_REASONS = ["running", "in-use", "not-found", "not-archived", "changed"] as const;

/** 每次批量预检的会话数；CLI 一批只做一次引用扫描，进度按批前进。 */
const PREVIEW_BATCH_SIZE = 20;

export function useArchiveManagement(tree: ProjectTree) {
  const services = useOptionalBaseWorkspaceServices();
  const confirm = useConfirmChoice();
  const { intl } = useQuinIntl();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ArchiveOperationResult | null>(null);
  const activeOperation = useRef<AbortController | null>(null);

  // 卸载即中止：迟到结果不能回写到已关闭的界面。
  useEffect(
    () => () => {
      activeOperation.current?.abort();
      activeOperation.current = null;
    },
    [],
  );

  const latestTree = useRef(tree);
  latestTree.current = tree;

  /** 只处理本次真正归档中的任务，并按身份去重——同一任务可能来自多个列表入口。 */
  const freeze = useCallback(
    (tasks: ProjectTask[]) => [
      ...new Map(
        tasks.filter((task) => task.archived).map((task) => [archiveTaskKey(task), task] as const),
      ).values(),
    ],
    [],
  );

  const run = useCallback(
    async (
      tasks: ProjectTask[],
      operation: ArchiveOperation,
    ): Promise<ArchiveOperationResult | null> => {
      const service = services?.quinTaskService;
      if (!service) throw new Error("session-data.unavailable");
      // 唯一 owner 的 controller 存在时，取消归档、预检和删除都走它；远程/手机通路的
      // 任务地址还要带上该任务所属的远程会话 id，否则会被路由到本机 host 直连。
      const controller = services?.windowControllerService;
      const ports = { service, controller };
      const resolveRemoteSessionId = (task: ProjectTask) =>
        resolveRemoteWorkspaceSessionIdForTarget({
          ...task,
          state: useRemoteWorkspaceSessionStore.getState(),
        });
      if (activeOperation.current) return null;
      const candidates = freeze(tasks);
      if (!candidates.length) return null;

      const lifetime = new AbortController();
      activeOperation.current = lifetime;
      setBusy(true);
      setResult(null);

      const msg = (id: string, values?: Record<string, string | number>) =>
        intl.formatMessage({ id: `archives.${id}` }, values);
      const reason = (value?: string) =>
        msg(
          `reason.${
            value && (BLOCKED_REASONS as readonly string[]).includes(value) ? value : "unavailable"
          }`,
        );
      const label = (task: ProjectTask) => {
        const project =
          latestTree.current.projects.find((item) => item.id === task.projectId)?.name ??
          msg("unclassified");
        // Quin 的 ProjectTree 不带设备目录；非本机任务直接显示 hostId，避免拼出空段。
        const host = task.hostId === "local" ? msg("localDevice") : task.hostId;
        return `${task.title} · ${project} · ${host} · ${task.workspacePath}`;
      };
      const section = (heading: string, items: string[]) =>
        `${msg(heading)}\n${items.length ? items.map((item) => `• ${item}`).join("\n") : msg("none")}`;
      const counts: ArchiveOperationResult = { succeeded: 0, failed: 0, skipped: 0, details: [] };

      try {
        if (operation === "unarchive") {
          for (const task of candidates) {
            if (lifetime.signal.aborted) break;
            try {
              await unarchiveProjectTask(ports, task, resolveRemoteSessionId(task));
              counts.succeeded += 1;
            } catch (error) {
              counts.failed += 1;
              counts.details.push(`${label(task)} — ${msg("reason.unavailable")}`);
              logger.warn("[archive] 取消归档失败", { error });
            }
          }
          return counts;
        }

        // 永久删除：先弹确认框，预检在弹窗挂载后才跑，边跑边刷新明细。
        const previews = new Map<
          string,
          { preview: V4SessionDeletionPreview; remoteSessionId: string | null }
        >();
        const willDelete: string[] = [];
        const cannotDelete: string[] = [];
        const describe = (completed = 0) =>
          [
            msg("checkingProgress", { completed, total: candidates.length }),
            section("willDelete", willDelete),
            section("cannotDelete", cannotDelete),
          ].join("\n\n");
        const accepted = await confirm(
          {
            intent: "archive-management-delete",
            title: msg("deleteTitle", { count: candidates.length }),
            description: `${msg("checkingProgress", { completed: 0, total: candidates.length })}\n\n${msg("checkingDescription")}`,
            confirmLabel: msg("checking"),
            confirmDisabled: true,
            confirmVariant: "destructive",
            scrollableDescription: true,
            prepare: async ({ signal, update }) => {
              const accept = (
                task: ProjectTask,
                remoteSessionId: string | null,
                preview: V4SessionDeletionPreview,
              ) => {
                if (preview.blockedReason) {
                  cannotDelete.push(`${label(task)} — ${reason(preview.blockedReason)}`);
                  return;
                }
                previews.set(archiveTaskKey(task), { preview, remoteSessionId });
                willDelete.push(
                  msg("deleteItem", {
                    title: label(task),
                    children: Math.max(0, preview.sessionIds.length - 1),
                    files: preview.deletedFiles,
                  }),
                );
              };
              const fail = (task: ProjectTask, error: unknown) => {
                cannotDelete.push(`${label(task)} — ${msg("reason.unavailable")}`);
                logger.warn("[archive] 删除预检失败", { error });
              };
              let completed = 0;
              // 修复原因：逐项串行预检时 CLI 每项各扫一遍全库，长列表会长时间停在「正在检查 0/N」，
              // 同步扫描还会拖慢其他会话。改为每批一次批量预检，进度按批推进；
              // 取消后不发下一批、在途结果丢弃，单项失败仍计入无法删除。
              for (let start = 0; start < candidates.length; start += PREVIEW_BATCH_SIZE) {
                if (signal.aborted) return;
                const batch = candidates.slice(start, start + PREVIEW_BATCH_SIZE);
                const targets = batch.map((task) => ({
                  task,
                  remoteSessionId: resolveRemoteSessionId(task),
                }));
                try {
                  const { results } = await previewProjectTaskDeletions(ports, targets);
                  if (signal.aborted) return;
                  targets.forEach(({ task, remoteSessionId }, index) => {
                    const outcome = results[index];
                    if (outcome && "preview" in outcome)
                      accept(task, remoteSessionId, outcome.preview);
                    else fail(task, outcome?.error.code ?? "missing-result");
                  });
                } catch (error) {
                  if (signal.aborted) return;
                  for (const task of batch) fail(task, error);
                } finally {
                  completed += batch.length;
                  if (!signal.aborted)
                    update({
                      description: describe(completed),
                      confirmLabel: msg("deleteCount", { count: previews.size }),
                      confirmDisabled: previews.size === 0,
                    });
                }
              }
              if (previews.size === 0)
                update({
                  title: msg("cannotDelete"),
                  description: describe(completed),
                  confirmLabel: msg("none"),
                  confirmDisabled: true,
                });
            },
          },
          lifetime.signal,
        );
        if (accepted !== "confirm" || lifetime.signal.aborted) return null;

        const operationId = `archive-delete-${Date.now()}`;
        for (const task of candidates) {
          const approved = previews.get(archiveTaskKey(task));
          if (!approved || lifetime.signal.aborted) {
            counts.skipped += 1;
            continue;
          }
          try {
            const outcome = await permanentlyDeleteProjectTask(
              ports,
              task,
              approved.preview.revision,
              operationId,
              approved.remoteSessionId,
            );
            if (outcome.status === "deleted") {
              counts.succeeded += 1;
              // 删除是永久事实：本地残留必须同步清掉，否则重启或重新打开侧栏时
              // 已删任务会以「幽灵」形态回来（最近访问、任务状态含 composer 草稿桶）。
              clearBrowserRecentVisitsForTask(
                task.workspaceIdentity?.trim() || task.workspacePath,
                task.taskId,
              );
              useQuinSessionStore
                .getState()
                .removeTaskState(task.workspacePath, task.taskId, task.workspaceIdentity);
              // 会话投影也要立即丢弃，否则 keep-warm 窗口内它仍被订阅（残留不为零）。
              // 远程任务不在这里清：远程连接归远端的 registry，本机没有它的 endpoint。
              if (task.hostId === "local")
                forgetWorkspaceConversation(
                  {
                    workspacePath: task.workspacePath,
                    ...(task.workspaceIdentity
                      ? { workspaceIdentity: task.workspaceIdentity }
                      : {}),
                  },
                  task.taskId,
                );
            }
            else {
              counts.skipped += 1;
              counts.details.push(`${label(task)} — ${reason(outcome.reason)}`);
            }
          } catch (error) {
            counts.failed += 1;
            counts.details.push(`${label(task)} — ${msg("reason.unavailable")}`);
            logger.warn("[archive] 永久删除失败", { error });
          }
        }
        return counts;
      } finally {
        if (activeOperation.current === lifetime) activeOperation.current = null;
        setBusy(false);
      }
    },
    [confirm, freeze, intl, services],
  );

  const runAndStore = useCallback(
    async (tasks: ProjectTask[], operation: ArchiveOperation) => {
      const outcome = await run(tasks, operation);
      if (outcome) setResult(outcome);
      return outcome;
    },
    [run],
  );
  const resetResult = useCallback(() => setResult(null), []);

  return { busy, result, run: runAndStore, resetResult };
}
