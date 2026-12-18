// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { LibraryFolder, LibraryItem, LibraryTree } from "@quin/services";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { LibraryNavColumn } from "@/library/LibraryNavColumn.js";

function makeFolder(id: string, parentId: string, name: string): LibraryFolder {
  return { id, parentId, name, createdAt: 1, updatedAt: 1 };
}

function makeItem(id: string, parentId: string, name: string): LibraryItem {
  return {
    id,
    parentId,
    name,
    ext: "txt",
    originalPath: `/library/${id}.txt`,
    originalFileName: `${name}.txt`,
    size: 1,
    createdAt: 1,
    updatedAt: 1,
    lastOpenedAt: null,
    favorite: false,
    textBytes: 1,
    textTruncated: false,
  };
}

const tree: LibraryTree = {
  rootFolderId: "fld_root",
  folders: [makeFolder("fld_a", "fld_root", "项目资料"), makeFolder("fld_b", "fld_a", "子目录")],
  items: [makeItem("itm_a", "fld_a", "说明"), makeItem("itm_b", "fld_b", "嵌套")],
};

const folderOptions = [
  { id: "fld_root", label: "我的资料（根目录）", depth: 0 },
  { id: "fld_a", label: "项目资料", depth: 1 },
];

function renderNav(overrides: Partial<Parameters<typeof LibraryNavColumn>[0]> = {}) {
  const props = {
    tree,
    activeView: "recent" as const,
    activeFolderId: null,
    collapsedFolderIds: new Set<string>(),
    onSearch: vi.fn(),
    onSelectRecent: vi.fn(),
    onSelectItems: vi.fn(),
    onSelectFolder: vi.fn(),
    onToggleFolder: vi.fn(),
    onCreateFolder: vi.fn(),
    onCreateDoc: vi.fn(),
    onCreateCsv: vi.fn(),
    onUploadFiles: vi.fn(),
    onUploadFolder: vi.fn(),
    onAddLink: vi.fn(),
    onTeamSpacePlus: vi.fn(),
    onOpenItem: vi.fn(),
    onEntryAction: vi.fn(),
    folderOptions,
    ...overrides,
  };
  render(
    createElement(
      QuinIntlProvider,
      { initialLocale: "zh-CN" },
      createElement(LibraryNavColumn, props),
    ),
  );
  return props;
}

/** 用真实 pointerdown 打开 Radix 下拉（与仓库既有测试保持一致）。 */
function openMenu(name: string): void {
  fireEvent.pointerDown(screen.getByRole("button", { name }), { button: 0, ctrlKey: false });
}

/**
 * 选择当前菜单项并等待菜单完全卸载。
 * Radix 的关闭动画未结束就重开菜单时，新菜单的 submenu context 不会挂上，
 * 因此连续操作必须等上一轮菜单真正移除。
 */
async function chooseMenuItem(name: string): Promise<void> {
  fireEvent.click(screen.getByRole("menuitem", { name }));
  await waitFor(() => expect(screen.queryAllByRole("menuitem")).toHaveLength(0));
}

/** 打开某个左栏条目行尾的「…」菜单。 */
function openRowMenu(label: string): void {
  const row = screen.getByText(label).closest(".group");
  if (!row) throw new Error(`未找到「${label}」所在行`);
  fireEvent.pointerDown(within(row as HTMLElement).getByRole("button", { name: "条目操作" }), {
    button: 0,
    ctrlKey: false,
  });
}

afterEach(cleanup);

