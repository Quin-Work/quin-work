import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

function readSource(path: string) {
  return readFileSync(resolve(process.cwd(), path), "utf8");
}

describe("workspace main view header contract", () => {
  it("主视图（定时任务/插件市场/资料库/会议助手）不渲染聊天任务头", () => {
    const layoutSource = readSource(
      "packages/ui/src/app-shell/WorkspaceShellLayout.tsx",
    );

    // 断言语义不绑定排版：条件可被格式化换行。
    expect(layoutSource).toMatch(
      /workspaceMainView !== "automations"\s*&&\s*workspaceMainView !== "plugin-store"\s*&&\s*workspaceMainView !== "library"\s*&&\s*workspaceMainView !== "meeting"/,
    );
  });

  it("主视图不再叠加二级顶部条（页面内容直接从窗口菜单栏下方开始）", () => {
    const layoutSource = readSource(
      "packages/ui/src/app-shell/WorkspaceShellLayout.tsx",
    );
    expect(layoutSource).not.toContain("<AutomationsMainBreadcrumbFrame");
  });

  it("reserves scrollbar space in automations and plugins shell layouts", () => {
    const layoutSource = readSource(
      "packages/ui/src/app-shell/WorkspaceShellLayout.tsx",
    );

    const stableScrollerCount =
      layoutSource.match(
        /min-h-0 flex-1 overflow-y-auto \[scrollbar-gutter:stable\]/gu,
      )?.length ?? 0;

    expect(stableScrollerCount).toBe(4);
  });
});
