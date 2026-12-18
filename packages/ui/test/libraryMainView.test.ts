// @vitest-environment jsdom
import { createElement } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ILibraryService } from "@quin/services";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";

/**
 * Task 8：资料库主视图与命令集。
 *
 * 覆盖三块接线：
 * 1. 主视图把 Task 5–7 组件接到真实服务命令上（列表、文件夹、搜索、上传、预览）；
 * 2. 搜索态按条目真实父文件夹分组，避免命中项被错误归入「我的资料」；
 * 3. 命令集在任何服务缺失时都安全早退。
 */

const {
  tree,
  reportItem,
  nestedNote,
  libraryMock,
  libraryState,
  platformMock,
  confirmMock,
  dispatchMock,
  batchDispatchMock,
  clipboardMock,
  toastMock,
} = vi.hoisted(() => {
  const reportItem = {
    id: "itm_report",
    parentId: "fld_root",
    name: "报告.md",
    ext: "md",
    originalPath: "/tmp/report.md",
    originalFileName: "报告.md",
    size: 100,
    createdAt: 1,
    updatedAt: 2,
    lastOpenedAt: null,
    textBytes: 10,
    textTruncated: false,
    favorite: false,
  };
  const nestedNote = {
    id: "itm_note",
    parentId: "fld_nested",
    name: "嵌套笔记.txt",
    ext: "txt",
    originalPath: "/tmp/note.txt",
    originalFileName: "嵌套笔记.txt",
    size: 20,
    createdAt: 3,
    updatedAt: 4,
    lastOpenedAt: null,
    textBytes: 20,
    textTruncated: false,
    favorite: false,
  };
  const nestedCsv = {
    id: "itm_csv",
    parentId: "fld_nested",
    name: "数据.csv",
    ext: "csv",
    originalPath: "/tmp/data.csv",
    originalFileName: "数据.csv",
    size: 30,
    createdAt: 5,
    updatedAt: 6,
    lastOpenedAt: null,
    textBytes: 30,
    textTruncated: false,
    favorite: false,
  };
  const tree = {
    rootFolderId: "fld_root",
    folders: [
      { id: "fld_docs", parentId: "fld_root", name: "文档", createdAt: 1, updatedAt: 1 },
      { id: "fld_nested", parentId: "fld_docs", name: "子目录", createdAt: 1, updatedAt: 1 },
    ],
    items: [reportItem, nestedNote, nestedCsv],
  };

  return {
    tree,
    reportItem,
    nestedNote,
    libraryMock: {
      getTree: vi.fn(),
      createFolder: vi.fn(),
      importFromPaths: vi.fn(),
      createTextItem: vi.fn(),
      updateEntry: vi.fn(),
      recordOpened: vi.fn(),
      deleteEntry: vi.fn(),
      readItemText: vi.fn(),
      writeItemText: vi.fn(),
      snapshotRevision: vi.fn(),
      writeItemAsset: vi.fn(),
      readItemAsset: vi.fn(),
      exportItemBundle: vi.fn(),
      searchLibrary: vi.fn(),
      syncWorkspaceArtifacts: vi.fn(),
    },
    libraryState: { value: null as unknown },
    platformMock: {
      selectFiles: vi.fn(),
      selectDirectory: vi.fn(),
      openExternal: vi.fn(),
      writeClipboardText: vi.fn(),
    },
    confirmMock: vi.fn(),
    dispatchMock: vi.fn(),
    batchDispatchMock: vi.fn(),
    clipboardMock: vi.fn(),
    toastMock: vi.fn(),
  };
});

vi.mock("@/hooks/useLibraryService.js", () => ({
  useLibraryService: () => libraryState.value,
}));

vi.mock("@/hooks/usePlatform.js", () => ({
  usePlatform: () => platformMock,
}));

vi.mock("@/hooks/useConfirmDialog.js", () => ({
  useConfirmDialog: () => confirmMock,
}));

vi.mock("@/library/libraryTaskBridge.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/library/libraryTaskBridge.js")>();
  return {
    ...actual,
    dispatchLibraryAddToTask: dispatchMock,
    dispatchLibraryBatchAddToTask: batchDispatchMock,
  };
});

vi.mock("@/library/libraryClipboard.js", () => ({
  writeLibraryClipboardText: clipboardMock,
}));

vi.mock("@/components/ui/toast.js", () => ({
  toast: toastMock,
}));

const previewPaneProps = vi.hoisted(() => ({
  current: null as Record<string, unknown> | null,
}));

