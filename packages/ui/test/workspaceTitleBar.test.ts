// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WorkspaceTitleBar } from "@/app-shell/WorkspaceTitleBar.js";

const { executeDesktopCommand, popupAppMenu, openUpdateStatusWindow } = vi.hoisted(() => ({
  executeDesktopCommand: vi.fn().mockResolvedValue(undefined),
  popupAppMenu: vi.fn().mockResolvedValue(undefined),
  openUpdateStatusWindow: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/hooks/usePlatform.js", () => ({
  usePlatform: () => ({ executeDesktopCommand, popupAppMenu, openUpdateStatusWindow }),
}));
vi.mock("@/ControlHintTooltip.js", () => ({
  ControlHintTooltip: ({ children }: { children: unknown }) => children,
}));
vi.mock("@/i18n/IntlProvider.js", () => ({
  useQuinIntl: () => ({
    intl: { formatMessage: ({ id }: { id: string }) => id },
  }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const baseProps = {
  isSidebarVisible: true,
  onToggleSidebar: vi.fn(),
  canGoBack: true,
  canGoForward: false,
  onGoBack: vi.fn(),
  onGoForward: vi.fn(),
};

describe("WorkspaceTitleBar", () => {
  it("macOS 不渲染菜单与自绘窗口按钮", () => {
    render(createElement(WorkspaceTitleBar, { ...baseProps, isMacDesktop: true }));
    expect(screen.queryByTestId("desktop-window-controls")).toBeNull();
    expect(document.querySelector("[data-title-bar-menu]")).toBeNull();
    expect(screen.getByTestId("title-bar-sidebar-toggle")).toBeTruthy();
  });

  it("Windows 渲染四项菜单与三个窗口按钮", () => {
    render(createElement(WorkspaceTitleBar, { ...baseProps, isWindowsDesktop: true }));
    const menuIds = Array.from(document.querySelectorAll("[data-title-bar-menu]")).map(
      (element) => element.getAttribute("data-title-bar-menu"),
    );
    expect(menuIds).toEqual(["file", "edit", "view", "help"]);
    expect(screen.getByTestId("desktop-window-controls")).toBeTruthy();
    expect(screen.getByTestId("window-control-minimize")).toBeTruthy();
    expect(screen.getByTestId("window-control-maximize")).toBeTruthy();
    expect(screen.getByTestId("window-control-close")).toBeTruthy();
  });

  it("Linux 与 Windows 同构", () => {
    render(createElement(WorkspaceTitleBar, { ...baseProps, isLinuxDesktop: true }));
    expect(screen.getByTestId("desktop-window-controls")).toBeTruthy();
    expect(document.querySelectorAll("[data-title-bar-menu]")).toHaveLength(4);
  });

  it("点击菜单触发原生菜单并传入触发元素坐标", () => {
    render(createElement(WorkspaceTitleBar, { ...baseProps, isWindowsDesktop: true }));
    fireEvent.click(document.querySelector('[data-title-bar-menu="file"]')!);
    expect(popupAppMenu).toHaveBeenCalledWith("file", {
      x: expect.any(Number),
      y: expect.any(Number),
    });
  });

  it("Windows 标题栏渲染更新入口，点击打开独立更新窗口", () => {
    render(
      createElement(WorkspaceTitleBar, {
        ...baseProps,
        isWindowsDesktop: true,
        updateState: {
          kind: "update-available",
          enabled: true,
          version: "2.2.3",
          channel: "stable",
        },
      }),
    );
    const entry = screen.getByTestId("desktop-update-entry");
    expect(entry.textContent).toContain("updateReady.shortTitle");
    fireEvent.click(entry);
    expect(openUpdateStatusWindow).toHaveBeenCalledTimes(1);
  });

  it("后退可用、前进禁用，并回传侧栏切换", () => {
    const onToggleSidebar = vi.fn();
    render(
      createElement(WorkspaceTitleBar, {
        ...baseProps,
        isMacDesktop: true,
        onToggleSidebar,
      }),
    );
    expect(
      (screen.getByTestId("title-bar-forward") as HTMLButtonElement).disabled,
    ).toBe(true);
    fireEvent.click(screen.getByTestId("title-bar-sidebar-toggle"));
    expect(onToggleSidebar).toHaveBeenCalledTimes(1);
  });
});
