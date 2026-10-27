// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ProjectTree } from "@/project-sidebar/contract.js";
import { LocalProjectTaskRows } from "@/project-sidebar/LocalProjectTaskRows.js";
import { isProjectSidebarEnabled, readProjectSidebarEnvFlag } from "@/project-sidebar/flag.js";
import { selectProjectRows, selectSortedProjects } from "@/project-sidebar/view.js";
import { appSettingsSchema } from "@quin/shared";

afterEach(cleanup);

const tree = {
  projects: [
    {
      id: "p1",
      hostId: "local",
      name: "演示项目",
      nameOverridden: false,
      roots: [{ rootPath: "D:/demo", position: 0, isPrimary: true }],
      position: 0,
      pinned: false,
      deleted: false,
      createdAt: 1,
      updatedAt: 2,
    },
  ],
  tasks: [
    {
      taskId: "t1",
      projectId: "p1",
      hostId: "local",
      pinned: false,
      archived: false,
      workspacePath: "D:/demo",
      title: "未读任务",
      mode: "build",
      traceId: "t1",
      createdAt: 1,
      updatedAt: 3,
      unreadAt: 5,
    },
    {
      taskId: "t2",
      projectId: "p1",
      hostId: "local",
      pinned: false,
      archived: false,
      workspacePath: "D:/demo",
      title: "已读任务",
      mode: "build",
      traceId: "t2",
      createdAt: 1,
      updatedAt: 2,
    },
  ],
} as unknown as ProjectTree;

describe("project-sidebar 开关", () => {
  it("默认关闭：缺省 / false / 未提供时都返回 false", () => {
    expect(isProjectSidebarEnabled(undefined)).toBe(false);
    expect(isProjectSidebarEnabled(null)).toBe(false);
    expect(isProjectSidebarEnabled({})).toBe(false);
    expect(isProjectSidebarEnabled({ projectSidebarEnabled: false })).toBe(false);
  });

  it("只有显式开启设置项才返回 true（测试环境没有环境变量）", () => {
    expect(readProjectSidebarEnvFlag()).toBe(false);
    expect(isProjectSidebarEnabled({ projectSidebarEnabled: true })).toBe(true);
  });

  it("AppSettings 缺省值为 false，且能被 schema 解析出来", () => {
    const settings = appSettingsSchema.parse({});
    expect(settings.projectSidebarEnabled).toBe(false);
    expect(isProjectSidebarEnabled(settings)).toBe(false);
  });
});

describe("project-sidebar 本地模型", () => {
  it("按组织态取项目行与项目任务", () => {
    expect(selectSortedProjects(tree).map((project) => project.id)).toEqual(["p1"]);
    const rows = selectProjectRows(tree, { kind: "project", projectId: "p1" });
    expect(rows.map((task) => task.taskId)).toEqual(expect.arrayContaining(["t1", "t2"]));
  });

  it("任务行渲染未读标记，并把地址回传给现有导航回调", () => {
    const onSelect = vi.fn();
    const { container } = render(
      createElement(LocalProjectTaskRows, { tasks: tree.tasks, onSelect }),
    );
    const rows = container.querySelectorAll('[data-testid="project-task-row"]');
    expect(rows).toHaveLength(2);
    expect(container.querySelector('[data-testid="project-task-unread"]')).toBeTruthy();
    fireEvent.click(rows[0]!);
    expect(onSelect).toHaveBeenCalledWith("D:/demo", "t1", undefined, undefined, 5);
  });
});
