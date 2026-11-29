// @vitest-environment jsdom

// 受管 worktree 的 renderer 接线（docs/git/worktree.md §3.1、§3.6）：
// 没有 Host 服务时入口必须静默隐藏；有 fork 目的地时按钮升级成两项菜单。
import { fireEvent, render } from "@testing-library/react";
import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { TID_V4_FORK_TO_WORKTREE } from "@quin/shared/test-ids";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { ForkDestinationMenu, resolveTaskWorktreeReadOnly, useWorktreeSupport } from "@/managed-worktrees/index.js";

vi.mock("@/hooks/useServices.js", () => ({
  // 没有 ServiceProvider 的壳：worktree 入口应不可见，而不是抛错。
  useOptionalServices: () => null,
  useServices: () => {
    throw new Error("useServices 必须在 ServiceProvider 内使用");
  },
}));

function SupportProbe({ out }: { out: { current: unknown } }) {
  out.current = useWorktreeSupport("/work/project", undefined, true);
  return null;
}

describe("managed worktree UI 接线", () => {
  it("没有 Host 服务时 worktree 入口静默隐藏", () => {
    const out = { current: null as unknown };
    render(createElement(SupportProbe, { out }));
    expect(out.current).toEqual({ visible: false, available: false });
  });

  it("fork 目的地菜单在 Agent 不支持 worktree 时禁用第二项并给出原因", () => {
    const view = render(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(ForkDestinationMenu, {
          rowId: 7,
          label: "分叉",
          worktreeAvailable: false,
          inWorktree: false,
          onForkHere: vi.fn(),
          onForkToWorktree: vi.fn(),
        }),
      ),
    );
    // 菜单内容按需挂载：Radix 的触发器监听 pointerdown，click 单独不会展开。
    const trigger = view.container.querySelector('[data-testid="v4-fork-7"]');
    expect(trigger).not.toBeNull();
    fireEvent.pointerDown(trigger as HTMLElement, { button: 0, ctrlKey: false });
    // Radix 的菜单内容走 portal，挂在 document.body 下，不在 container 里。
    const item = document.querySelector(`[data-testid="${TID_V4_FORK_TO_WORKTREE}-7"]`);
    expect(item).not.toBeNull();
    expect(item?.getAttribute("aria-disabled")).toBe("true");
    expect(item?.textContent).toContain("当前 Agent 版本不支持");
  });

  it("只有确实属于 worktree 且判定为不可用时才转只读", () => {
    // 普通任务：没有 worktree 根，永远不因 worktree 规则只读。
    expect(
      resolveTaskWorktreeReadOnly({ worktreeRoot: undefined, worktreeAvailable: true }),
    ).toBe(false);
    expect(
      resolveTaskWorktreeReadOnly({ worktreeRoot: undefined, worktreeAvailable: false }),
    ).toBe(false);
    // worktree 任务：目录仍在 → 可写；已被删 → 只读。
    expect(resolveTaskWorktreeReadOnly({ worktreeRoot: "/wt/a", worktreeAvailable: true })).toBe(
      false,
    );
    expect(resolveTaskWorktreeReadOnly({ worktreeRoot: "/wt/a", worktreeAvailable: false })).toBe(
      true,
    );
  });
});
