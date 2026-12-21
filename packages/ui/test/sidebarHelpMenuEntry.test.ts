import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

function readSource(path: string) {
  return readFileSync(resolve(process.cwd(), path), "utf8");
}

describe("sidebar footer help menu entry", () => {
  it("renders the desktop help submenu below usage stats with the same entries as the help menu", () => {
    const source = readSource("packages/ui/src/WorkspaceSidebarFooter.tsx");

    // 顺序约束：位置必须在「使用统计」之后、登录项之前（macOS 没有可见的系统帮助菜单）。
    const usageIndex = source.indexOf("<WorkspaceSidebarFooterUsageSummaryContent");
    const helpIndex = source.indexOf('data-testid="sidebar-help-menu-trigger"');
    expect(usageIndex).toBeGreaterThan(-1);
    expect(helpIndex).toBeGreaterThan(usageIndex);

    // 功能与原生「帮助」菜单一致：检查更新 / 导出日志 / 资源管理器 / 关于；
    // 「问题上报」入口暂时隐藏，不再出现在帮助子菜单里。
    expect(source).toContain("updateMenu.checkForUpdates");
    expect(source).toContain("helpMenuActions.exportLogs");
    expect(source).toContain("DesktopCommandIds.OpenResourceManager");
    expect(source).toContain("DesktopCommandIds.ShowAbout");
    expect(source).not.toContain("helpMenuActions.openIssueReport");
    expect(source).not.toContain("titleBar.menu.help.feedback");
  });
});
