import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

function readSource(path: string) {
  return readFileSync(resolve(process.cwd(), path), "utf8");
}

describe("settings help menu entry", () => {
  it("renders the shared workspace help menu on every platform", () => {
    const settingsPageSource = readSource("packages/ui/src/SettingsPage.tsx");

    expect(settingsPageSource).toContain("import { WorkspaceHelpMenuButton }");
    expect(settingsPageSource).not.toContain("usesCaptionHelpMenu");
    expect(settingsPageSource).toContain(
      "<WorkspaceHelpMenuButton isDesktop={Boolean(isDesktop)} />",
    );
    expect(settingsPageSource).toContain("relative flex flex-col");
    expect(settingsPageSource).toContain("absolute end-2.5 top-2.5");
    expect(settingsPageSource).toContain("在内容面板内定位");
    expect(settingsPageSource).not.toContain("mr-[165px]");
    expect(settingsPageSource).not.toContain('isWindowsDesktop && "h-12"');
  });

  it("uses the shared question-mark help entry before inline desktop controls", () => {
    const settingsPageSource = readSource("packages/ui/src/SettingsPage.tsx");

    expect(settingsPageSource).not.toContain("import { WindowsCaptionMenuButton }");
    expect(settingsPageSource).not.toContain("<WindowsCaptionMenuButton");
    const helpIndex = settingsPageSource.indexOf(
      "<WorkspaceHelpMenuButton isDesktop={Boolean(isDesktop)} />",
    );
    const controlsIndex = settingsPageSource.indexOf("<DesktopWindowControls />");
    expect(helpIndex).toBeGreaterThan(-1);
    expect(controlsIndex).toBeGreaterThan(helpIndex);
    expect(settingsPageSource).toContain("<DesktopWindowControls />");
    expect(settingsPageSource).toContain('usesInlineWindowControls ? "me-[134px]" : "me-12"');
  });

  it("keeps the settings sidebar free of the profile footer", () => {
    // 设置页左侧导航直接到底，不再复用工作区 footer（头像 / 登录 / 设置按钮）。
    const settingsPageSource = readSource("packages/ui/src/SettingsPage.tsx");

    expect(settingsPageSource).not.toContain("<WorkspaceSidebarFooter");
    expect(settingsPageSource).not.toContain("WorkspaceSidebarFooter.js");
  });
});
