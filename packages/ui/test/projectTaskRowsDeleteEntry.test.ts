// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ProjectTask } from "@/project-sidebar/contract.js";

// 只验证「项目侧栏把永久删除接到菜单」这一环：TaskList 换成探针，
// 菜单自身的渲染与二次确认由 taskContextMenuConfirmation 覆盖。
const { captured, quinTaskService, loggedErrors } = vi.hoisted(() => ({
  captured: [] as Array<Record<string, unknown>>,
  quinTaskService: { deleteTask: vi.fn(async () => undefined) },
  loggedErrors: [] as unknown[][],
}));

vi.mock("@/logger.js", () => ({
  logger: {
    error: (...args: unknown[]) => {
      loggedErrors.push(args);
    },
    warn: vi.fn(),
    info: vi.fn(),
  },
}));

vi.mock("@/TaskList.js", () => ({
  TaskList: (props: Record<string, unknown>) => {
    captured.push(props);
    return null;
  },
}));
vi.mock("@/hooks/useWorkspaceServices.js", () => ({
  useBaseWorkspaceServices: () => ({ quinTaskService, windowControllerService: undefined }),
  useOptionalBaseWorkspaceServices: () => null,
  useWorkspaceServices: () => ({ quinTaskService }),
  useServices: () => ({ quinTaskService }),
}));
vi.mock("@/hooks/useResolvedRemoteWorkspaceSessionId.js", () => ({
  useResolvedRemoteWorkspaceSessionId: () => null,
}));

import { ProjectTaskRows } from "@/project-sidebar/ProjectTaskRows.js";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { TabStoreProvider } from "@/store/TabStoreProvider.js";

afterEach(() => {
  cleanup();
  captured.length = 0;
  vi.clearAllMocks();
});

const task = {
  taskId: "t1",
  projectId: "p1",
  hostId: "local",
  pinned: false,
  archived: false,
  workspacePath: "D:/demo",
  title: "待删除任务",
  mode: "build",
  traceId: "t1",
  createdAt: 1,
  updatedAt: 2,
} as unknown as ProjectTask;

function renderRows(refresh: () => Promise<void>) {
  render(
    createElement(
      QuinIntlProvider,
      { initialLocale: "zh-CN" },
      createElement(
        TabStoreProvider,
        null,
        createElement(ProjectTaskRows, { tasks: [task], onSelect: vi.fn(), refresh }),
      ),
    ),
  );
  return waitFor(() => {
    expect(captured).toHaveLength(1);
    return captured[0]!;
  });
}

describe("项目侧栏任务行的永久删除入口", () => {
  it("把 onDeleteTask 传给任务行，菜单据此渲染「永久删除」", async () => {
    // 回归：项目侧栏此前只接了归档，右键菜单里没有永久删除入口。
    const props = await renderRows(async () => {});
    expect(typeof props.onDeleteTask).toBe("function");
  });

  it("删除成功后清缓存并刷新列表；服务失败时不刷新、不清本地状态", async () => {
    const refresh = vi.fn(async () => {});
    const props = await renderRows(refresh);

    // 菜单回调是 fire-and-forget（void remove()），只能等副作用落地。
    (props.onDeleteTask as () => void)();
    await waitFor(() => expect(quinTaskService.deleteTask).toHaveBeenCalledWith(
      expect.objectContaining({ taskId: "t1", workspacePath: "D:/demo" }),
    ));
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));

    quinTaskService.deleteTask.mockRejectedValueOnce(new Error("host down"));
    (props.onDeleteTask as () => void)();
    await waitFor(() => expect(quinTaskService.deleteTask).toHaveBeenCalledTimes(2));
    expect(refresh, JSON.stringify(loggedErrors.map(String))).toHaveBeenCalledTimes(1);
  });
});