vi.mock("@/library/LibraryPreviewPane.js", () => ({
  LibraryPreviewPane: (props: Record<string, unknown>) => {
    previewPaneProps.current = props;
    const item = props.item as { name: string };
    const crumbs =
      (props.breadcrumbs as readonly { label: string }[] | undefined) ?? [];
    return `preview:${item.name}|${crumbs.map((crumb) => crumb.label).join("/")}`;
  },
}));

import { LibraryMainView, toLibraryFileUrl } from "@/library/LibraryMainView.js";
import { useLibraryCommands } from "@/library/useLibraryCommands.js";

// cmdk（搜索弹窗）在 jsdom 下需要 ResizeObserver；测试不依赖真实布局。
(globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= class {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
};
// cmdk 选中项时会调用 scrollIntoView，jsdom 未实现。
Element.prototype.scrollIntoView ??= function scrollIntoView(): void {};

/**
 * 文件列表顶部文件夹行的「打开」按钮。
 * 左栏同名按钮的文本还带递归数量（如「文档2」），用纯文本内容可精确区分。
 */
async function findFolderRowButton(name: string): Promise<HTMLElement> {
  return waitFor(() => {
    const button = screen
      .getAllByRole("button")
      .find((candidate) => candidate.textContent?.trim() === name);
    if (!button) throw new Error(`文件夹行「${name}」未渲染`);
    return button;
  });
}

/** 左栏目录树中的文件夹按钮（可访问名会拼接递归数量；排除同名的“新建 <文件夹>”按钮）。 */
function getNavFolderButton(name: string): HTMLElement {
  const button = within(screen.getByRole("navigation", { name: "资料库" }))
    .getAllByRole("button")
    .find(
      (candidate) =>
        (candidate.textContent ?? "").trim().startsWith(name) &&
        !(candidate.getAttribute("aria-label") ?? "").startsWith("新建"),
    );
  if (!button) throw new Error(`folder button not found: ${name}`);
  return button;
}

/**
 * 内容区（非左栏）文本。
 * 左栏现在也渲染「我的资料」文件树，同名文件会同时出现在左栏与列表，
 * 因此需要排除 nav 后再断言，避免重复命中。
 */
function getContentText(name: string): HTMLElement {
  const [first] = screen.getAllByText(name).filter((element) => !element.closest("nav"));
  if (!first) throw new Error(`内容区未渲染「${name}」`);
  return first;
}

async function findContentText(name: string): Promise<HTMLElement> {
  return waitFor(() => getContentText(name));
}

function queryContentText(name: string): HTMLElement | undefined {
  return screen.queryAllByText(name).find((element) => !element.closest("nav"));
}

/** 打开指定文件行的 ⋯ 菜单（Radix 在 jsdom 下用 ArrowDown 触发）。 */
function openRowMenuFor(fileName: string): void {
  const row = getContentText(fileName).closest(".group");
  if (!row) throw new Error(`未找到「${fileName}」所在行`);
  fireEvent.keyDown(within(row as HTMLElement).getByRole("button", { name: "条目操作" }), {
    key: "ArrowDown",
  });
}

/** 打开左栏某个条目行尾的「…」菜单（左栏现在不再支持右键）。 */
function openNavRowMenuFor(fileName: string): void {
  const nav = within(screen.getByRole("navigation", { name: "资料库" }));
  const row = nav.getByText(fileName).closest(".group");
  if (!row) throw new Error(`左栏未找到「${fileName}」所在行`);
  fireEvent.pointerDown(within(row as HTMLElement).getByRole("button", { name: "条目操作" }), {
    button: 0,
    ctrlKey: false,
  });
}

/**
 * 模拟真实浏览器里的菜单退场动画：jsdom 不加载项目 CSS，Radix Presence 会立刻判定
 * 「无动画」并同步卸载；这里让 role=menu 的节点在 data-state=closed 时报告 fade-out
 * 动画名，从而保留真实环境中「菜单关闭后仍挂载 ~100ms」的窗口（FocusScope 仍处于
 * trapped 状态）。返回的 cleanup 恢复原始 getComputedStyle。
 */
function stubMenuExitAnimation(): () => void {
  const original = window.getComputedStyle.bind(window);
  window.getComputedStyle = ((
    element: Element,
    pseudo?: string | null,
  ): CSSStyleDeclaration => {
    const style = original(element, pseudo);
    if (element instanceof HTMLElement && element.getAttribute("role") === "menu") {
      return new Proxy(style, {
        get(target, property) {
          if (property === "animationName") {
            return element.getAttribute("data-state") === "closed" ? "fade-out" : "none";
          }
          const value = Reflect.get(target, property, target);
          return typeof value === "function" ? value.bind(target) : value;
        },
      });
    }
    return style;
  }) as typeof window.getComputedStyle;
  return () => {
    window.getComputedStyle = original;
  };
}

/** 触发 Presence 的 animationend，走完菜单退场卸载流程。 */
function finishMenuExitAnimation(): void {
  const menu = document.querySelector<HTMLElement>('[role="menu"]');
  if (!menu) return;
  if (typeof CSS === "undefined" || typeof CSS.escape !== "function") {
    (globalThis as { CSS?: { escape(value: string): string } }).CSS = {
      escape: (value: string) => value,
    };
  }
  const event = new Event("animationend");
  Object.defineProperty(event, "animationName", { value: "fade-out" });
  menu.dispatchEvent(event);
}

/** 切换到「本地产物」：工具栏、搜索和多选只在列表视图提供。 */
function selectLocalArtifacts(): void {
  fireEvent.click(within(screen.getByRole("navigation", { name: "资料库" })).getByRole("button", { name: "本地产物" }));
}

function renderMain(props: Partial<Parameters<typeof LibraryMainView>[0]> = {}) {
  return render(
    createElement(
      QuinIntlProvider,
      { initialLocale: "zh-CN" },
      createElement(LibraryMainView, { enabled: true, ...props }),
    ),
  );
}

/** 命令集测试挂载点：把 hook 返回值暴露给用例直接调用。 */
let commandsHandle: ReturnType<typeof useLibraryCommands> | null = null;
const refreshMock = vi.fn(async () => undefined);
const openPreviewMock = vi.fn();
const closePreviewMock = vi.fn();

function CommandsHarness({ library }: { library: ILibraryService | null }) {
  commandsHandle = useLibraryCommands({
    library,
    tree,
    refresh: refreshMock,
    openPreview: openPreviewMock,
    closePreview: closePreviewMock,
  });
  return null;
}

function renderCommands(library: ILibraryService | null) {
  render(
    createElement(
      QuinIntlProvider,
      { initialLocale: "zh-CN" },
      createElement(CommandsHarness, { library }),
    ),
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  commandsHandle = null;
  libraryState.value = libraryMock;
  libraryMock.getTree.mockResolvedValue(tree);
  libraryMock.searchLibrary.mockResolvedValue([]);
  libraryMock.syncWorkspaceArtifacts.mockResolvedValue({
    imported: [],
    updated: [],
    failures: [],
  });
  libraryMock.importFromPaths.mockResolvedValue({ items: [], failures: [] });
  libraryMock.createFolder.mockResolvedValue({
    id: "fld_new",
    parentId: "fld_root",
    name: "新建文件夹",
    createdAt: 1,
    updatedAt: 1,
  });
  libraryMock.createTextItem.mockResolvedValue(reportItem);
  libraryMock.updateEntry.mockResolvedValue(undefined);
  libraryMock.recordOpened.mockResolvedValue(undefined);
  libraryMock.deleteEntry.mockResolvedValue(undefined);
  libraryMock.readItemText.mockResolvedValue({ text: "", truncated: false });
  libraryMock.writeItemText.mockResolvedValue(reportItem);
  platformMock.selectFiles.mockResolvedValue([]);
  platformMock.selectDirectory.mockResolvedValue(null);
  platformMock.writeClipboardText.mockResolvedValue(true);
  confirmMock.mockResolvedValue(true);
  dispatchMock.mockReturnValue(true);
  batchDispatchMock.mockReturnValue(true);
  clipboardMock.mockResolvedValue(true);
});

afterEach(cleanup);

describe("LibraryMainView", () => {
  it("renders the list, opens a preview and records the open", async () => {
    renderMain();

    fireEvent.click(await findContentText("报告.md"));

    expect(await screen.findByText("preview:报告.md|本地产物/报告.md")).toBeTruthy();
    expect(libraryMock.recordOpened).toHaveBeenCalledWith({ itemId: "itm_report" });
  });

  it("auto-imports workspace artifacts on open and refreshes the tree when new items arrive", async () => {
    libraryMock.syncWorkspaceArtifacts.mockResolvedValueOnce({
      imported: [{ ...reportItem, id: "itm_auto", name: "自动生成.md" }],
      updated: [],
      failures: [],
    });

    renderMain({ workspacePath: "/tmp/quin-workspace", workspaceIdentity: "ws-identity" });

    await waitFor(() =>
      expect(libraryMock.syncWorkspaceArtifacts).toHaveBeenCalledWith(
        expect.objectContaining({
          workspacePath: "/tmp/quin-workspace",
          workspaceIdentity: "ws-identity",
          sinceMs: expect.any(Number),
        }),
      ),
    );
    // 首次渲染读取一次目录树；自动收录到新条目后再刷新一次。
    await waitFor(() => expect(libraryMock.getTree.mock.calls.length).toBeGreaterThanOrEqual(2));
  });

  it("passes the folder chain as the preview breadcrumb", async () => {
    renderMain();
    await findContentText("报告.md");

    fireEvent.click(getNavFolderButton("文档"));
    fireEvent.click(getNavFolderButton("子目录"));
    fireEvent.click(await findContentText("嵌套笔记.txt"));

    expect(
      await screen.findByText("preview:嵌套笔记.txt|本地产物/文档/子目录/嵌套笔记.txt"),
    ).toBeTruthy();
  });

  it("wires preview pane callbacks to services and commands", async () => {
    const onOpenCodeViewer = vi.fn();
    renderMain({ onOpenCodeViewer });
    fireEvent.click(await findContentText("报告.md"));
    await screen.findByText(/^preview:报告\.md/u);

    const props = previewPaneProps.current as {
      onOpenExternal(item: typeof reportItem): void;
      onCopyLink(item: typeof reportItem): void;
      onAddToTask(item: typeof reportItem): void;
      onSaveText(itemId: string, content: string): Promise<void>;
    } | null;
    expect(props).not.toBeNull();

    await act(async () => {
      props!.onCopyLink(reportItem);
      props!.onAddToTask(reportItem);
      await props!.onSaveText("itm_report", "# 更新");
      props!.onOpenExternal(reportItem);
    });

    expect(clipboardMock).toHaveBeenCalledWith("file:///tmp/report.md");
    expect(dispatchMock).toHaveBeenCalledWith({
      entryId: "itm_report",
      kind: "item",
      name: "报告.md",
    });
    expect(libraryMock.writeItemText).toHaveBeenCalledWith({
      itemId: "itm_report",
      content: "# 更新",
    });
    expect(onOpenCodeViewer).toHaveBeenCalledWith({ kind: "file", path: "/tmp/report.md" });
  });

  it("shows direct child folders with recursive counts and drills into them", async () => {
    renderMain();
    await findContentText("报告.md");
    selectLocalArtifacts();

    // 左栏递归计数（文档 + 子目录共 2 条）与列表顶部文件夹行同时存在。
    expect(getNavFolderButton("文档").textContent).toContain("2");
    fireEvent.click(await findFolderRowButton("文档"));

    // 文档内没有直属文件，只有子文件夹「子目录」及其递归数量。
    expect(await findFolderRowButton("子目录")).toBeTruthy();
    expect(screen.getByText("本地产物会显示在这里。")).toBeTruthy();

    fireEvent.click(await findFolderRowButton("子目录"));
    expect(await findContentText("嵌套笔记.txt")).toBeTruthy();
    expect(getContentText("数据.csv")).toBeTruthy();
  });

  it("opens the WorkBuddy search dialog and previews a search hit", async () => {
    renderMain();
    await findContentText("报告.md");

    libraryMock.searchLibrary.mockResolvedValue([
      { item: nestedNote, matchedIn: "content", snippet: "这里是命中的上下文片段" },
    ]);

    fireEvent.click(within(screen.getByRole("navigation", { name: "资料库" })).getByRole("button", { name: "搜索" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("最近浏览")).toBeTruthy();

    fireEvent.change(within(dialog).getByPlaceholderText("搜索文档"), {
      target: { value: "嵌套" },
    });
    await waitFor(() => expect(libraryMock.searchLibrary).toHaveBeenCalledWith({ query: "嵌套" }));

    fireEvent.click(await within(dialog).findByText("嵌套笔记.txt"));
    expect(
      await screen.findByText("preview:嵌套笔记.txt|本地产物/文档/子目录/嵌套笔记.txt"),
    ).toBeTruthy();
    expect(libraryMock.recordOpened).toHaveBeenCalledWith({ itemId: "itm_note" });
  });

  it("imports selected files into the current folder and refreshes the tree", async () => {
    renderMain();
    await findContentText("报告.md");
    selectLocalArtifacts();
    platformMock.selectFiles.mockResolvedValue(["/tmp/new.md"]);

    const nav = within(screen.getByRole("navigation", { name: "资料库" }));
    fireEvent.pointerDown(nav.getByRole("button", { name: "新建" }), {
      button: 0,
      ctrlKey: false,
    });
    const uploadTrigger = await screen.findByRole("menuitem", { name: "上传和导入" });
    uploadTrigger.focus();
    fireEvent.keyDown(uploadTrigger, { key: "ArrowRight" });
    fireEvent.click(await screen.findByRole("menuitem", { name: "上传文件" }));

    await waitFor(() =>
      expect(libraryMock.importFromPaths).toHaveBeenCalledWith({
        parentId: "fld_root",
        paths: ["/tmp/new.md"],
      }),
    );
    await waitFor(() => expect(libraryMock.getTree).toHaveBeenCalledTimes(2));
  });

  it("shows the unavailable hint when no library service is provided", () => {
    libraryState.value = null;
    renderMain();
    expect(screen.getByText("当前连接不提供资料库。")).toBeTruthy();
  });

  it("switches between the recent page and the local assets list layout", async () => {
    renderMain();
    await findContentText("报告.md");

    const nav = within(screen.getByRole("navigation", { name: "资料库" }));
    const recentButton = nav.getByRole("button", { name: "最近" });
    const itemsButton = nav.getByRole("button", { name: "本地产物" });
    expect(recentButton.getAttribute("aria-current")).toBe("page");
    // 最近页：有 tab 与类型筛选，没有目录面包屑和返回按钮。
    expect(screen.getByRole("region", { name: "最近" })).toBeTruthy();
    expect(screen.getByRole("tab", { name: "我分享的" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "返回资料库" })).toBeNull();
    expect(screen.queryByLabelText("当前目录")).toBeNull();

    fireEvent.click(itemsButton);
    expect(itemsButton.getAttribute("aria-current")).toBe("page");
    expect(recentButton.getAttribute("aria-current")).toBeNull();
    expect(screen.queryByRole("region", { name: "最近" })).toBeNull();
    expect(screen.getByLabelText("当前目录").textContent).toBe("本地产物");
    expect(await findContentText("报告.md")).toBeTruthy();
  });

  it("filters by file type", async () => {
    renderMain();
    await findContentText("报告.md");

    fireEvent.pointerDown(screen.getByRole("button", { name: "全部类型" }), {
      button: 0,
      ctrlKey: false,
    });
    fireEvent.click(await screen.findByRole("menuitem", { name: "Markdown" }));

    await waitFor(() => expect(queryContentText("嵌套笔记.txt")).toBeUndefined());
    expect(queryContentText("数据.csv")).toBeUndefined();
    expect(getContentText("报告.md")).toBeTruthy();
  });

  it("sorts the local assets list and toggles the direction", async () => {
    renderMain();
    await findContentText("报告.md");

    fireEvent.click(
      within(screen.getByRole("navigation", { name: "资料库" })).getByRole("button", { name: "本地产物" }),
    );
    const nameHeader = screen.getByRole("columnheader", { name: /名称/ });
    const nameSortButton = screen.getByText("名称");
    expect(nameHeader.getAttribute("aria-sort")).toBe("none");

    fireEvent.click(nameSortButton);
    await waitFor(() => expect(nameHeader.getAttribute("aria-sort")).toBe("descending"));

    fireEvent.click(nameSortButton);
    await waitFor(() => expect(nameHeader.getAttribute("aria-sort")).toBe("ascending"));
  });

  it("supports multi-select and clears the selection", async () => {
    renderMain();
    await findContentText("报告.md");
    selectLocalArtifacts();

    fireEvent.click(screen.getByRole("checkbox", { name: "报告.md" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "嵌套笔记.txt" }));
    expect(await screen.findByText("已选 2 项")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "取消选择" }));
    await waitFor(() => expect(screen.queryByText("已选 2 项")).toBeNull());
  });

  it("toggles favorite from the row menu", async () => {
    renderMain();
    await findContentText("报告.md");
    selectLocalArtifacts();

    openRowMenuFor("报告.md");
    fireEvent.click(await screen.findByRole("menuitem", { name: "收藏" }));

    await waitFor(() =>
      expect(libraryMock.updateEntry).toHaveBeenCalledWith({
        entryId: "itm_report",
        favorite: true,
      }),
    );
    await waitFor(() => expect(libraryMock.getTree).toHaveBeenCalledTimes(2));
  });

  it("shows a clickable local-assets breadcrumb instead of a back button", async () => {
    renderMain();
    await findContentText("报告.md");

    fireEvent.click(getNavFolderButton("文档"));
    const breadcrumb = await waitFor(() => screen.getByLabelText("当前目录"));
    expect(breadcrumb.textContent).toBe("本地产物/文档");
    expect(screen.queryByRole("button", { name: "返回资料库" })).toBeNull();

    fireEvent.click(within(breadcrumb).getByRole("button", { name: "本地产物" }));
    await waitFor(() =>
      expect(screen.getByLabelText("当前目录").textContent).toBe("本地产物"),
    );
    expect(await findContentText("报告.md")).toBeTruthy();
  });

  it("collapses and expands the library sidebar from the header", async () => {
    renderMain();
    await findContentText("报告.md");
    expect(screen.getByRole("navigation", { name: "资料库" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "收起侧边栏" }));
    expect(screen.queryByRole("navigation")).toBeNull();
    expect(screen.getByRole("button", { name: "展开侧边栏" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "展开侧边栏" }));
    expect(screen.getByRole("navigation", { name: "资料库" })).toBeTruthy();
  });

  it("opens the search dialog on Ctrl/Cmd+K", async () => {
    renderMain();
    await findContentText("报告.md");
    selectLocalArtifacts();

    fireEvent.keyDown(document, { key: "k", ctrlKey: true });
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("最近浏览")).toBeTruthy();
  });

  it("starts an inline rename in the nav column from the nav row menu", async () => {
    renderMain();
    await findContentText("报告.md");

    const nav = within(screen.getByRole("navigation", { name: "资料库" }));
    openNavRowMenuFor("报告.md");
    fireEvent.click(await screen.findByRole("menuitem", { name: "重命名" }));

    // 左栏自身立即进入输入态，不再依赖列表是否恰好渲染该条目。
    const input = await nav.findByRole("textbox", { name: "重命名" });
    expect((input as HTMLInputElement).value).toBe("报告.md");
  });

  it("renames a folder from the nav row menu", async () => {
    renderMain();
    await findContentText("报告.md");

    const nav = within(screen.getByRole("navigation", { name: "资料库" }));
    openNavRowMenuFor("文档");
    fireEvent.click(await screen.findByRole("menuitem", { name: "重命名" }));

    const input = (await nav.findByRole("textbox", { name: "重命名" })) as HTMLInputElement;
    expect(input.value).toBe("文档");
  });

  it("keeps the inline rename input mounted and focused after the menu closes", async () => {
    const restoreComputedStyle = stubMenuExitAnimation();
    try {
      renderMain();
      await findContentText("报告.md");

      const nav = within(screen.getByRole("navigation", { name: "资料库" }));
      const row = nav.getByText("文档").closest(".group") as HTMLElement;
      const menuButton = within(row).getByRole("button", { name: "条目操作" });
      // 真实浏览器里点击按钮会先聚焦触发按钮，菜单关闭后 Radix 才把焦点“还”给它。
      menuButton.focus();
      openNavRowMenuFor("文档");
      fireEvent.click(await screen.findByRole("menuitem", { name: "重命名" }));
      // 退场动画期间先让旧实现把输入框挂出来（新实现此时仍在等菜单真正关闭）。
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 40));
      });
      finishMenuExitAnimation();
      await waitFor(() => expect(document.querySelector('[role="menu"]')).toBeNull());
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 60));
      });
      const input = nav.queryByRole("textbox", { name: "重命名" }) as HTMLInputElement | null;
      expect(input).not.toBeNull();
      expect(document.activeElement).toBe(input);
      expect(libraryMock.updateEntry).not.toHaveBeenCalled();
    } finally {
      restoreComputedStyle();
    }
  });

  it("keeps the context-menu inline rename input focused after the menu closes", async () => {
    const restoreComputedStyle = stubMenuExitAnimation();
    try {
      renderMain();
      selectLocalArtifacts();
      const folderRow = await findFolderRowButton("文档");

      folderRow.focus();
      fireEvent.contextMenu(folderRow);
      fireEvent.click(await screen.findByRole("menuitem", { name: "重命名" }));
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 40));
      });
      finishMenuExitAnimation();
      await waitFor(() => expect(document.querySelector('[role="menu"]')).toBeNull());
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 60));
      });
      const input = screen.queryByRole("textbox", { name: "重命名" }) as HTMLInputElement | null;
      expect(input).not.toBeNull();
      expect(document.activeElement).toBe(input);
      expect(libraryMock.updateEntry).not.toHaveBeenCalled();
    } finally {
      restoreComputedStyle();
    }
  });

  it("creates a subfolder from the nav folder row menu", async () => {
    renderMain();
    await findContentText("报告.md");

    openNavRowMenuFor("文档");
    fireEvent.click(await screen.findByRole("menuitem", { name: "新建子文件夹" }));

    await waitFor(() =>
      expect(libraryMock.createFolder).toHaveBeenCalledWith({
        parentId: "fld_docs",
        name: "新建文件夹",
      }),
    );
  });

  it("deletes a folder from the list folder-row context menu", async () => {
    renderMain();
    selectLocalArtifacts();
    const folderRow = await findFolderRowButton("文档");

    fireEvent.contextMenu(folderRow);
    fireEvent.click(await screen.findByRole("menuitem", { name: "删除" }));

    await waitFor(() =>
      expect(libraryMock.deleteEntry).toHaveBeenCalledWith({ entryId: "fld_docs" }),
    );
  });

  it("renames a folder from the list folder-row context menu", async () => {
    renderMain();
    selectLocalArtifacts();
    const folderRow = await findFolderRowButton("文档");

    fireEvent.contextMenu(folderRow);
    fireEvent.click(await screen.findByRole("menuitem", { name: "重命名" }));

    const input = (await screen.findByRole("textbox", { name: "重命名" })) as HTMLInputElement;
    expect(input.value).toBe("文档");
  });

  it("moves the selection to the chosen folder instead of the root", async () => {
    renderMain();
    await findContentText("报告.md");
    selectLocalArtifacts();

    fireEvent.click(screen.getByRole("checkbox", { name: "报告.md" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "嵌套笔记.txt" }));

    fireEvent.keyDown(screen.getByRole("button", { name: "移动到…" }), { key: "ArrowDown" });
    fireEvent.click(await screen.findByRole("menuitem", { name: "文档" }));

    await waitFor(() =>
      expect(libraryMock.updateEntry).toHaveBeenCalledWith({
        entryId: "itm_report",
        newParentId: "fld_docs",
      }),
    );
    expect(libraryMock.updateEntry).toHaveBeenCalledWith({
      entryId: "itm_note",
      newParentId: "fld_docs",
    });
  });

  it("creates a single batch task for multi-select add-to-task", async () => {
    renderMain();
    await findContentText("报告.md");
    selectLocalArtifacts();

    fireEvent.click(screen.getByRole("checkbox", { name: "报告.md" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "嵌套笔记.txt" }));
    fireEvent.click(screen.getByRole("button", { name: "添加到任务" }));

    expect(batchDispatchMock).toHaveBeenCalledWith({
      entries: [
        { entryId: "itm_report", name: "报告.md" },
        { entryId: "itm_note", name: "嵌套笔记.txt" },
      ],
    });
    // 多选不能逐条派发单条事件（否则会创建多个任务）。
    expect(dispatchMock).not.toHaveBeenCalled();
  });

  it("shows a failure toast when clipboard writing fails", async () => {
    clipboardMock.mockResolvedValue(false);
    renderMain();
    fireEvent.click(await findContentText("报告.md"));
    await screen.findByText(/^preview:报告\.md/u);

    const props = previewPaneProps.current as {
      onCopyLink(item: typeof reportItem): void;
    } | null;
    await act(async () => {
      props!.onCopyLink(reportItem);
    });

    expect(toastMock).toHaveBeenCalledWith("复制失败");
    expect(toastMock).not.toHaveBeenCalledWith("链接已复制");
  });

  it("limits the recent root view to 50 items", async () => {
    const manyItems = Array.from({ length: 60 }, (_, index) => ({
      ...reportItem,
      id: `itm_${index}`,
      name: `资料 ${index}.md`,
      updatedAt: index,
    }));
    libraryMock.getTree.mockResolvedValue({ ...tree, items: manyItems });

    renderMain();
    await findContentText("资料 59.md");
    const recentRegion = within(screen.getByRole("region", { name: "最近" }));
    const rows = recentRegion
      .getAllByRole("button")
      .filter((button) => /^资料 \d+\.md/u.test(button.textContent ?? ""));
    expect(rows).toHaveLength(50);
    // 第 50 条之后的条目不出现在最近页。
    expect(recentRegion.queryByText("资料 9.md")).toBeNull();
  });
});