describe("LibraryNavColumn", () => {
  it("renders WorkBuddy nav sections and forwards search / nav / folder clicks", () => {
    const props = renderNav();

    expect(screen.getByText("资料库")).toBeTruthy();
    expect(screen.getByText("我的资料")).toBeTruthy();
    expect(screen.getByText("团队空间")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "搜索" }));
    expect(props.onSearch).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: "最近" }));
    expect(props.onSelectRecent).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: "本地产物" }));
    expect(props.onSelectItems).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByText("项目资料"));
    expect(props.onSelectFolder).toHaveBeenCalledWith("fld_a");
  });

  it("collapses and expands the my-files and team-space sections", () => {
    renderNav();

    const myFiles = screen.getByRole("button", { name: "我的资料" });
    expect(myFiles.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("项目资料")).toBeTruthy();

    fireEvent.click(myFiles);
    expect(myFiles.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByText("项目资料")).toBeNull();

    fireEvent.click(myFiles);
    expect(myFiles.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("项目资料")).toBeTruthy();

    const teamSpace = screen.getByRole("button", { name: "团队空间" });
    expect(teamSpace.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("团队空间即将开放。")).toBeTruthy();

    fireEvent.click(teamSpace);
    expect(teamSpace.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByText("团队空间即将开放。")).toBeNull();
  });

  it("expands and collapses folders with aria-expanded", () => {
    const props = renderNav();

    // 两个文件夹都含内容，因此各有一个收起按钮；取根级文件夹测试。
    const collapseButton = screen.getAllByRole("button", { name: "收起文件夹" })[0]!;
    expect(collapseButton.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("子目录")).toBeTruthy();

    fireEvent.click(collapseButton);
    expect(props.onToggleFolder).toHaveBeenCalledWith("fld_a");
  });

  it("shows a toggle for folders that only contain files", () => {
    const fileOnlyTree: LibraryTree = {
      rootFolderId: "fld_root",
      folders: [makeFolder("fld_x", "fld_root", "仅文件")],
      items: [makeItem("itm_x", "fld_x", "文档")],
    };
    const props = renderNav({ tree: fileOnlyTree });

    const collapseButton = screen.getByRole("button", { name: "收起文件夹" });
    expect(collapseButton.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(collapseButton);
    expect(props.onToggleFolder).toHaveBeenCalledWith("fld_x");
  });

  it("hides child folders when the parent is collapsed", () => {
    renderNav({ collapsedFolderIds: new Set(["fld_a"]) });

    expect(screen.getByRole("button", { name: "展开文件夹" }).getAttribute("aria-expanded")).toBe(
      "false",
    );
    expect(screen.queryByText("子目录")).toBeNull();
  });

  it("opens the create menu with five WorkBuddy actions and forwards callbacks", async () => {
    const props = renderNav();

    openMenu("新建");
    expect(screen.getAllByRole("menuitem").map((item) => item.textContent)).toEqual([
      "新建文档 (.md)",
      "新建表格 (.csv)",
      "新建文件夹",
      "上传和导入",
      "添加链接",
    ]);

    await chooseMenuItem("新建文档 (.md)");
    expect(props.onCreateDoc).toHaveBeenCalledOnce();

    openMenu("新建");
    await chooseMenuItem("新建表格 (.csv)");
    expect(props.onCreateCsv).toHaveBeenCalledOnce();

    openMenu("新建");
    await chooseMenuItem("新建文件夹");
    expect(props.onCreateFolder).toHaveBeenCalledWith("fld_root");

    openMenu("新建");
    await chooseMenuItem("添加链接");
    expect(props.onAddLink).toHaveBeenCalledOnce();

    openMenu("新建");
    const uploadTrigger = screen.getByRole("menuitem", { name: "上传和导入" });
    uploadTrigger.focus();
    fireEvent.keyDown(uploadTrigger, { key: "ArrowRight" });
    await chooseMenuItem("上传文件");
    expect(props.onUploadFiles).toHaveBeenCalledOnce();

    openMenu("新建");
    const folderUploadTrigger = screen.getByRole("menuitem", { name: "上传和导入" });
    folderUploadTrigger.focus();
    fireEvent.keyDown(folderUploadTrigger, { key: "ArrowRight" });
    await chooseMenuItem("上传文件夹");
    expect(props.onUploadFolder).toHaveBeenCalledOnce();
  });

  it("forwards the team-space plus placeholder action", () => {
    const props = renderNav();
    fireEvent.click(screen.getByRole("button", { name: "团队空间新建" }));
    expect(props.onTeamSpacePlus).toHaveBeenCalledOnce();
  });

  it("forwards add-to-task, rename and delete from a file row menu", async () => {
    const props = renderNav();

    openRowMenu("说明");
    fireEvent.click(await screen.findByRole("menuitem", { name: "添加到任务" }));
    expect(props.onEntryAction).toHaveBeenCalledWith(
      expect.objectContaining({ kind: "item", id: "itm_a", name: "说明" }),
      "addToTask",
      undefined,
    );

    openRowMenu("说明");
    fireEvent.click(await screen.findByRole("menuitem", { name: "重命名" }));
    // 重命名等菜单卸载后的焦点回调再转发：避免输入框被菜单焦点归还冲掉。
    await waitFor(() =>
      expect(props.onEntryAction).toHaveBeenCalledWith(
        expect.objectContaining({ kind: "item", id: "itm_a" }),
        "rename",
        undefined,
      ),
    );

    openRowMenu("说明");
    fireEvent.click(await screen.findByRole("menuitem", { name: "删除" }));
    expect(props.onEntryAction).toHaveBeenCalledWith(
      expect.objectContaining({ kind: "item", id: "itm_a" }),
      "delete",
      undefined,
    );
  });

  it("offers «new subfolder» and move targets on folder row menus", async () => {
    const props = renderNav();

    openRowMenu("项目资料");
    await chooseMenuItem("新建子文件夹");
    expect(props.onEntryAction).toHaveBeenCalledWith(
      expect.objectContaining({ kind: "folder", id: "fld_a", name: "项目资料" }),
      "newSubfolder",
      undefined,
    );

    openRowMenu("项目资料");
    const moveTrigger = screen.getByRole("menuitem", { name: "移动到…" });
    moveTrigger.focus();
    fireEvent.keyDown(moveTrigger, { key: "ArrowRight" });
    await chooseMenuItem("我的资料（根目录）");
    expect(props.onEntryAction).toHaveBeenCalledWith(
      expect.objectContaining({ kind: "folder", id: "fld_a" }),
      "move",
      "fld_root",
    );
  });

  it("does not show «new subfolder» on file row menus and opens previews from the row body", () => {
    const props = renderNav();

    openRowMenu("说明");
    expect(screen.queryByRole("menuitem", { name: "新建子文件夹" })).toBeNull();

    fireEvent.click(screen.getByText("说明"));
    expect(props.onOpenItem).toHaveBeenCalledWith(expect.objectContaining({ id: "itm_a" }));
  });

  it("counts folder items recursively across subfolders", () => {
    renderNav();

    // fld_a 直接有 1 个条目，子目录 fld_b 还有 1 个，递归总数应为 2。
    expect(screen.getByText("2")).toBeTruthy();
  });

  it("marks the active nav row and folder with aria-current", () => {
    renderNav({ activeView: "recent", activeFolderId: null });
    expect(screen.getByRole("button", { name: "最近" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("button", { name: "本地产物" }).hasAttribute("aria-current")).toBe(
      false,
    );

    cleanup();

    renderNav({ activeView: "items", activeFolderId: "fld_a" });
    expect(screen.getByText("项目资料").closest("button")?.getAttribute("aria-current")).toBe(
      "page",
    );
  });

  it("does not show the empty hint when the root folder contains files", () => {
    renderNav({
      tree: {
        rootFolderId: "fld_root",
        folders: [],
        items: [makeItem("itm_root", "fld_root", "根目录文件")],
      },
    });

    expect(screen.queryByText("还没有资料，点右上角导入文件。")).toBeNull();
  });

  it("renders an inline rename input for the renaming file", () => {
    const onRenameChange = vi.fn();
    const onRenameCommit = vi.fn();
    const onRenameCancel = vi.fn();
    renderNav({
      renamingId: "itm_a",
      renameValue: "说明",
      onRenameChange,
      onRenameCommit,
      onRenameCancel,
    });

    const input = screen.getByRole("textbox", { name: "重命名" }) as HTMLInputElement;
    expect(input.value).toBe("说明");

    fireEvent.change(input, { target: { value: "新说明" } });
    expect(onRenameChange).toHaveBeenCalledWith("新说明");

    fireEvent.keyDown(input, { key: "Enter" });
    expect(onRenameCommit).toHaveBeenCalledOnce();

    fireEvent.keyDown(input, { key: "Escape" });
    expect(onRenameCancel).toHaveBeenCalledOnce();
  });

  it("renders an inline rename input for the renaming folder and commits on blur", () => {
    const onRenameChange = vi.fn();
    const onRenameCommit = vi.fn();
    renderNav({
      renamingId: "fld_a",
      renameValue: "项目资料",
      onRenameChange,
      onRenameCommit,
    });

    const input = screen.getByRole("textbox", { name: "重命名" }) as HTMLInputElement;
    expect(input.value).toBe("项目资料");
    expect(screen.queryByText("项目资料")).toBeNull();

    fireEvent.blur(input);
    expect(onRenameCommit).toHaveBeenCalledOnce();
  });

  it("shows the empty hint for an empty tree and disables create actions without a tree", () => {
    renderNav({ tree: { rootFolderId: "fld_root", folders: [], items: [] } });
    expect(screen.getByText("还没有资料，点右上角导入文件。")).toBeTruthy();

    cleanup();

    const props = renderNav({ tree: null });
    openMenu("新建");
    const createFolderItem = screen.getByRole("menuitem", { name: "新建文件夹" });
    expect(createFolderItem.hasAttribute("data-disabled")).toBe(true);
    fireEvent.click(createFolderItem);
    expect(props.onCreateFolder).not.toHaveBeenCalled();
    expect(screen.queryByText("还没有资料，点右上角导入文件。")).toBeNull();
  });
});
