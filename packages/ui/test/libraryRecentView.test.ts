// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { LibraryFolder, LibraryItem, LibraryTree } from "@quin/services";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { LibraryRecentView, type LibraryRecentViewProps } from "@/library/LibraryRecentView.js";

function makeFolder(id: string, parentId: string, name: string): LibraryFolder {
  return { id, parentId, name, createdAt: 1, updatedAt: 1 };
}

function makeItem(
  id: string,
  parentId: string,
  name: string,
  ext: string,
  lastOpenedAt: number,
): LibraryItem {
  return {
    id,
    parentId,
    name,
    ext,
    originalPath: `/library/${id}.${ext}`,
    originalFileName: name,
    size: 10,
    createdAt: 1,
    updatedAt: 2,
    lastOpenedAt,
    favorite: false,
    textBytes: 10,
    textTruncated: false,
  };
}

const report = makeItem("itm_report", "fld_root", "报告.md", "md", 30);
const note = makeItem("itm_note", "fld_docs", "笔记.txt", "txt", 20);
const csv = makeItem("itm_csv", "fld_nested", "数据.csv", "csv", 10);

const tree: LibraryTree = {
  rootFolderId: "fld_root",
  folders: [
    makeFolder("fld_docs", "fld_root", "文档"),
    makeFolder("fld_nested", "fld_docs", "子目录"),
  ],
  items: [csv, note, report],
};

function renderRecent(overrides: Partial<LibraryRecentViewProps> = {}) {
  const props: LibraryRecentViewProps = {
    tree,
    items: [report, note, csv],
    filter: "all",
    onFilterChange: vi.fn(),
    onOpenItem: vi.fn(),
    ...overrides,
  };
  render(
    createElement(
      QuinIntlProvider,
      { initialLocale: "zh-CN" },
      createElement(LibraryRecentView, props),
    ),
  );
  return props;
}

function openFilterMenu(): void {
  fireEvent.pointerDown(screen.getByRole("button", { name: "全部类型" }), {
    button: 0,
    ctrlKey: false,
  });
}

afterEach(cleanup);

describe("LibraryRecentView", () => {
  it("renders the title, tabs, filter and four WorkBuddy columns", () => {
    renderRecent();
    const region = within(screen.getByRole("region", { name: "最近" }));

    expect(region.getByRole("tab", { name: "最近访问" }).getAttribute("aria-selected")).toBe(
      "true",
    );
    expect(region.getByRole("tab", { name: "我分享的" })).toBeTruthy();
    expect(region.getByRole("tab", { name: "与我共享" })).toBeTruthy();
    expect(region.getByRole("button", { name: "全部类型" })).toBeTruthy();

    for (const name of ["名称", "所有者", "位置", "最近访问"]) {
      expect(region.getByRole("columnheader", { name })).toBeTruthy();
    }
  });

  it("shows the cloud-sharing empty state on the shared tabs", () => {
    renderRecent();
    const region = within(screen.getByRole("region", { name: "最近" }));

    fireEvent.click(region.getByRole("tab", { name: "我分享的" }));
    expect(region.getByRole("tab", { name: "我分享的" }).getAttribute("aria-selected")).toBe(
      "true",
    );
    expect(region.getByText("暂不支持云端分享")).toBeTruthy();
    expect(region.queryByText("报告.md")).toBeNull();

    fireEvent.click(region.getByRole("tab", { name: "与我共享" }));
    expect(region.getByText("暂不支持云端分享")).toBeTruthy();

    fireEvent.click(region.getByRole("tab", { name: "最近访问" }));
    expect(region.getByText("报告.md")).toBeTruthy();
    expect(region.queryByText("暂不支持云端分享")).toBeNull();
  });

  it("opens the twelve-item type filter and forwards the selection", () => {
    const props = renderRecent();

    openFilterMenu();
    const items = screen.getAllByRole("menuitem");
    expect(items.map((item) => item.textContent)).toEqual([
      "全部类型",
      "文档",
      "表格",
      "演示文稿",
      "PDF",
      "图片",
      "视频",
      "音频",
      "网页",
      "Markdown",
      "代码",
      "其他",
    ]);

    fireEvent.click(screen.getByRole("menuitem", { name: "Markdown" }));
    expect(props.onFilterChange).toHaveBeenCalledWith("markdown");
  });

  it("shows owner, folder location and last-accessed time for each row", () => {
    renderRecent();
    const region = within(screen.getByRole("region", { name: "最近" }));

    expect(region.getByRole("button", { name: /报告\.md/u }).textContent).toContain("本机");
    expect(region.getByText("我的资料")).toBeTruthy();
    expect(region.getByText("我的资料 / 文档")).toBeTruthy();
    expect(region.getByText("我的资料 / 文档 / 子目录")).toBeTruthy();
    expect(region.getAllByText("本机")).toHaveLength(3);
  });

  it("opens a preview when a row is clicked", () => {
    const props = renderRecent();

    fireEvent.click(screen.getByText("笔记.txt"));
    expect(props.onOpenItem).toHaveBeenCalledWith(note);
  });

  it("shows the recent empty state when there is nothing to list", () => {
    renderRecent({ items: [] });
    expect(screen.getByText("最近使用的资料会显示在这里。")).toBeTruthy();
  });
});
