// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ProjectTree } from "@/project-sidebar/contract.js";
import { ProjectTaskRows } from "@/project-sidebar/ProjectTaskRows.js";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { TabStoreProvider } from "@/store/TabStoreProvider.js";
import { isProjectSidebarEnabled, readProjectSidebarEnvFlag } from "@/project-sidebar/flag.js";
import { selectProjectRows, selectSortedProjects } from "@/project-sidebar/view.js";
import { appSettingsSchema } from "@quin/shared";

// 行渲染会读 Host 服务解析远端 session；这一层数据入口不属于本用例的断言对象。
vi.mock("@/hooks/useWorkspaceServices.js", () => ({
  useBaseWorkspaceServices: () => ({ quinTaskService: {}, windowControllerService: undefined }),
  useOptionalBaseWorkspaceServices: () => null,
}));
vi.mock("@/hooks/useResolvedRemoteWorkspaceSessionId.js", () => ({
  useResolvedRemoteWorkspaceSessionId: () => null,
}));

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
  it("默认开启：缺省 / 未提供时都返回 true", () => {
    expect(isProjectSidebarEnabled(undefined)).toBe(true);
    expect(isProjectSidebarEnabled(null)).toBe(true);
    expect(isProjectSidebarEnabled({})).toBe(true);
  });

  it("设置项不再能关闭侧栏，只有环境变量能退回旧视图", () => {
    expect(readProjectSidebarEnvFlag()).toBeNull();
    // 上游没有这个开关：左栏的任务列表就是 ProjectSidebar。
    // 历史设置里残留的 false 曾把用户钉在旧视图（分组/项目 tabs），因此设置项不再参与判定。
    expect(isProjectSidebarEnabled({ projectSidebarEnabled: false })).toBe(true);
    expect(isProjectSidebarEnabled({ projectSidebarEnabled: true })).toBe(true);
    expect(isProjectSidebarEnabled(null)).toBe(true);
  });

  it("AppSettings 缺省值为 true，且能被 schema 解析出来", () => {
    const settings = appSettingsSchema.parse({});
    expect(settings.projectSidebarEnabled).toBe(true);
    expect(isProjectSidebarEnabled(settings)).toBe(true);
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
    // 任务行沿用侧栏统一的文案来源（文件入口的 aria-label/tooltip 都走 intl）。
    const { container } = render(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(
          TabStoreProvider,
          null,
          createElement(ProjectTaskRows, {
            tasks: tree.tasks,
            onSelect,
            refresh: async () => {},
          }),
        ),
      ),
    );
    // 行本体就是 TaskList 的任务行（上游同一套渲染），不再是本地自绘的 li。
    const rows = container.querySelectorAll("[data-task-item-key]");
    expect(rows).toHaveLength(2);
    expect(container.querySelector('[data-unread-indicator="true"]')).toBeTruthy();
    fireEvent.click(rows[0]!);
    expect(onSelect).toHaveBeenCalledWith("D:/demo", "t1", undefined, undefined, 5);
  });
});
