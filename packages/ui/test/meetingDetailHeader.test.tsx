// @vitest-environment jsdom
// 会议详情顶栏：标题点击进入编辑、回车/失焦保存、Esc 取消（Task 14）。
import { createElement } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { MeetingRecord } from "@quin/shared";

import { MeetingDetailHeader } from "@/v4/meeting/MeetingDetailHeader.js";

const baseMeeting: MeetingRecord = {
  id: "m1",
  title: "项目周会",
  status: "ended",
  startedAtMs: 1_700_000_000_000,
  endedAtMs: 1_700_000_600_000,
  durationMs: 600_000,
  createdAtMs: 1_700_000_000_000,
  updatedAtMs: 1_700_000_600_000,
};

function label(id: string): string {
  return id;
}

/** 顶栏 props（默认关闭导出菜单，避免引入 Radix 浮层交互）；onRenameTitle 为 null 时不提供。 */
function headerProps(
  meeting: MeetingRecord = baseMeeting,
  onRenameTitle: ((title: string) => void) | null = vi.fn(),
) {
  return {
    meeting,
    displayDurationMs: meeting.durationMs,
    isLive: false,
    panelTab: null,
    onPanelTabChange: vi.fn(),
    onPause: vi.fn(),
    onResume: vi.fn(),
    onEnd: vi.fn(),
    onExport: vi.fn(),
    exportAvailable: false,
    label,
    ...(onRenameTitle ? { onRenameTitle } : {}),
  };
}

/** 渲染顶栏（默认关闭导出菜单，避免引入 Radix 浮层交互）；传 null 表示不提供 onRenameTitle。 */
function renderHeader(onRenameTitle: ((title: string) => void) | null = vi.fn()) {
  render(createElement(MeetingDetailHeader, headerProps(baseMeeting, onRenameTitle)));
  return onRenameTitle ?? vi.fn();
}

/** 点击标题进入编辑并返回输入框。 */
function openTitleEditor() {
  fireEvent.click(screen.getByText("项目周会"));
  return screen.getByRole("textbox", { name: "meeting.action.rename" });
}

beforeAll(() => {
  // Radix 浮层在 jsdom 下依赖这些浏览器 API（与 meetingSubtitles.test.tsx 同）。
  vi.stubGlobal("PointerEvent", MouseEvent);
  vi.stubGlobal(
    "ResizeObserver",
    class ResizeObserverMock {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  Object.defineProperties(HTMLElement.prototype, {
    hasPointerCapture: { configurable: true, value: () => false },
    releasePointerCapture: { configurable: true, value: () => {} },
    scrollIntoView: { configurable: true, value: () => {} },
    setPointerCapture: { configurable: true, value: () => {} },
  });
});

afterAll(() => {
  vi.unstubAllGlobals();
  // beforeAll 直接定义在 HTMLElement.prototype 上的属性，vi.unstubAllGlobals 还原不了，手动删除。
  Reflect.deleteProperty(HTMLElement.prototype, "hasPointerCapture");
  Reflect.deleteProperty(HTMLElement.prototype, "releasePointerCapture");
  Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
  Reflect.deleteProperty(HTMLElement.prototype, "setPointerCapture");
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("会议详情顶栏标题编辑", () => {
  it("点击标题进入编辑，回车提交 trim 后的新标题", () => {
    const onRenameTitle = renderHeader();
    const input = openTitleEditor();

    fireEvent.change(input, { target: { value: "  新标题  " } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(onRenameTitle).toHaveBeenCalledTimes(1);
    expect(onRenameTitle).toHaveBeenCalledWith("新标题");
    // 提交后退出编辑态，恢复为标题文本。
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("失焦提交新标题", () => {
    const onRenameTitle = renderHeader();
    const input = openTitleEditor();

    fireEvent.change(input, { target: { value: "失焦标题" } });
    fireEvent.blur(input);

    expect(onRenameTitle).toHaveBeenCalledTimes(1);
    expect(onRenameTitle).toHaveBeenCalledWith("失焦标题");
  });

  it("空白标题回车不保存并恢复原标题", () => {
    const onRenameTitle = renderHeader();
    const input = openTitleEditor();

    fireEvent.change(input, { target: { value: "   " } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(onRenameTitle).not.toHaveBeenCalled();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByText("项目周会")).toBeTruthy();
  });

  it("Esc 取消编辑不提交并恢复原标题", () => {
    const onRenameTitle = renderHeader();
    const input = openTitleEditor();

    fireEvent.change(input, { target: { value: "不要保存" } });
    fireEvent.keyDown(input, { key: "Escape" });

    expect(onRenameTitle).not.toHaveBeenCalled();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByText("项目周会")).toBeTruthy();
  });

  it("IME 组合态下按 Enter 不提交", () => {
    const onRenameTitle = renderHeader();
    const input = openTitleEditor();

    fireEvent.change(input, { target: { value: "输入中" } });
    fireEvent.keyDown(input, { key: "Enter", isComposing: true });

    expect(onRenameTitle).not.toHaveBeenCalled();
    expect(screen.getByRole("textbox", { name: "meeting.action.rename" })).toBeTruthy();
  });

  it("未传 onRenameTitle 时标题不可编辑", () => {
    renderHeader(null);

    fireEvent.click(screen.getByText("项目周会"));

    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("标题 trim 后与原标题相同不回调", () => {
    const onRenameTitle = renderHeader();
    const input = openTitleEditor();

    fireEvent.change(input, { target: { value: "  项目周会  " } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(onRenameTitle).not.toHaveBeenCalled();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("Enter 提交后紧接失焦不重复回调", () => {
    const onRenameTitle = renderHeader();
    const input = openTitleEditor();

    fireEvent.change(input, { target: { value: "新标题" } });
    fireEvent.keyDown(input, { key: "Enter" });
    fireEvent.blur(input);

    expect(onRenameTitle).toHaveBeenCalledTimes(1);
    expect(onRenameTitle).toHaveBeenCalledWith("新标题");
  });

  it("切换会议 id 时退出编辑态并丢弃旧草稿", () => {
    const onRenameTitle = vi.fn();
    const { rerender } = render(
      createElement(MeetingDetailHeader, headerProps(baseMeeting, onRenameTitle)),
    );
    const input = openTitleEditor();
    fireEvent.change(input, { target: { value: "旧草稿" } });

    const otherMeeting: MeetingRecord = { ...baseMeeting, id: "m2", title: "另一场会议" };
    rerender(createElement(MeetingDetailHeader, headerProps(otherMeeting, onRenameTitle)));

    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByText("另一场会议")).toBeTruthy();
    expect(onRenameTitle).not.toHaveBeenCalled();
  });
});
