// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { LibraryFolder, LibraryItem } from "@quin/services";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { LibraryFileList, type LibraryFileListProps } from "@/library/LibraryFileList.js";

const item: LibraryItem = {
  id: "itm_1",
  parentId: "fld_root",
  name: "报告.md",
  ext: "md",
  originalPath: "/tmp/report.md",
  originalFileName: "报告.md",
  size: 1024,
  createdAt: 1,
  updatedAt: 2,
  lastOpenedAt: null,
  textBytes: 10,
  textTruncated: false,
  favorite: false,
};

const folder: LibraryFolder = {
  id: "fld_docs",
  parentId: "fld_root",
  name: "文档",
  createdAt: 1,
  updatedAt: 1,
};

/** 渲染列表并返回全部 props，未指定的回调统一用 vi.fn()。 */
function renderList(overrides: Partial<LibraryFileListProps> = {}): LibraryFileListProps {
  const props: LibraryFileListProps = {
    groups: [{ key: "root", label: "我的资料", items: [item] }],
    selectedIds: new Set<string>(),
    sort: { field: "updatedAt", order: "desc" },
    onSortChange: vi.fn(),
    onOpenItem: vi.fn(),
    onToggleSelect: vi.fn(),
    onOpenFolder: vi.fn(),
    onAction: vi.fn(),
    folderOptions: [],
    renamingId: null,
    renameValue: "",
    onRenameChange: vi.fn(),
    onRenameCommit: vi.fn(),
    onRenameCancel: vi.fn(),
    ...overrides,
  };
  render(createElement(QuinIntlProvider, { initialLocale: "zh-CN" }, createElement(LibraryFileList, props)));
  return props;
}

/** 用键盘打开第一行的 ⋯ 菜单（Radix 在 jsdom 下支持 ArrowDown 触发）。 */
function openRowMenu() {
  fireEvent.keyDown(screen.getByRole("button", { name: "条目操作" }), { key: "ArrowDown" });
}

afterEach(cleanup);