describe("toLibraryFileUrl", () => {
  it("converts Windows drive paths to file:///C:/...", () => {
    expect(toLibraryFileUrl("C:\\Users\\me\\报告.md")).toBe(
      "file:///C:/Users/me/%E6%8A%A5%E5%91%8A.md",
    );
  });

  it("converts UNC paths to file://server/share/...", () => {
    expect(toLibraryFileUrl("\\\\server\\share\\a b.md")).toBe("file://server/share/a%20b.md");
  });

  it("keeps POSIX absolute paths and percent-encodes spaces, # and ?", () => {
    expect(toLibraryFileUrl("/tmp/report.md")).toBe("file:///tmp/report.md");
    expect(toLibraryFileUrl("/tmp/a b#c?.md")).toBe("file:///tmp/a%20b%23c%3F.md");
  });
});

describe("useLibraryCommands", () => {
  it("wires rename, move, favorite and delete to the library service", async () => {
    renderCommands(libraryMock as unknown as ILibraryService);
    expect(commandsHandle).not.toBeNull();

    await act(async () => {
      await commandsHandle!.handleRename("itm_report", "  新报告.md  ");
    });
    expect(libraryMock.updateEntry).toHaveBeenCalledWith({
      entryId: "itm_report",
      name: "新报告.md",
    });
    expect(refreshMock).toHaveBeenCalled();

    await act(async () => {
      await commandsHandle!.handleMove("itm_report", "fld_docs");
    });
    expect(libraryMock.updateEntry).toHaveBeenCalledWith({
      entryId: "itm_report",
      newParentId: "fld_docs",
    });

    await act(async () => {
      await commandsHandle!.handleToggleFavorite(reportItem);
    });
    expect(libraryMock.updateEntry).toHaveBeenCalledWith({
      entryId: "itm_report",
      favorite: true,
    });

    await act(async () => {
      await commandsHandle!.handleDelete({ kind: "item", ...reportItem });
    });
    expect(confirmMock).toHaveBeenCalledOnce();
    expect(libraryMock.deleteEntry).toHaveBeenCalledWith({ entryId: "itm_report" });
    expect(closePreviewMock).toHaveBeenCalled();
  });

  it("wires create doc / csv / folder, add-link and add-to-task", async () => {
    renderCommands(libraryMock as unknown as ILibraryService);

    await act(async () => {
      await commandsHandle!.handleCreateDoc("fld_root");
    });
    expect(libraryMock.createTextItem).toHaveBeenCalledWith({
      parentId: "fld_root",
      name: "未命名文档",
      ext: "md",
      content: "",
    });
    expect(openPreviewMock).toHaveBeenCalledWith(reportItem);

    await act(async () => {
      await commandsHandle!.handleCreateCsv("fld_root");
    });
    expect(libraryMock.createTextItem).toHaveBeenCalledWith({
      parentId: "fld_root",
      name: "未命名表格",
      ext: "csv",
      content: "",
    });

    await act(async () => {
      await commandsHandle!.handleCreateFolder("fld_root");
    });
    expect(libraryMock.createFolder).toHaveBeenCalledWith({
      parentId: "fld_root",
      name: "新建文件夹",
    });

    await act(async () => {
      await commandsHandle!.handleConfirmAddLink("fld_root", {
        url: "https://example.com/page",
        title: "示例",
      });
    });
    expect(libraryMock.createTextItem).toHaveBeenCalledWith({
      parentId: "fld_root",
      name: "示例.md",
      ext: "md",
      content: "# 示例\n\nhttps://example.com/page",
    });

    commandsHandle!.handleAddToTask({ kind: "item", ...reportItem });
    expect(dispatchMock).toHaveBeenCalledWith({
      entryId: "itm_report",
      kind: "item",
      name: "报告.md",
    });
  });

  it("does not call the service for empty-content add-to-task", () => {
    renderCommands(libraryMock as unknown as ILibraryService);

    commandsHandle!.handleAddToTask({ kind: "item", ...reportItem, textBytes: 0 });
    expect(dispatchMock).not.toHaveBeenCalled();
  });

  it("early-returns every command when the library service is missing", async () => {
    renderCommands(null);
    expect(commandsHandle).not.toBeNull();

    await act(async () => {
      await commandsHandle!.handleDelete({ kind: "item", ...reportItem });
      await commandsHandle!.handleRename("itm_report", "新名字");
      await commandsHandle!.handleMove("itm_report", "fld_docs");
      await commandsHandle!.handleToggleFavorite(reportItem);
      await commandsHandle!.handleCreateDoc("fld_root");
      await commandsHandle!.handleCreateCsv("fld_root");
      await commandsHandle!.handleCreateFolder("fld_root");
      await commandsHandle!.handleConfirmAddLink("fld_root", {
        url: "https://example.com",
        title: null,
      });
      commandsHandle!.handleAddToTask({ kind: "item", ...reportItem });
    });

    expect(confirmMock).not.toHaveBeenCalled();
    expect(libraryMock.deleteEntry).not.toHaveBeenCalled();
    expect(libraryMock.updateEntry).not.toHaveBeenCalled();
    expect(libraryMock.createTextItem).not.toHaveBeenCalled();
    expect(libraryMock.createFolder).not.toHaveBeenCalled();
    expect(dispatchMock).not.toHaveBeenCalled();
  });
});
