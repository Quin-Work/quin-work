// 三态按钮测试：mock hook 与 tooltip 原语，聚焦渲染层（图标切换/tooltip/浮层取消）。
// 注意：本文件后缀为 .ts（不支持 JSX 语法），统一用 createElement 书写，
// 与同目录 automationScheduleBadge.test.ts 的既有惯例一致。
// @vitest-environment jsdom
import { Fragment, createElement, type ReactNode } from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const hookMock = vi.hoisted(() => ({
  usePromptPolish: vi.fn(),
}));
vi.mock("@/v4/composer/usePromptPolish.js", () => hookMock);

// tooltip 原语 mock：绕开 Radix 在 jsdom 下的指针时序，同时让受控 open 驱动 content
// 条件渲染——forceShow（hover 强制打开）与 loading 常开两条链路都能被真实断言。
const tooltipState = vi.hoisted(() => ({ open: false }));
vi.mock("@/components/ui/tooltip.js", () => ({
  TooltipProvider: ({ children }: { children: ReactNode }) =>
    createElement(Fragment, null, children),
  Tooltip: ({ open, children }: { open?: boolean; children: ReactNode }) => {
    tooltipState.open = open === true;
    return createElement(Fragment, null, children);
  },
  TooltipTrigger: ({ children }: { children: ReactNode }) =>
    createElement(Fragment, null, children),
  TooltipContent: ({ children }: { children: ReactNode }) =>
    tooltipState.open
      ? createElement(
          "div",
          { "data-testid": "v4-prompt-polish-tooltip-content" },
          children,
        )
      : null,
}));

vi.mock("@/i18n/IntlProvider.js", () => ({
  useQuinIntl: () => ({
    intl: { formatMessage: ({ id }: { id: string }) => `【${id}】` },
  }),
}));

import { PromptPolishControl } from "../src/v4/composer/PromptPolishControl.js";

function baseProps() {
  return {
    getText: () => "草稿",
    roleId: "general" as const,
    applyInput: vi.fn(),
    resetKey: "t1",
  };
}

/** React 的 onMouseEnter 由原生 mouseover/mouseout 委托合成，双派发保证两种路径都命中。 */
function hover(element: Element) {
  fireEvent.mouseEnter(element);
  fireEvent.mouseOver(element);
}

function mockHook(input: {
  status: "idle" | "loading" | "success";
  disabledReason: string | null;
  polish: () => void;
  cancel: () => void;
  undo: () => void;
}) {
  hookMock.usePromptPolish.mockReturnValue({
    ...input,
    reset: vi.fn(),
    notifyDraftEdited: vi.fn(),
  });
}

afterEach(() => {
  cleanup();
  tooltipState.open = false;
  hookMock.usePromptPolish.mockReset();
});

describe("PromptPolishControl", () => {
  it("idle + 可优化：显示 sparkle 图标与标题 tooltip，点击调 polish", () => {
    const polish = vi.fn();
    mockHook({
      status: "idle",
      disabledReason: null,
      polish,
      cancel: vi.fn(),
      undo: vi.fn(),
    });
    render(createElement(PromptPolishControl, baseProps()));
    expect(screen.getByTestId("v4-prompt-polish-button")).toBeTruthy();
    expect(screen.getByTestId("v4-prompt-polish-icon")).toBeTruthy();
    // 未 hover 时浮层不渲染（受控 open=false）。
    expect(screen.queryByTestId("v4-prompt-polish-tooltip-content")).toBeNull();
    fireEvent.click(screen.getByTestId("v4-prompt-polish-button"));
    // 真实断言：onClick 绑定 polish（经捕获的 mock 函数实例断言）。
    expect(polish).toHaveBeenCalledTimes(1);
  });

  it("idle + 禁用原因：按钮 disabled 但 hover 强制显示原因（forceShow）", async () => {
    const polish = vi.fn();
    mockHook({
      status: "idle",
      disabledReason: "empty",
      polish,
      cancel: vi.fn(),
      undo: vi.fn(),
    });
    render(createElement(PromptPolishControl, baseProps()));
    const button = screen.getByTestId("v4-prompt-polish-button");
    expect((button as HTMLButtonElement).disabled).toBe(true);
    // 未 hover：禁用原因不可见；hover 后 forceShow 强制打开浮层展示原因。
    expect(screen.queryByTestId("v4-prompt-polish-tooltip-content")).toBeNull();
    hover(button);
    await waitFor(() => {
      expect(
        screen.getByTestId("v4-prompt-polish-tooltip-content").textContent,
      ).toContain("【chat.promptPolish.disabled.empty】");
    });
    // disabled 状态下点击不触发 polish。
    fireEvent.click(button);
    expect(polish).not.toHaveBeenCalled();
  });

  it("loading：Spinner + 浮层（文案 + 取消按钮），浮层取消与按钮本体都触发 cancel", () => {
    const cancel = vi.fn();
    mockHook({
      status: "loading",
      disabledReason: null,
      polish: vi.fn(),
      cancel,
      undo: vi.fn(),
    });
    render(createElement(PromptPolishControl, baseProps()));
    // loading 态不再显示 sparkle 图标。
    expect(screen.queryByTestId("v4-prompt-polish-icon")).toBeNull();
    // 浮层受控常开：文案 + 取消文字按钮；取消用 onPointerDown 触发（绕开 Radix 点击时序）。
    expect(
      screen.getByTestId("v4-prompt-polish-tooltip-content").textContent,
    ).toContain("【chat.promptPolish.loading】");
    fireEvent.pointerDown(screen.getByTestId("v4-prompt-polish-cancel-button"));
    expect(cancel).toHaveBeenCalledTimes(1);
    // 等价降级路径：loading 态点击按钮本体同样触发 cancel。
    fireEvent.click(screen.getByTestId("v4-prompt-polish-button"));
    expect(cancel).toHaveBeenCalledTimes(2);
  });

  it("success：reset 图标 + 撤销 tooltip，点击触发 undo", () => {
    const undo = vi.fn();
    mockHook({
      status: "success",
      disabledReason: null,
      polish: vi.fn(),
      cancel: vi.fn(),
      undo,
    });
    render(createElement(PromptPolishControl, baseProps()));
    expect(screen.getByTestId("v4-prompt-polish-reset-icon")).toBeTruthy();
    fireEvent.click(screen.getByTestId("v4-prompt-polish-button"));
    expect(undo).toHaveBeenCalledTimes(1);
  });
});