describe("LibraryFileList", () => {
  it("renders groups and opens a file", () => {
    const props = renderList();
    expect(screen.getByText("我的资料")).toBeTruthy();
    expect(screen.getByText("本机")).toBeTruthy();
    fireEvent.click(screen.getByText("报告.md"));
    expect(props.onOpenItem).toHaveBeenCalledWith(item);
    fireEvent.click(screen.getByText("名称"));
    expect(props.onSortChange).toHaveBeenCalledWith("name");
  });

  it("renders the search snippet under the file name", () => {
    renderList({ snippets: new Map([["itm_1", "包含关键词的命中上下文"]]) });
    expect(screen.getByText("包含关键词的命中上下文")).toBeTruthy();
    expect(screen.getByText("报告.md")).toBeTruthy();
  });

  it("does not render a snippet in the regular list", () => {
    renderList();
    expect(screen.queryByText("包含关键词的命中上下文")).toBeNull();
  });

  it("selects the correct row by its accessible name", () => {
    const props = renderList();
    fireEvent.click(screen.getByRole("checkbox", { name: "报告.md" }));
    expect(props.onToggleSelect).toHaveBeenCalledWith("itm_1");
  });

  it("exposes sort arrows and aria-sort for the active column", () => {
    const props = renderList({ sort: { field: "name", order: "asc" } });
    const nameHeader = screen.getByRole("columnheader", { name: /名称/ });
    expect(nameHeader.getAttribute("aria-sort")).toBe("ascending");
    expect(nameHeader.querySelector("svg")).not.toBeNull();
    expect(screen.getByRole("columnheader", { name: /类型/ }).getAttribute("aria-sort")).toBe("none");

    fireEvent.click(screen.getByText("类型"));
    expect(props.onSortChange).toHaveBeenCalledWith("type");
  });

  it("shows a descending arrow for the active sort order", () => {
    renderList({ sort: { field: "updatedAt", order: "desc" } });
    const updatedHeader = screen.getByRole("columnheader", { name: /更新时间/ });
    expect(updatedHeader.getAttribute("aria-sort")).toBe("descending");
    expect(updatedHeader.querySelector("svg")).not.toBeNull();
  });

  it("shows the default search empty state", () => {
    renderList({ groups: [] });
    expect(screen.getByText("没有匹配的资料。")).toBeTruthy();
  });

  it("shows a caller-provided empty state", () => {
    renderList({ groups: [], emptyTextId: "library.empty.recent" });
    expect(screen.getByText("最近使用的资料会显示在这里。")).toBeTruthy();
  });

  it("renders folder rows at the top and wires open/collapse", () => {
    const props = renderList({
      folders: [{ folder, count: 3 }],
      collapsedFolderIds: new Set(["fld_docs"]),
      onToggleFolder: vi.fn(),
    });
    expect(screen.getByRole("button", { name: "文档" })).toBeTruthy();
    expect(screen.getByText("3")).toBeTruthy();

    const collapseButton = screen.getByRole("button", { name: "展开文件夹" });
    expect(collapseButton.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(collapseButton);
    expect(props.onToggleFolder).toHaveBeenCalledWith("fld_docs");

    fireEvent.click(screen.getByRole("button", { name: "文档" }));
    expect(props.onOpenFolder).toHaveBeenCalledWith("fld_docs");
  });

  it("forwards folder context-menu actions from a folder row", async () => {
    const onEntryAction = vi.fn();
    renderList({ folders: [{ folder, count: 3 }], onEntryAction });

    fireEvent.contextMenu(screen.getByRole("button", { name: "文档" }));
    fireEvent.click(await screen.findByRole("menuitem", { name: "新建子文件夹" }));

    expect(onEntryAction).toHaveBeenCalledWith(
      expect.objectContaining({ kind: "folder", id: "fld_docs", name: "文档" }),
      "newSubfolder",
      undefined,
    );
  });

  it("marks an expanded folder row as such", () => {
    renderList({ folders: [{ folder, count: 0 }] });
    const collapseButton = screen.getByRole("button", { name: "收起文件夹" });
    expect(collapseButton.getAttribute("aria-expanded")).toBe("true");
  });

  it("reveals folder row actions only on hover or focus", () => {
    renderList({ folders: [{ folder, count: 0 }] });

    const plus = screen.getByRole("button", { name: "新建" });
    expect(plus.className).toContain("opacity-0");
    expect(plus.className).toContain("group-hover:opacity-100");
    expect(plus.className).toContain("focus-visible:opacity-100");
  });

  it("shows WorkBuddy upload-to-cloud entry as disabled", async () => {
    renderList();
    openRowMenu();
    const menuItem = await screen.findByRole("menuitem", { name: "上传到云端" });
    expect(menuItem.hasAttribute("data-disabled")).toBe(true);
  });

  it("forwards the add-to-task menu action", async () => {
    const props = renderList();
    openRowMenu();
    fireEvent.click(await screen.findByRole("menuitem", { name: "添加到任务" }));
    expect(props.onAction).toHaveBeenCalledWith(item, "addToTask", undefined);
  });

  it("forwards the share and open-folder menu actions", async () => {
    const props = renderList();
    openRowMenu();
    fireEvent.click(await screen.findByRole("menuitem", { name: "分享给好友" }));
    expect(props.onAction).toHaveBeenCalledWith(item, "share", undefined);

    openRowMenu();
    fireEvent.click(await screen.findByRole("menuitem", { name: "打开文件夹" }));
    expect(props.onAction).toHaveBeenCalledWith(item, "reveal", undefined);
  });

  it("commits a rename on Enter", () => {
    const props = renderList({ renamingId: "itm_1", renameValue: "报告.md" });
    const input = screen.getByRole("textbox", { name: "重命名" });
    fireEvent.change(input, { target: { value: "新报告.md" } });
    expect(props.onRenameChange).toHaveBeenCalledWith("新报告.md");
    fireEvent.keyDown(input, { key: "Enter" });
    expect(props.onRenameCommit).toHaveBeenCalledOnce();
    expect(props.onRenameCancel).not.toHaveBeenCalled();
  });

  it("cancels a rename on Escape without committing", () => {
    const props = renderList({ renamingId: "itm_1", renameValue: "报告.md" });
    fireEvent.keyDown(screen.getByRole("textbox", { name: "重命名" }), { key: "Escape" });
    expect(props.onRenameCancel).toHaveBeenCalledOnce();
    expect(props.onRenameCommit).not.toHaveBeenCalled();
  });

  it("commits a rename on blur", () => {
    const props = renderList({ renamingId: "itm_1", renameValue: "报告.md" });
    fireEvent.blur(screen.getByRole("textbox", { name: "重命名" }));
    expect(props.onRenameCommit).toHaveBeenCalledOnce();
  });

  it("reflects the selected state on the matching row", () => {
    renderList({ selectedIds: new Set(["itm_1"]) });
    expect(screen.getByRole("checkbox", { name: "报告.md" }).getAttribute("aria-checked")).toBe("true");
  });
});
