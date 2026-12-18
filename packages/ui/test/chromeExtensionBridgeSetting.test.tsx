// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ChromeExtensionBridgeStatus } from "@quin/shared";
import {
  TID_SETTINGS_BROWSER_EXTENSION_ROW,
  TID_SETTINGS_BROWSER_EXTENSION_STATUS,
} from "@quin/shared/test-ids";

const h = vi.hoisted(() => ({
  settings: { browserUseDefaultBrowser: "iab" } as Record<string, unknown>,
  update: vi.fn(async () => undefined),
  status: null as ChromeExtensionBridgeStatus | null,
  getStatus: vi.fn(async () => h.status),
  openDirectory: vi.fn(async () => ({ success: true, directory: "/tmp/ext" })),
}));

vi.mock("@/hooks/usePlatform.js", () => ({
  usePlatform: () => ({
    getChromeExtensionBridgeStatus: h.getStatus,
    onChromeExtensionBridgeStatusChanged: () => () => undefined,
    openChromeExtensionDirectory: h.openDirectory,
    openBrowserExtensionsPage: vi.fn(),
  }),
}));
vi.mock("@/hooks/useSettingService.js", () => ({
  useSettings: () => ({ settings: h.settings, update: h.update }),
}));
vi.mock("@/i18n/IntlProvider.js", () => ({
  useQuinIntl: () => ({
    intl: {
      formatMessage: ({ id }: { id: string }, values?: Record<string, unknown>) =>
        values ? `${id}:${Object.values(values).join(",")}` : id,
    },
  }),
}));
vi.mock("@/logger.js", () => ({ logger: { warn: vi.fn() } }));

import { DefaultBrowserSettings } from "@/settings/ChromeExtensionBridgeSetting.js";

const notConnectedStatus: ChromeExtensionBridgeStatus = {
  listening: true,
  extensionDirectory: "/home/user/.quin/browser-extension",
  browsers: [],
};

describe("DefaultBrowserSettings", () => {
  beforeEach(() => {
    h.settings = { browserUseDefaultBrowser: "iab" };
    h.status = notConnectedStatus;
  });
  afterEach(cleanup);

  it("默认使用内置浏览器时不渲染扩展连接行", async () => {
    render(createElement(DefaultBrowserSettings));
    // 内置浏览器不走扩展桥：不订阅连接状态，也不发起 IPC。
    expect(h.getStatus).not.toHaveBeenCalled();
    expect(screen.queryByTestId(`${TID_SETTINGS_BROWSER_EXTENSION_ROW}-chrome`)).toBeNull();
  });

  it("选择 Chrome 且扩展未连接时给出安装步骤与扩展目录", async () => {
    h.settings = { browserUseDefaultBrowser: "chrome" };
    render(createElement(DefaultBrowserSettings));
    const status = await screen.findByTestId(TID_SETTINGS_BROWSER_EXTENSION_STATUS);
    expect(status.dataset.state).toBe("notInstalled");
    expect(screen.getByTestId(`${TID_SETTINGS_BROWSER_EXTENSION_ROW}-chrome`)).toBeTruthy();
    expect(screen.getByText(notConnectedStatus.extensionDirectory)).toBeTruthy();
  });

  it("扩展已完成握手时只显示已连接状态", async () => {
    h.settings = { browserUseDefaultBrowser: "chrome" };
    h.status = {
      ...notConnectedStatus,
      browsers: [{ name: "Google Chrome", extensionVersion: "0.1.3" }],
    };
    render(createElement(DefaultBrowserSettings));
    const status = await screen.findByTestId(TID_SETTINGS_BROWSER_EXTENSION_STATUS);
    expect(status.dataset.state).toBe("connected");
    expect(screen.getByText("settings.browser.otherBrowser.connected")).toBeTruthy();
  });

  it("桥接端口全部被占用时提示不可用且不提供扩展目录", async () => {
    h.settings = { browserUseDefaultBrowser: "edge" };
    h.status = { ...notConnectedStatus, listening: false };
    render(createElement(DefaultBrowserSettings));
    const status = await screen.findByTestId(TID_SETTINGS_BROWSER_EXTENSION_STATUS);
    expect(status.dataset.state).toBe("unavailable");
    expect(screen.queryByText(notConnectedStatus.extensionDirectory)).toBeNull();
  });
});
