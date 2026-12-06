// 任务变更的服务桥接：归档管理（D3）与未读信号（B）共用。
//
// 有窗口控制器时走 controller（唯一 owner 的完整地址与命令路由）；没有时退回本机任务服务。
// 远程/手机通路的 controller 契约仍在收敛：地址里的 `remoteSessionId` 由调用方给出，
// Quin 本地任务恒缺省。
import { parseRemoteWorkspaceIdentity } from "@quin/shared";
import { isArchivedTaskDeletionBatchUnsupported } from "@quin/services";
import type {
  IQuinTaskService,
  IWindowControllerService,
  WindowHostControllerMutation,
} from "@quin/services";
import type {
  V4SessionDeletionPreview,
  V4SessionDeletionPreviewBatchItem,
  V4SessionDeletionResult,
} from "@quin/shared/quin-protocol-v4";
import type { ProjectTaskRef } from "@/project-sidebar/contract.js";

export type ProjectTaskMutation = Exclude<
  WindowHostControllerMutation,
  { kind: "open" | "resume" }
>;

/** controller 的地址类型：从真实方法签名派生，避免重复声明一份会漂移的结构。 */
type TaskAddress = Parameters<IWindowControllerService["getTaskMeta"]>[0]["address"];

export interface ProjectTaskPorts {
  service: Pick<
    IQuinTaskService,
    | "archiveTask"
    | "unarchiveTask"
    | "deleteTask"
    | "renameTask"
    | "setTaskPinned"
    | "setTaskUnread"
    | "getTaskMeta"
    | "previewArchivedTaskDeletion"
    | "previewArchivedTaskDeletions"
    | "permanentlyDeleteArchivedTask"
  >;
  controller?: Pick<
    IWindowControllerService,
    | "getTaskMeta"
    | "mutateTask"
    | "previewArchivedTaskDeletion"
    | "previewArchivedTaskDeletions"
    | "permanentlyDeleteArchivedTask"
  >;
}

function taskAddress(task: ProjectTaskRef, remoteSessionId?: string | null): TaskAddress {
  const identity = parseRemoteWorkspaceIdentity(task.workspaceIdentity ?? "");
  return {
    workspacePath: task.workspacePath,
    workspaceIdentity: task.workspaceIdentity,
    taskId: task.taskId,
    ...(remoteSessionId ? { remoteSessionId } : {}),
    ...(identity?.kind === "server" ? { sourceServerId: identity.sourceServerId } : {}),
  };
}

/** 取消归档：恢复成普通任务，不清理任何会话内容；有 controller 时走唯一 owner 的命令路由。 */
export function unarchiveProjectTask(
  ports: ProjectTaskPorts,
  task: ProjectTaskRef,
  remoteSessionId?: string | null,
) {
  return ports.controller
    ? ports.controller.mutateTask({
        address: taskAddress(task, remoteSessionId),
        mutation: { kind: "archive", archived: false },
      })
    : ports.service.unarchiveTask(task);
}

/** 已查看事件读取唯一 owner 的 marker；不借用 UI 行缓存，也不跨 Source 使用本机服务。 */
export function readProjectTaskMeta(
  ports: ProjectTaskPorts,
  task: ProjectTaskRef,
  remoteSessionId?: string | null,
) {
  return ports.controller
    ? ports.controller.getTaskMeta({ address: taskAddress(task, remoteSessionId) })
    : ports.service.getTaskMeta(task);
}

/** 两个列表入口共用完整地址与命令路由；组织态和 CLI 事实仍各自只由原 owner 写入。 */
export async function mutateProjectTask(
  ports: ProjectTaskPorts,
  task: ProjectTaskRef,
  mutation: ProjectTaskMutation,
  remoteSessionId?: string | null,
) {
  const target = {
    workspacePath: task.workspacePath,
    workspaceIdentity: task.workspaceIdentity,
    taskId: task.taskId,
  };
  if (ports.controller)
    return ports.controller.mutateTask({
      address: taskAddress(task, remoteSessionId),
      mutation,
    });
  switch (mutation.kind) {
    case "archive":
      return mutation.archived
        ? ports.service.archiveTask(target)
        : ports.service.unarchiveTask(target);
    case "delete":
      await ports.service.deleteTask(target);
      return null;
    case "rename":
      return ports.service.renameTask({ ...target, title: mutation.title });
    case "pin":
      return ports.service.setTaskPinned({ ...target, pinned: mutation.pinned });
    case "mark-read":
      return ports.service.setTaskUnread({
        ...target,
        unread: false,
        expectedUnreadAt: mutation.expectedUnreadAt,
      });
    case "mark-unread":
      return ports.service.setTaskUnread({ ...target, unread: true });
    case "delete-archived":
      // 永久删除要 revision/operationId，走专用预检+执行，不在这里做隐式删除。
      throw new Error("task-mutation.delete-archived-requires-preview");
  }
}

/** 归档永久删除预检：三段明细 + revision（只读）。 */
export function previewProjectTaskDeletion(
  ports: ProjectTaskPorts,
  task: ProjectTaskRef,
  remoteSessionId?: string | null,
): Promise<V4SessionDeletionPreview> {
  return ports.controller
    ? ports.controller.previewArchivedTaskDeletion({ address: taskAddress(task, remoteSessionId) })
    : ports.service.previewArchivedTaskDeletion(task);
}

/** 批量预检：结果按入参顺序；旧 Host 不认识批量方法时逐项回退，语义不变。 */
export async function previewProjectTaskDeletions(
  ports: ProjectTaskPorts,
  targets: Array<{ task: ProjectTaskRef; remoteSessionId?: string | null }>,
): Promise<{ results: V4SessionDeletionPreviewBatchItem[] }> {
  try {
    return ports.controller
      ? await ports.controller.previewArchivedTaskDeletions({
          addresses: targets.map(({ task, remoteSessionId }) => taskAddress(task, remoteSessionId)),
        })
      : await ports.service.previewArchivedTaskDeletions({
          tasks: targets.map(({ task }) => ({
            taskId: task.taskId,
            workspacePath: task.workspacePath,
            ...(task.workspaceIdentity ? { workspaceIdentity: task.workspaceIdentity } : {}),
          })),
        });
  } catch (error) {
    if (!isArchivedTaskDeletionBatchUnsupported(error)) throw error;
    // 兼容旧 Host：它不认识批量方法，逐项调用单项预检，拼成同样的按序结果。
    const results: V4SessionDeletionPreviewBatchItem[] = [];
    for (const { task, remoteSessionId } of targets)
      results.push(
        await previewProjectTaskDeletion(ports, task, remoteSessionId).then(
          (preview) => ({ preview }),
          (itemError: unknown) => ({
            error: {
              code: (itemError instanceof Error && itemError.message) || "session-data.unavailable",
            },
          }),
        ),
      );
    return { results };
  }
}

/** 执行永久删除：revision 必须来自同一轮预检；operationId 幂等。 */
export function permanentlyDeleteProjectTask(
  ports: ProjectTaskPorts,
  task: ProjectTaskRef,
  revision: string,
  operationId: string,
  remoteSessionId?: string | null,
): Promise<V4SessionDeletionResult> {
  return ports.controller
    ? ports.controller.permanentlyDeleteArchivedTask({
        address: taskAddress(task, remoteSessionId),
        revision,
        operationId,
      })
    : ports.service.permanentlyDeleteArchivedTask({ ...task, revision, operationId });
}
