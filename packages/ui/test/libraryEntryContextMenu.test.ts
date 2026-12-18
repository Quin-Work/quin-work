// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { LibraryEntryContextMenu } from "@/library/LibraryEntryContextMenu.js";

afterEach(cleanup);

const folderOptions = [
  { id: "fld_root", label: "我的资料", depth: 0 },
  { id: "fld_docs", label: "文档", depth: 1 },
  { id: "fld_nested", label: "子目录", depth: 2 },
];

function renderMenu(entryKind: "item" | "folder" = "item") {
  const onAction = vi.fn();
  render(
    createElement(
      QuinIntlProvider,
      { initialLocale: "zh-CN" },
      createElement(
        LibraryEntryContextMenu,
        {
          folderOptions,
          entryKind,
          onAction,
        },
        createElement("button", { type: "button" }, "报告.md"),
      ),
    ),
  );
  fireEvent.contextMenu(screen.getByText("报告.md"));
  return { onAction };
}

/** 每次动作前重新打开右键菜单（Radix 选中后会自动关闭）。 */
function reopenMenu(): void {
  fireEvent.contextMenu(screen.getByText("报告.md"));
}

describe("LibraryEntryContextMenu", () => {
  it("shows WorkBuddy file actions", () => {
    renderMenu();
    for (const label of ["添加到任务", "重命名", "分享", "复制链接", "移动到…", "删除"]) {
      expect(screen.getByText(label)).toBeTruthy();
    }
  });

  it("forwards addToTask, rename, share, copyLink and delete", async () => {
    const { onAction } = renderMenu();

    fireEvent.click(screen.getByText("添加到任务"));
    expect(onAction).toHaveBeenCalledWith("addToTask");

    reopenMenu();
    fireEvent.click(screen.getByText("重命名"));
    // 重命名等菜单卸载后的焦点回调再转发：避免内联输入框被菜单焦点归还冲掉。
    await waitFor(() => expect(onAction).toHaveBeenCalledWith("rename"));

    reopenMenu();
    fireEvent.click(screen.getByText("分享"));
    expect(onAction).toHaveBeenCalledWith("share");

    reopenMenu();
    fireEvent.click(screen.getByText("复制链接"));
    expect(onAction).toHaveBeenCalledWith("copyLink");

    reopenMenu();
    fireEvent.click(screen.getByText("删除"));
    expect(onAction).toHaveBeenCalledWith("delete");
  });

  it("adds «new subfolder» for folder entries and forwards it", () => {
    const { onAction } = renderMenu("folder");

    expect(screen.getByText("新建子文件夹")).toBeTruthy();
    fireEvent.click(screen.getByText("新建子文件夹"));
    expect(onAction).toHaveBeenCalledWith("newSubfolder");
  });

  it("does not show «new subfolder» for file entries", () => {
    renderMenu("item");
    expect(screen.queryByText("新建子文件夹")).toBeNull();
  });

  it("opens the move submenu, indents folders by depth and forwards the target", async () => {
    const { onAction } = renderMenu();

    const subTrigger = screen.getByRole("menuitem", { name: "移动到…" });
    subTrigger.focus();
    fireEvent.keyDown(subTrigger, { key: "ArrowRight" });

    const target = await screen.findByRole("menuitem", { name: "子目录" });
    expect(target.style.paddingInlineStart).toBe("32px");
    fireEvent.click(target);

    expect(onAction).toHaveBeenCalledWith("move", "fld_nested");
  });
});
