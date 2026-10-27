// @vitest-environment jsdom
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TaskActionMenuContent } from "@/TaskActionMenuContent.js";
import {
  TASK_ARCHIVE_CONFIRM_SKIP_STORAGE_KEY,
  persistSkipTaskArchiveConfirmation,
  readSkipTaskArchiveConfirmation,
  requestTaskArchiveConfirmation,
  requestTaskDeletionConfirmation,
} from "@/lib/taskContextMenuConfirmation.js";

const { confirm } = vi.hoisted(() => ({ confirm: vi.fn() }));
vi.mock("@/hooks/useConfirmDialog.js", () => ({ useConfirmDialog: () => confirm }));

const testIntl = {
  formatMessage: ({ id }: { id: string }, values?: Record<string, string>) =>
    values?.taskTitle ? `${id}:${values.taskTitle}` : id,
};

interface RenderedItem {
  label: string;
  variant?: string;
  onSelect?: () => void;
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  document.body.replaceChildren();
  vi.clearAllMocks();
});

describe("任务右键菜单的归档/删除确认", () => {
  it("偏好键使用 quin- 前缀，只认显式 true，损坏值回退为仍需确认", () => {
    expect(TASK_ARCHIVE_CONFIRM_SKIP_STORAGE_KEY.startsWith("quin-")).toBe(true);
    expect(readSkipTaskArchiveConfirmation()).toBe(false);

    window.localStorage.setItem(TASK_ARCHIVE_CONFIRM_SKIP_STORAGE_KEY, "true");
    expect(readSkipTaskArchiveConfirmation()).toBe(true);

    window.localStorage.setItem(TASK_ARCHIVE_CONFIRM_SKIP_STORAGE_KEY, "{\"skip\":1}");
    expect(readSkipTaskArchiveConfirmation()).toBe(false);

    // storage 读取抛错（隐私模式/受限环境）同样回退为“仍需确认”。
    expect(
      readSkipTaskArchiveConfirmation({
        getItem: () => {
          throw new Error("denied");
        },
        setItem: () => {},
      }),
    ).toBe(false);
  });

  it("归档确认带任务标题与“不再提示”复选框；勾选后确认才落盘偏好，取消不落盘", async () => {
    const requestConfirmation = vi.fn(
      async (_payload: { checkbox?: { onCheckedChange: (checked: boolean) => void } }) =>
        true,
    );
    await expect(
      requestTaskArchiveConfirmation({
        requestConfirmation,
        intl: testIntl,
        taskTitle: "排查登录",
      }),
    ).resolves.toBe(true);

    const payload = requestConfirmation.mock.calls[0]?.[0];
    expect(payload?.title).toBe("confirmDialog.taskArchiveTitle:排查登录");
    expect(payload?.description).toBe("confirmDialog.taskArchiveDescription");
    expect(payload?.confirmLabel).toBe("taskList.archive");
    expect(payload?.cancelLabel).toBe("common.cancel");
    expect(payload?.checkbox?.label).toBe("confirmDialog.taskArchiveSkipNextTime");
    // 只勾选、未确认时不能落盘。
    payload?.checkbox?.onCheckedChange(true);
    expect(readSkipTaskArchiveConfirmation()).toBe(false);

    // 勾选后取消：偏好保持关闭。
    requestConfirmation.mockImplementationOnce(async (request) => {
      request.checkbox?.onCheckedChange(true);
      return false;
    });
    await expect(
      requestTaskArchiveConfirmation({
        requestConfirmation,
        intl: testIntl,
        taskTitle: "排查登录",
      }),
    ).resolves.toBe(false);
    expect(readSkipTaskArchiveConfirmation()).toBe(false);

    // 勾选并确认：偏好开启，后续归档不再弹框。
    requestConfirmation.mockImplementationOnce(async (request) => {
      request.checkbox?.onCheckedChange(true);
      return true;
    });
    await expect(
      requestTaskArchiveConfirmation({
        requestConfirmation,
        intl: testIntl,
        taskTitle: "排查登录",
      }),
    ).resolves.toBe(true);
    expect(readSkipTaskArchiveConfirmation()).toBe(true);

    requestConfirmation.mockClear();
    await expect(
      requestTaskArchiveConfirmation({
        requestConfirmation,
        intl: testIntl,
        taskTitle: "排查登录",
      }),
    ).resolves.toBe(true);
    expect(requestConfirmation).not.toHaveBeenCalled();
  });

  it("已勾选“不再提示”后归档不再弹框", async () => {
    persistSkipTaskArchiveConfirmation(true);
    const requestConfirmation = vi.fn(async () => true);
    await expect(
      requestTaskArchiveConfirmation({
        requestConfirmation,
        intl: testIntl,
        taskTitle: "排查登录",
      }),
    ).resolves.toBe(true);
    expect(requestConfirmation).not.toHaveBeenCalled();
  });

  it("永久删除确认使用 destructive 语义且不带“不再提示”复选框", async () => {
    const requestConfirmation = vi.fn(async () => true);
    await expect(
      requestTaskDeletionConfirmation({ requestConfirmation, intl: testIntl }),
    ).resolves.toBe(true);

    const payload = requestConfirmation.mock.calls[0]?.[0];
    expect(payload?.title).toBe("confirmDialog.taskDeleteTitle");
    expect(payload?.description).toBe("confirmDialog.taskDeleteDescription");
    expect(payload?.confirmLabel).toBe("common.delete");
    expect(payload?.confirmVariant).toBe("destructive");
    expect(payload?.checkbox).toBeUndefined();
  });
});

