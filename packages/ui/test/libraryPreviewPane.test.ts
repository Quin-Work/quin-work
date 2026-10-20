// @vitest-environment jsdom
import { createElement, type ReactNode } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LibraryItem } from "@quin/services";
import type { IPlatformService } from "@quin/shared";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { PlatformProvider } from "@/hooks/usePlatform.js";

/**
 * Task 11b：预览态容器。
 *
 * 容器只负责顶栏（返回 / 面包屑 / 自动保存状态 / ⋯ 菜单）与预览上下文接线，
 * 实际读取与渲染交给 `LibraryFileViewer`（这里用 mock 隔离）。
 */

const providerMock = vi.hoisted(() => vi.fn());

vi.mock("@/library/preview/LibraryPreviewContext.js", () => ({
  LibraryPreviewProvider: (props: { children: ReactNode } & Record<string, unknown>) => {
    providerMock(props);
    return props.children;
  },
}));

vi.mock("@/library/preview/LibraryFileViewer.js", () => ({
  LibraryFileViewer: () => createElement("div", { className: "library-markdown" }, "viewer"),
}));

import { LibraryPreviewPane } from "@/library/LibraryPreviewPane.js";

const item: LibraryItem = {
  id: "itm_1",
  parentId: "fld_root",
  name: "报告.md",
  ext: "md",
  originalPath: "/tmp/report.md",
  originalFileName: "报告.md",
  size: 10,
  createdAt: 1,
  updatedAt: 2,
  lastOpenedAt: null,
  textBytes: 10,
  textTruncated: false,
  favorite: false,
};

function renderPane(
  overrides: Partial<Parameters<typeof LibraryPreviewPane>[0]> = {},
): {
  onOpenExternal: ReturnType<typeof vi.fn>;
  onCopyLink: ReturnType<typeof vi.fn>;
  onAddToTask: ReturnType<typeof vi.fn>;
  onVisualize: ReturnType<typeof vi.fn>;
  onSaveText: ReturnType<typeof vi.fn>;
  onReadText: ReturnType<typeof vi.fn>;
} {
  const handlers = {
    onOpenExternal: vi.fn(),
    onCopyLink: vi.fn(),
    onAddToTask: vi.fn(),
    onVisualize: vi.fn(),
    onAiEdit: vi.fn(),
    onSaveText: vi.fn(async () => undefined),
    onReadText: vi.fn(async () => "# 报告"),
  };
  render(
    createElement(
      QuinIntlProvider,
      { initialLocale: "zh-CN" },
      createElement(LibraryPreviewPane, {
        item,
        breadcrumbs: [
          { label: "本地产物" },
          { label: "文档" },
          { label: "子目录" },
          { label: "报告.md" },
        ],
        ...handlers,
        ...overrides,
      }),
    ),
  );
  return handlers;
}

function openMenu(): void {
  fireEvent.keyDown(screen.getByRole("button", { name: "条目操作" }), { key: "ArrowDown" });
}

/** 带平台能力的预览容器：导出与另存为需要宿主实现。 */
function renderWithPlatform(
  platform: Partial<IPlatformService>,
  overrides: Partial<Parameters<typeof LibraryPreviewPane>[0]> = {},
): void {
  render(
    createElement(
      QuinIntlProvider,
      { initialLocale: "zh-CN" },
      createElement(
        PlatformProvider,
        { platform: platform as IPlatformService },
        createElement(LibraryPreviewPane, {
          item,
          breadcrumbs: [{ label: "报告.md" }],
          onOpenExternal: vi.fn(),
          onCopyLink: vi.fn(),
          onAddToTask: vi.fn(),
          onVisualize: vi.fn(),
          onAiEdit: vi.fn(),
          onSaveText: vi.fn(async () => undefined),
          onReadText: vi.fn(async () => "# 报告"),
          onExportBundle: vi.fn(async () => ({
            dataBase64: Buffer.from("# 报告", "utf8").toString("base64"),
            fileName: "报告.zip",
          })),
          ...overrides,
        }),
      ),
    ),
  );
}

/** 打开「导出」子菜单并返回子菜单项。 */
async function openExportSubmenu(): Promise<void> {
  openMenu();
  const trigger = await screen.findByRole("menuitem", { name: "导出" });
  trigger.focus();
  fireEvent.keyDown(trigger, { key: "ArrowRight" });
}

beforeEach(() => {
  providerMock.mockClear();
});

afterEach(cleanup);

