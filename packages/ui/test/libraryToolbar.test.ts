// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { LibraryToolbar } from "@/library/LibraryToolbar.js";

afterEach(cleanup);

function renderToolbar(overrides: Partial<Parameters<typeof LibraryToolbar>[0]> = {}) {
  const props = {
    filter: "all" as const,
    onFilterChange: vi.fn(),
    favoritesOnly: false,
    onFavoritesOnlyChange: vi.fn(),
    ...overrides,
  };
  render(createElement(QuinIntlProvider, { initialLocale: "zh-CN" }, createElement(LibraryToolbar, props)));
  return props;
}

/** 用真实 pointerdown 打开 Radix 下拉（与仓库既有 settingsResourceHeaderActions 测试一致）。 */
function openMenu(name: string): void {
  const trigger = screen.getByRole("button", { name });
  fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false });
}

describe("LibraryToolbar", () => {
  it("forwards the favorites toggle", () => {
    const props = renderToolbar();

    fireEvent.click(screen.getByLabelText("我的收藏"));
    expect(props.onFavoritesOnlyChange).toHaveBeenCalledWith(true);
  });

  it("opens the filter menu with 12 ordered types and forwards selection", () => {
    const props = renderToolbar();

    openMenu("全部类型");
    const menuItems = screen.getAllByRole("menuitem");
    expect(menuItems.map((item) => item.textContent)).toEqual([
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

    fireEvent.click(menuItems[1]!);
    expect(props.onFilterChange).toHaveBeenCalledWith("document");
  });

  it("does not render inline search or create/upload buttons in the list header", () => {
    renderToolbar();

    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("button", { name: "新建" })).toBeNull();
    expect(screen.queryByRole("button", { name: "上传和导入" })).toBeNull();
  });
});
