import { describe, expect, it } from "vitest";
import {
  MAC_TRAFFIC_LIGHT_SAFE_INSET_PX,
  TITLE_BAR_HEIGHT_PX,
  TITLE_BAR_LEFT_PADDING_PX,
  WINDOW_CONTROLS_RIGHT_INSET_PX,
  WINDOW_CONTROLS_WIDTH_PX,
  resolveTitleBarLeftInsetPx,
  shouldCollapseTitleBarMenu,
  shouldRenderTitleBar,
  shouldRenderTitleBarMenu,
  shouldRenderWindowControls,
} from "@/app-shell/titleBarLayout.js";

describe("titleBarLayout", () => {
  it("标题栏固定 40px", () => {
    expect(TITLE_BAR_HEIGHT_PX).toBe(40);
  });

  it("macOS 让出 88px 交通灯安全区，其余平台从 16px 起排", () => {
    expect(resolveTitleBarLeftInsetPx({ isMacDesktop: true })).toBe(
      MAC_TRAFFIC_LIGHT_SAFE_INSET_PX,
    );
    expect(resolveTitleBarLeftInsetPx({ isWindowsDesktop: true })).toBe(
      TITLE_BAR_LEFT_PADDING_PX,
    );
    expect(resolveTitleBarLeftInsetPx({ isLinuxDesktop: true })).toBe(
      TITLE_BAR_LEFT_PADDING_PX,
    );
  });

  it("菜单只在 Windows / Linux 渲染", () => {
    expect(shouldRenderTitleBarMenu({ isMacDesktop: true })).toBe(false);
    expect(shouldRenderTitleBarMenu({ isWindowsDesktop: true })).toBe(true);
    expect(shouldRenderTitleBarMenu({ isLinuxDesktop: true })).toBe(true);
    expect(shouldRenderTitleBarMenu({})).toBe(false);
  });

  it("自绘窗口按钮只在 Windows / Linux 渲染", () => {
    expect(shouldRenderWindowControls({ isMacDesktop: true })).toBe(false);
    expect(shouldRenderWindowControls({ isWindowsDesktop: true })).toBe(true);
    expect(shouldRenderWindowControls({ isLinuxDesktop: true })).toBe(true);
  });

  it("窗口按钮块固定 112px，右内边距 14px", () => {
    expect(WINDOW_CONTROLS_WIDTH_PX).toBe(112);
    expect(WINDOW_CONTROLS_RIGHT_INSET_PX).toBe(14);
  });

  it("窄窗口把菜单收成 ☰，macOS 不受影响", () => {
    expect(
      shouldCollapseTitleBarMenu({ isWindowsDesktop: true, contentWidthPx: 800 }),
    ).toBe(true);
    expect(
      shouldCollapseTitleBarMenu({ isWindowsDesktop: true, contentWidthPx: 1200 }),
    ).toBe(false);
    expect(
      shouldCollapseTitleBarMenu({ isMacDesktop: true, contentWidthPx: 400 }),
    ).toBe(false);
  });

  it("非桌面壳（Web / 远控）不渲染标题栏", () => {
    expect(shouldRenderTitleBar({})).toBe(false);
    expect(shouldRenderTitleBar({ isWindowsDesktop: true })).toBe(true);
  });
});
