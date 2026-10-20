// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { LibrarySelectionBar } from "@/library/LibrarySelectionBar.js";
import type { LibraryFolderOption } from "@/library/LibraryEntryContextMenu.js";

const folderOptions: LibraryFolderOption[] = [
  { id: "fld_root", label: "我的资料", depth: 0 },
  { id: "fld_docs", label: "文档", depth: 1 },
];

function renderBar(
  count: number,
  overrides: {
    folderOptions?: readonly LibraryFolderOption[];
    onMove?: (targetFolderId: string) => void;
    onDelete?: () => void;
    onAddToTask?: () => void;
    onClear?: () => void;
  } = {},
) {
  const handlers = {
    onMove: overrides.onMove ?? vi.fn(),
    onDelete: overrides.onDelete ?? vi.fn(),
    onAddToTask: overrides.onAddToTask ?? vi.fn(),
    onClear: overrides.onClear ?? vi.fn(),
  };
  const result = render(
    createElement(
      QuinIntlProvider,
      { initialLocale: "zh-CN" },
      createElement(LibrarySelectionBar, {
        count,
        folderOptions: overrides.folderOptions ?? folderOptions,
        ...handlers,
      }),
    ),
  );
  return { ...result, handlers };
}

afterEach(cleanup);

describe("LibrarySelectionBar", () => {
  it("renders nothing when the selection is empty", () => {
    renderBar(0);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("moves the selection only after a target folder is chosen", async () => {
    const { handlers } = renderBar(3);

    const trigger = screen.getByRole("button", { name: "移动到…" });
    fireEvent.keyDown(trigger, { key: "ArrowDown" });

    const target = await screen.findByRole("menuitem", { name: "文档" });
    expect(handlers.onMove).not.toHaveBeenCalled();

    fireEvent.click(target);
    expect(handlers.onMove).toHaveBeenCalledWith("fld_docs");
  });

  it("forwards add-to-task, delete and clear actions", () => {
    const { handlers } = renderBar(3);

    fireEvent.click(screen.getByRole("button", { name: "添加到任务" }));
    expect(handlers.onAddToTask).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: "删除" }));
    expect(handlers.onDelete).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: "取消选择" }));
    expect(handlers.onClear).toHaveBeenCalledOnce();
  });
});