describe("TaskActionMenuContent 底部危险动作", () => {
  function renderMenu(overrides: Record<string, unknown> = {}) {
    const items: RenderedItem[] = [];
    const callbacks = {
      onTogglePinTask: vi.fn(),
      onStartRenameTask: vi.fn(),
      onArchiveTask: vi.fn(),
      onDeleteTask: vi.fn(),
      onMarkTaskAsUnread: vi.fn(),
      onOpenTaskPathInFileManager: vi.fn(),
      onCopyWorkspacePath: vi.fn(),
      onCopyTaskPath: vi.fn(),
      onCopyTaskLogPath: vi.fn(),
      onOpenProviderConfig: vi.fn(),
    };

    render(
      createElement(TaskActionMenuContent, {
        intl: testIntl,
        isPinned: false,
        fileManagerLabel: "taskList.openInFinder",
        taskSessionFile: { loading: false, path: "/tmp/session.md", exists: true },
        taskNativeSessionLogFile: {
          loading: false,
          path: "/tmp/session.jsonl",
          exists: true,
        },
        providerConfigFile: { loading: false, path: "/tmp/config.json", exists: true },
        taskTitle: "排查登录",
        Item: ({
          children,
          variant,
          onSelect,
        }: {
          children: ReactNode;
          variant?: string;
          onSelect?: () => void;
        }) => {
          items.push({ label: String(children), variant, onSelect });
          return createElement("button", { "data-variant": variant, onClick: onSelect }, children);
        },
        Separator: () => createElement("hr"),
        ...callbacks,
        ...overrides,
      }),
    );

    return { items, callbacks };
  }

  it("归档与永久删除位于菜单最下方且都是 destructive", () => {
    const { items } = renderMenu();
    const tail = items.slice(-2);
    expect(tail.map((item) => item.label)).toEqual([
      "taskList.archive",
      "taskList.deletePermanently",
    ]);
    expect(tail.map((item) => item.variant)).toEqual(["destructive", "destructive"]);
    // 归档不再占据原有的靠前位置。
    expect(items.filter((item) => item.label === "taskList.archive")).toHaveLength(1);
  });

  it("未接线 onDeleteTask 时不渲染永久删除入口", () => {
    const { items } = renderMenu({ onDeleteTask: undefined });
    expect(items.map((item) => item.label)).not.toContain("taskList.deletePermanently");
  });

  it("确认归档后才执行归档；取消不执行", async () => {
    const { items, callbacks } = renderMenu();
    const archiveItem = items.find((item) => item.label === "taskList.archive");

    confirm.mockResolvedValueOnce(false);
    fireEvent.click(screenButton("taskList.archive"));
    await waitFor(() => expect(confirm).toHaveBeenCalledTimes(1));
    expect(callbacks.onArchiveTask).not.toHaveBeenCalled();
    expect(archiveItem?.onSelect).toBeDefined();

    confirm.mockResolvedValueOnce(true);
    fireEvent.click(screenButton("taskList.archive"));
    await waitFor(() => expect(callbacks.onArchiveTask).toHaveBeenCalledTimes(1));
  });

  it("确认永久删除后才执行删除", async () => {
    const { callbacks } = renderMenu();
    confirm.mockResolvedValueOnce(true);
    fireEvent.click(screenButton("taskList.deletePermanently"));
    await waitFor(() => expect(confirm).toHaveBeenCalledTimes(1));
    expect(confirm.mock.calls[0]?.[0]?.confirmVariant).toBe("destructive");
    await waitFor(() => expect(callbacks.onDeleteTask).toHaveBeenCalledTimes(1));
  });
});

function screenButton(label: string): HTMLElement {
  const button = [...document.querySelectorAll("button")].find(
    (candidate) => candidate.textContent === label,
  );
  if (!button) {
    throw new Error(`menu item not found: ${label}`);
  }
  return button;
}
