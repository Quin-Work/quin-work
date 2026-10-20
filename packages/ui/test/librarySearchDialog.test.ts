// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { LibraryItem, LibraryTree } from "@quin/services";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { LibrarySearchDialog } from "@/library/LibrarySearchDialog.js";

// cmdk 在 jsdom 下需要 ResizeObserver 与 scrollIntoView。
(globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= class {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
};
Element.prototype.scrollIntoView ??= function scrollIntoView(): void {};

function makeItem(id: string, parentId: string, name: string): LibraryItem {
  return {
    id,
    parentId,
    name,
    ext: "md",
    originalPath: `/library/${id}.md`,
    originalFileName: name,
    size: 10,
    createdAt: 1,
    updatedAt: 2,
    lastOpenedAt: 3,
    favorite: false,
    textBytes: 10,
    textTruncated: false,
  };
}

const report = makeItem("itm_report", "fld_root", "报告.md");
const note = makeItem("itm_note", "fld_docs", "笔记.md");

const tree: LibraryTree = {
  rootFolderId: "fld_root",
  folders: [{ id: "fld_docs", parentId: "fld_root", name: "文档", createdAt: 1, updatedAt: 1 }],
  items: [report, note],
};

function renderDialog(overrides: Partial<Parameters<typeof LibrarySearchDialog>[0]> = {}) {
  const props: Parameters<typeof LibrarySearchDialog>[0] = {
    open: true,
    onOpenChange: vi.fn(),
    tree,
    search: vi.fn(async () => []),
    onOpenItem: vi.fn(),
    ...overrides,
  };
  render(
    createElement(
      QuinIntlProvider,
      { initialLocale: "zh-CN" },
      createElement(LibrarySearchDialog, props),
    ),
  );
  return props;
}

afterEach(cleanup);

describe("LibrarySearchDialog", () => {
  it("shows recently viewed documents with their library location", async () => {
    const props = renderDialog();
    const dialog = await screen.findByRole("dialog");

    expect(within(dialog).getByText("最近浏览")).toBeTruthy();
    expect(within(dialog).getByText("报告.md")).toBeTruthy();
    expect(within(dialog).getByText("我的资料")).toBeTruthy();
    expect(within(dialog).getByText("我的资料 / 文档")).toBeTruthy();

    fireEvent.click(within(dialog).getByText("笔记.md"));
    expect(props.onOpenItem).toHaveBeenCalledWith(note);
    expect(props.onOpenChange).toHaveBeenCalledWith(false);
  });

  it("searches with debounce and shows the matched snippet", async () => {
    const search = vi.fn(async () => [
      { item: note, matchedIn: "content" as const, snippet: "这里命中了关键词" },
    ]);
    renderDialog({ search });
    const dialog = await screen.findByRole("dialog");

    fireEvent.change(within(dialog).getByPlaceholderText("搜索文档"), {
      target: { value: "命中" },
    });

    await waitFor(() => expect(search).toHaveBeenCalledWith("命中"));
    expect(await within(dialog).findByText("这里命中了关键词")).toBeTruthy();
    expect(within(dialog).getByText("搜索结果")).toBeTruthy();
  });

  it("shows the empty state when no document matches", async () => {
    renderDialog({ search: vi.fn(async () => []) });
    const dialog = await screen.findByRole("dialog");

    fireEvent.change(within(dialog).getByPlaceholderText("搜索文档"), {
      target: { value: "不存在" },
    });

    expect(await within(dialog).findByText("没有找到相关文档")).toBeTruthy();
  });
});
