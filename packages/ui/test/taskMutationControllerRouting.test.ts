// 归档任务变更的路由回归：有窗口 controller（唯一 owner）时必须走它，
// 远程任务还要带上所属远程会话 id 与 source server；没有 controller 时保持原直连语义。
import { describe, expect, it, vi } from "vitest";
import type { ProjectTaskRef } from "@/project-sidebar/contract.js";
import {
  permanentlyDeleteProjectTask,
  previewProjectTaskDeletions,
  unarchiveProjectTask,
  type ProjectTaskPorts,
} from "@/project-sidebar/task-mutation.js";

const REMOTE_SESSION_ID = "remote-session-1";
const SERVER_IDENTITY = "remote:server:devbox:/srv/app";

const task: ProjectTaskRef = {
  taskId: "t1",
  workspacePath: "/srv/app",
  workspaceIdentity: SERVER_IDENTITY,
};

/** 远程任务的完整地址：owner 侧靠它定位会话，source server 由 identity 反解。 */
const remoteAddress = {
  workspacePath: "/srv/app",
  workspaceIdentity: SERVER_IDENTITY,
  taskId: "t1",
  remoteSessionId: REMOTE_SESSION_ID,
  sourceServerId: "devbox",
};

function createPorts() {
  const service = {
    unarchiveTask: vi.fn(async () => ({ taskId: "t1" })),
    previewArchivedTaskDeletion: vi.fn(async () => ({})),
    previewArchivedTaskDeletions: vi.fn(async () => ({ results: [] })),
    permanentlyDeleteArchivedTask: vi.fn(async () => ({ status: "deleted", sessionIds: ["t1"] })),
  };
  const controller = {
    mutateTask: vi.fn(async () => ({ taskId: "t1" })),
    previewArchivedTaskDeletion: vi.fn(async () => ({})),
    previewArchivedTaskDeletions: vi.fn(async () => ({ results: [] })),
    permanentlyDeleteArchivedTask: vi.fn(async () => ({ status: "deleted", sessionIds: ["t1"] })),
  };
  const ports: ProjectTaskPorts = {
    service: service as unknown as ProjectTaskPorts["service"],
    controller: controller as unknown as NonNullable<ProjectTaskPorts["controller"]>,
  };
  return { service, controller, ports };
}

describe("归档任务变更的路由", () => {
  it("批量预检有 controller 时由 owner 处理，地址带远程会话与 source server", async () => {
    const { ports, controller, service } = createPorts();
    await previewProjectTaskDeletions(ports, [{ task, remoteSessionId: REMOTE_SESSION_ID }]);
    expect(controller.previewArchivedTaskDeletions).toHaveBeenCalledExactlyOnceWith({
      addresses: [remoteAddress],
    });
    expect(service.previewArchivedTaskDeletions).not.toHaveBeenCalled();
  });

  it("旧 Host 不认识批量预检时逐项回退，结果保持入参顺序", async () => {
    const { ports, controller } = createPorts();
    controller.previewArchivedTaskDeletions.mockRejectedValueOnce(
      new Error("Method not found: previewArchivedTaskDeletions"),
    );
    controller.previewArchivedTaskDeletion
      .mockResolvedValueOnce({ revision: "rev-1" })
      .mockRejectedValueOnce(new Error("preview-failed"));
    const second = { ...task, taskId: "t2" };
    const { results } = await previewProjectTaskDeletions(ports, [
      { task, remoteSessionId: REMOTE_SESSION_ID },
      { task: second, remoteSessionId: REMOTE_SESSION_ID },
    ]);
    expect(results).toEqual([
      { preview: { revision: "rev-1" } },
      { error: { code: "preview-failed" } },
    ]);
    expect(controller.previewArchivedTaskDeletion).toHaveBeenNthCalledWith(1, {
      address: remoteAddress,
    });
    expect(controller.previewArchivedTaskDeletion).toHaveBeenNthCalledWith(2, {
      address: { ...remoteAddress, taskId: "t2" },
    });
  });

  it("永久删除走 controller，revision / operationId 与远程地址原样透传", async () => {
    const { ports, controller, service } = createPorts();
    await permanentlyDeleteProjectTask(ports, task, "rev-1", "op-1", REMOTE_SESSION_ID);
    expect(controller.permanentlyDeleteArchivedTask).toHaveBeenCalledExactlyOnceWith({
      address: remoteAddress,
      revision: "rev-1",
      operationId: "op-1",
    });
    expect(service.permanentlyDeleteArchivedTask).not.toHaveBeenCalled();
  });

  it("取消归档有 controller 时走唯一 owner 的命令路由", async () => {
    const { ports, controller, service } = createPorts();
    await unarchiveProjectTask(ports, task, REMOTE_SESSION_ID);
    expect(controller.mutateTask).toHaveBeenCalledExactlyOnceWith({
      address: remoteAddress,
      mutation: { kind: "archive", archived: false },
    });
    expect(service.unarchiveTask).not.toHaveBeenCalled();
  });

  it("没有 controller 时仍直连任务服务，参数形状不变", async () => {
    const { service, ports } = createPorts();
    const direct: ProjectTaskPorts = { service: ports.service };
    await unarchiveProjectTask(direct, task);
    await previewProjectTaskDeletions(direct, [{ task }]);
    await permanentlyDeleteProjectTask(direct, task, "rev-1", "op-1");
    expect(service.unarchiveTask).toHaveBeenCalledWith(task);
    expect(service.previewArchivedTaskDeletions).toHaveBeenCalledWith({
      tasks: [{ taskId: "t1", workspacePath: "/srv/app", workspaceIdentity: SERVER_IDENTITY }],
    });
    expect(service.permanentlyDeleteArchivedTask).toHaveBeenCalledWith({
      ...task,
      revision: "rev-1",
      operationId: "op-1",
    });
  });
});
