import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

describe("workspace sidebar new task tooltip", () => {
  it("正常状态不显示重复提示，仅只读状态展示禁用原因", async () => {
    // 顶部入口由 WorkspaceSidebar 自己渲染；正常态按钮已带文案与快捷键，
    // tooltip 只在只读（workspace 不可写）时解释禁用原因。
    const sidebarSource = await readFile(
      new URL("../src/WorkspaceSidebar.tsx", import.meta.url),
      "utf8",
    );

    expect(sidebarSource).toContain("function WorkspaceNewTaskTooltip");
    expect(sidebarSource).toContain("if (!disabledReason) return children;");
    expect(sidebarSource).toContain(
      "<WorkspaceNewTaskTooltip disabledReason={workspaceReadOnlyReason}>",
    );
    expect(sidebarSource).toContain("disabled={workspaceReadOnly}");
    expect(sidebarSource).not.toContain(
      'intl.formatMessage({ id: "taskList.newThread" })',
    );
  });

  it("顶部入口恢复为五个：新建任务 / 搜索 / 定时任务 / 插件市场 / 资料库 + nav.primary", async () => {
    const sidebarSource = await readFile(
      new URL("../src/WorkspaceSidebar.tsx", import.meta.url),
      "utf8",
    );

    expect(sidebarSource).toContain("<NewTaskButtonGroup");
    expect(sidebarSource).toContain('intl.formatMessage({ id: "commandCenter.open" })');
    expect(sidebarSource).toContain("TID_AUTOMATIONS_OPEN");
    expect(sidebarSource).toContain('data-testid="plugin-store-sidebar-open"');
    expect(sidebarSource).toContain('data-testid="library-sidebar-open"');
    expect(sidebarSource).toContain("<NavPrimarySlot");
    // 五入口按固定顺序排列：新建任务 → 搜索 → 定时任务 → 插件市场 → 资料库。
    const newTaskIndex = sidebarSource.indexOf("<NewTaskButtonGroup");
    const searchIndex = sidebarSource.indexOf('id: "commandCenter.open"');
    const automationsIndex = sidebarSource.indexOf("data-testid={TID_AUTOMATIONS_OPEN}");
    const pluginStoreIndex = sidebarSource.indexOf('data-testid="plugin-store-sidebar-open"');
    const libraryIndex = sidebarSource.indexOf('data-testid="library-sidebar-open"');

    expect(newTaskIndex).toBeGreaterThan(-1);
    expect(newTaskIndex).toBeLessThan(searchIndex);
    expect(searchIndex).toBeLessThan(automationsIndex);
    expect(automationsIndex).toBeLessThan(pluginStoreIndex);
    expect(pluginStoreIndex).toBeLessThan(libraryIndex);
  });
});
