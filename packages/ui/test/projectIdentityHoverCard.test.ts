// @vitest-environment jsdom
import { createElement } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProjectIdentityHoverCard } from "@/project-sidebar/ProjectIdentityHoverCard.js";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

/**
 * 回归：ProjectIdentityHoverCard 曾带自定义 HoverCard scope（Radix Portal 拿不到而抛
 * `HoverCardPortal must be used within HoverCard`），又用独立 Popper scope 挂虚拟 Anchor
 * （在 HoverCard 内部 Popper 之外抛 `PopperAnchor must be used within Popper`）。
 * 两处都会在项目侧栏或“选择项目”菜单渲染/打开详情时炸掉整个子树。
 */
describe("ProjectIdentityHoverCard", () => {
  const mount = (anchorToMenu: boolean) =>
    render(
      createElement(QuinIntlProvider, {
        initialLocale: "zh-CN",
        children: createElement(
          "div",
          { role: "menu" },
          createElement(
            ProjectIdentityHoverCard,
            {
              anchorToMenu,
              title: "演示项目",
              paths: ["D:/projects/demo"],
            },
            createElement("button", { type: "button" }, "触发"),
          ),
        ),
      }),
    );

  it("侧栏项目行打开详情不抛错", () => {
    vi.useFakeTimers();
    mount(false);
    fireEvent.pointerEnter(screen.getByText("触发"), { pointerType: "mouse" });
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(screen.getByTestId("project-identity-details")).toBeTruthy();
  });

  it("菜单内项目行打开详情不抛错", () => {
    vi.useFakeTimers();
    mount(true);
    fireEvent.pointerEnter(screen.getByText("触发"), { pointerType: "mouse" });
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(screen.getByTestId("project-identity-details")).toBeTruthy();
  });
});