describe("LibraryPreviewPane", () => {
  it("shows the clickable breadcrumb without a back button", () => {
    const onNavigate = vi.fn();
    renderPane({
      breadcrumbs: [
        { label: "本地产物", onClick: onNavigate },
        { label: "文档" },
        { label: "报告.md" },
      ],
    });

    expect(screen.getByLabelText("当前目录").textContent).toBe("本地产物/文档/报告.md");
    expect(screen.getByText("viewer")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "返回" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "本地产物" }));
    expect(onNavigate).toHaveBeenCalledOnce();
  });

  it("toggles the sidebar from the header", () => {
    const onToggleNav = vi.fn();
    renderPane({ navCollapsed: false, onToggleNav });

    fireEvent.click(screen.getByRole("button", { name: "收起侧边栏" }));
    expect(onToggleNav).toHaveBeenCalledOnce();
  });

  it("triggers one-click visualization and shares through onCopyLink by default", () => {
    const { onVisualize, onCopyLink } = renderPane();

    fireEvent.click(screen.getByRole("button", { name: "一键可视化" }));
    expect(onVisualize).toHaveBeenCalledWith(item);

    fireEvent.click(screen.getByRole("button", { name: "分享" }));
    expect(onCopyLink).toHaveBeenCalledWith(item);
  });

  it("prefers onShare for the top bar share button", () => {
    const onShare = vi.fn();
    renderPane({ onShare });

    fireEvent.click(screen.getByRole("button", { name: "分享" }));

    expect(onShare).toHaveBeenCalledWith(item);
  });

  it("passes item and saveText to the preview provider", async () => {
    const { onSaveText } = renderPane();

    const props = providerMock.mock.calls.at(-1)?.[0] as {
      item: LibraryItem;
      saveText: (content: string) => Promise<void>;
    };
    expect(props.item).toBe(item);
    expect(props.saveText).toBeTypeOf("function");

    await act(async () => {
      await props.saveText("新内容");
    });

    expect(onSaveText).toHaveBeenCalledWith("itm_1", "新内容");
    expect(await screen.findByText(/已自动保存/u)).toBeTruthy();
  });

  it("routes menu actions through the injected callbacks", async () => {
    const { onAddToTask, onOpenExternal, onCopyLink } = renderPane();

    openMenu();
    fireEvent.click(await screen.findByRole("menuitem", { name: "添加到任务" }));
    expect(onAddToTask).toHaveBeenCalledWith(item);

    openMenu();
    fireEvent.click(await screen.findByRole("menuitem", { name: "用预览器打开" }));
    expect(onOpenExternal).toHaveBeenCalledWith(item);

    openMenu();
    fireEvent.click(await screen.findByRole("menuitem", { name: "复制链接" }));
    expect(onCopyLink).toHaveBeenCalledWith(item);
  });

  it("按 item id 重新挂载时重置缩放，不串到新条目", () => {
    const handlers = {
      onOpenExternal: vi.fn(),
      onCopyLink: vi.fn(),
      onAddToTask: vi.fn(),
      onVisualize: vi.fn(),
      onAiEdit: vi.fn(),
      onSaveText: vi.fn(async () => undefined),
      onReadText: vi.fn(async () => "# 报告"),
    };
    const { rerender } = render(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(LibraryPreviewPane, {
          key: item.id,
          item,
          breadcrumbs: [{ label: "报告.md" }],
          ...handlers,
        }),
      ),
    );

    openMenu();
    fireEvent.click(screen.getByRole("button", { name: "放大" }));
    expect(screen.getByText("110%")).toBeTruthy();
    expect(
      (document.querySelector(".library-preview-content") as HTMLElement).style.zoom,
    ).toBe("1.1");

    rerender(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(LibraryPreviewPane, {
          key: "itm_2",
          item: { ...item, id: "itm_2", name: "另一份.md" },
          breadcrumbs: [{ label: "另一份.md" }],
          ...handlers,
        }),
      ),
    );

    // key 变化触发整棵子树重挂载，savedAt / zoom 等本地状态必须回到初始值。
    openMenu();
    expect(screen.getByText("100%")).toBeTruthy();
  });

  it("exports the Markdown bundle (md + assets zip) through the save dialog", async () => {
    const saveFile = vi.fn(async () => ({ success: true, path: "C:\\tmp\\报告.zip" }));
    renderWithPlatform({ saveFile });

    await openExportSubmenu();
    fireEvent.click(await screen.findByRole("menuitem", { name: "导出 Markdown 包" }));

    await waitFor(() => expect(saveFile).toHaveBeenCalledOnce());
    const payload = saveFile.mock.calls[0]![0] as {
      data: ArrayBuffer;
      suggestedName: string;
    };
    expect(payload.suggestedName).toBe("报告.zip");
    expect(new TextDecoder().decode(payload.data)).toBe("# 报告");
  });

  it("falls back to a plain .md file when bundle export is unavailable", async () => {
    const saveFile = vi.fn(async () => ({ success: true, path: "C:\\tmp\\报告.md" }));
    renderWithPlatform({ saveFile }, { onExportBundle: undefined });

    await openExportSubmenu();
    fireEvent.click(await screen.findByRole("menuitem", { name: "导出 Markdown 包" }));

    await waitFor(() => expect(saveFile).toHaveBeenCalledOnce());
    const payload = saveFile.mock.calls[0]![0] as {
      data: ArrayBuffer;
      suggestedName: string;
    };
    expect(payload.suggestedName).toBe("报告.md");
    expect(new TextDecoder().decode(payload.data)).toBe("# 报告");
  });

  it("exports the rendered Markdown as PDF and cleans up the print host", async () => {
    const printPageToPdf = vi.fn(async () => ({
      success: true,
      data: new ArrayBuffer(8),
    }));
    const saveFile = vi.fn(async () => ({ success: true, path: "C:\\tmp\\报告.pdf" }));
    renderWithPlatform({ printPageToPdf, saveFile });

    await openExportSubmenu();
    fireEvent.click(await screen.findByRole("menuitem", { name: "导出 PDF" }));

    await waitFor(() => expect(printPageToPdf).toHaveBeenCalledOnce());
    await waitFor(() =>
      expect(saveFile).toHaveBeenCalledWith({
        data: expect.any(ArrayBuffer),
        suggestedName: "报告.pdf",
      }),
    );
    expect(document.querySelector(".library-print-host")).toBeNull();
  });

  it("opens the document info dialog from the menu", async () => {
    renderPane();

    openMenu();
    fireEvent.click(await screen.findByRole("menuitem", { name: "文档信息" }));

    expect(await screen.findByRole("dialog")).toBeTruthy();
    expect(screen.getByText("MD")).toBeTruthy();
  });
});
