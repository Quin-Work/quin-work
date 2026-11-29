// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { ProjectTask, ProjectTree, TaskGroup, TaskGroupStructure } from "@/project-sidebar/contract.js";
import { groupTaskRef, taskGroupKey } from "@/project-sidebar/grouped-view.js";
import { buildGroupedTaskView, groupedMoveCommand } from "@/project-sidebar/grouped/model.js";
import { moveTaskByMenu } from "@/project-sidebar/grouped/view.js";
import { selectProjectRows } from "@/project-sidebar/view.js";
import { readProjectSidebarView } from "@/project-sidebar/view-preference.js";
import { ProjectTaskRows } from "@/project-sidebar/ProjectTaskRows.js";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";

afterEach(cleanup);

const WORKSPACE = "D:/demo";

const group: TaskGroup = {
  id: "g1",
  title: "迭代一",
  color: "blue",
  createdAt: 1,
  updatedAt: 1,
};

const task = (overrides: Partial<ProjectTask> & { taskId: string }): ProjectTask =>
  ({
    projectId: "p1",
    hostId: "local",
    pinned: false,
    archived: false,
    workspacePath: WORKSPACE,
    title: overrides.taskId,
    mode: "build",
    traceId: overrides.taskId,
    createdAt: 1,
    updatedAt: 1,
    ...overrides,
  }) as unknown as ProjectTask;

/** g1 排在顶层第一；t1 已归入 g1；t2 仍在顶层。 */
const structure: TaskGroupStructure = {
  groups: [group],
  members: [{ groupId: "g1", workspaceKey: WORKSPACE, taskId: "t1", sortOrder: 0 }],
  order: [
    { type: "group", key: "g1", sortOrder: 0 },
    { type: "task", key: taskGroupKey({ workspacePath: WORKSPACE, taskId: "t2" }), sortOrder: 1 },
  ],
};

const groupedTree = {
  projects: [],
  tasks: [task({ taskId: "t1", updatedAt: 3 }), task({ taskId: "t2", updatedAt: 2 })],
} as unknown as ProjectTree;

describe("分组视图：拖动后的提交顺序", () => {
  it("顶层任务拖进分组时，命令只描述被拖动节点与所在分组", () => {
    const view = buildGroupedTaskView(groupedTree.tasks, structure);
    // 装配顺序先来自结构 order：分组头在顶层任务之前。
    expect(view.nodes.map((node) => (node.type === "group" ? node.group.id : node.task.taskId))).toEqual([
      "g1",
      "t2",
    ]);
    const next = moveTaskByMenu(view, groupedTree.tasks[1]!, "g1");
    const movedGroup = next.nodes.find((node) => node.type === "group");
    // 预览树里 t2 已经落进 g1，且仍排在 t1 之后（追加到组尾）。
    expect(movedGroup?.type === "group" ? movedGroup.tasks.map((row) => row.taskId) : []).toEqual([
      "t1",
      "t2",
    ]);
    const command = groupedMoveCommand(view, next, {
      type: "task",
      task: groupTaskRef(groupedTree.tasks[1]!),
    });
    expect(command).toMatchObject({
      node: { type: "task", task: { taskId: "t2" } },
      sourceGroupId: null,
      groupId: "g1",
    });
  });

  it("原位拖动不产生命令（不覆盖另一客户端已整理的结构）", () => {
    const view = buildGroupedTaskView(groupedTree.tasks, structure);
    expect(
      groupedMoveCommand(view, view, { type: "task", task: groupTaskRef(groupedTree.tasks[1]!) }),
    ).toBeNull();
  });
});

describe("未读视图：过滤与排序", () => {
  const tree = {
    projects: [
      {
        id: "p1",
        hostId: "local",
        name: "演示项目",
        nameOverridden: false,
        roots: [{ rootPath: WORKSPACE, position: 0, isPrimary: true }],
        position: 0,
        pinned: false,
        deleted: false,
        createdAt: 1,
        updatedAt: 2,
      },
    ],
    tasks: [
      task({ taskId: "read", unreadAt: undefined, updatedAt: 9 }),
      task({ taskId: "old-unread", unreadAt: 5, updatedAt: 8 }),
      task({ taskId: "new-unread", unreadAt: 20, updatedAt: 1 }),
      task({ taskId: "archived-unread", unreadAt: 30, archived: true }),
      task({ taskId: "orphan-unread", unreadAt: 40, projectId: "ghost" }),
    ],
  } as unknown as ProjectTree;

  it("只列有未读的可见任务，并按未读时刻倒序", () => {
    expect(selectProjectRows(tree, { kind: "unread" }).map((row) => row.taskId)).toEqual([
      "new-unread",
      "old-unread",
    ]);
  });

  it("空集合渲染未读专用空态而不是「暂无任务」", () => {
    const { container } = render(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(ProjectTaskRows, {
          kind: "unread",
          tasks: [],
          onSelect: () => {},
          refresh: async () => {},
        }),
      ),
    );
    expect(container.textContent).toBe("暂无未读任务");
  });
});

describe("视图切换：unread 是合法视图偏好", () => {
  const storage = (value: unknown) => ({ getItem: () => JSON.stringify(value) });

  it("读取持久化的 unread 视图", () => {
    expect(readProjectSidebarView(storage({ view: "unread" }))).toBe("unread");
  });

  it("未知视图值仍回落 projects", () => {
    expect(readProjectSidebarView(storage({ view: "archive" }))).toBe("projects");
  });
});
