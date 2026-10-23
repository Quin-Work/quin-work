import { beforeEach, describe, expect, it, vi } from "vitest";

const menuMocks = vi.hoisted(() => ({
  buildFromTemplate: vi.fn((template: unknown) => ({ template, popup: vi.fn() })),
}));
const buildFromTemplateMock = menuMocks.buildFromTemplate;

vi.mock("electron", () => ({
  app: {
    getLocale: vi.fn(() => "zh-CN"),
    getPreferredSystemLanguages: vi.fn(() => ["zh-CN"]),
    name: "Quin Work",
    isPackaged: false,
  },
  BrowserWindow: vi.fn(),
  Menu: {
    buildFromTemplate: menuMocks.buildFromTemplate,
    getApplicationMenu: vi.fn(() => undefined),
    setApplicationMenu: vi.fn(),
  },
}));

// 菜单标签只需要可辨认，避免把 i18n 表打进用例。
vi.mock("@quin/shared", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@quin/shared")>();
  return {
    ...actual,
    getDesktopMenuMessage: (_locale: string, messageId: string) => messageId,
  };
});

// desktopAppMenu 复用 desktopApplicationMenu 的 accelerator 解析；
// 后者会带起 autoUpdater / 命令处理器等主进程依赖，这里按需剪掉。
vi.mock("../src/main/autoUpdater.js", () => ({
  setAutoUpdaterMenuLocale: vi.fn(),
  rebuildApplicationMenu: vi.fn(),
}));

import { popupDesktopAppMenu } from "../src/main/desktopAppMenu.js";

function popup(menuId: "view" | "help", shortcutBindings?: Record<string, string[]>) {
  const send = vi.fn();
  popupDesktopAppMenu({
    window: {
      isDestroyed: () => false,
      webContents: { send },
    } as never,
    menuId,
    position: { x: 0, y: 0 },
    locale: "zh-CN",
    executeDesktopCommand: async () => undefined,
    ...(shortcutBindings === undefined ? {} : { shortcutBindings }),
  });
  return { template: buildFromTemplateMock.mock.calls.at(-1)?.[0] as Array<
    Record<string, unknown>
  >, send };
}

describe("title bar app menu", () => {
  beforeEach(() => {
    buildFromTemplateMock.mockClear();
  });

  it("shows the effective shortcut on every view item", () => {
    const { template } = popup("view");
    const accelerators = Object.fromEntries(
      template
        .filter((item) => typeof item.label === "string")
        .map((item) => [item.label, item.accelerator]),
    );

    expect(accelerators).toMatchObject({
      "titleBar.menu.view.toggleSidebar": "CmdOrCtrl+B",
      "titleBar.menu.view.toggleTerminal": "CmdOrCtrl+J",
      "titleBar.menu.view.toggleSidePane": "CmdOrCtrl+Alt+B",
      "titleBar.menu.view.actualSize": "CmdOrCtrl+0",
      "titleBar.menu.view.zoomIn": "CmdOrCtrl+=",
      "titleBar.menu.view.zoomOut": "CmdOrCtrl+-",
      "titleBar.menu.view.toggleFullScreen": "F11",
    });
  });

  it("follows user overrides and clears the accelerator for an unset binding", () => {
    const { template } = popup("view", {
      toggleSidebar: ["Ctrl+Shift+1"],
      toggleFullScreen: [],
    });
    const byLabel = new Map(template.map((item) => [item.label, item.accelerator]));

    expect(byLabel.get("titleBar.menu.view.toggleSidebar")).toBe("Ctrl+Shift+1");
    expect(byLabel.get("titleBar.menu.view.toggleFullScreen")).toBeUndefined();
  });

  it("shows shortcuts on the file menu items", () => {
    const { template } = popup("file");
    const accelerators = Object.fromEntries(
      template
        .filter((item) => typeof item.label === "string")
        .map((item) => [item.label, item.accelerator]),
    );

    expect(accelerators).toMatchObject({
      "titleBar.menu.file.newTask": "CmdOrCtrl+N",
      "titleBar.menu.file.openWorkspace": "CmdOrCtrl+O",
      "titleBar.menu.file.closeWindow": "CmdOrCtrl+W",
    });
  });

  it("puts About last and separates it from the resource manager", () => {
    const { template } = popup("help");
    const labels = template
      .filter((item) => typeof item.label === "string")
      .map((item) => item.label);

    expect(labels.at(-1)).toBe("titleBar.menu.help.about");
    const resourceManagerIndex = template.findIndex(
      (item) => item.label === "titleBar.menu.help.resourceManager",
    );
    expect(resourceManagerIndex).toBeGreaterThan(-1);
    expect(template[resourceManagerIndex + 1]).toMatchObject({ type: "separator" });
    expect(template.at(-1)).toMatchObject({ label: "titleBar.menu.help.about" });
  });
});
