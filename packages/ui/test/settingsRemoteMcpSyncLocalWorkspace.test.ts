import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

function readSource(path: string) {
  return readFileSync(resolve(process.cwd(), path), "utf8");
}

describe("settings remote sync local workspace path", () => {
  it("passes the active tab local workspace path into the MCP settings sync entry", () => {
    const pluginSource = readSource(
      "packages/ui/src/settings/PluginsSection.tsx",
    );
    const mcpSettingsSectionSource = readSource(
      "packages/ui/src/settings/McpSettingsSection.tsx",
    );

    // 数据同步入口按 Scope 项目做本地↔远端映射，项目级 MCP/插件配置才推得到对应目录。
    expect(pluginSource).toContain(
      "sourceWorkspacePath: target.localWorkspacePath",
    );
    expect(mcpSettingsSectionSource).toContain(
      "sourceWorkspacePath: localWorkspacePath",
    );
    expect(pluginSource).toContain("targetWorkspacePath: target.workspacePath");
    expect(mcpSettingsSectionSource).toContain(
      "targetWorkspacePath: activeWorkspacePath",
    );
  });
});
