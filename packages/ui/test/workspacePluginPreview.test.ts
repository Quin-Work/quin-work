import { describe, expect, it } from "vitest";
import type { QuinPluginReferenceCatalogEntry } from "@quin/shared";
import {
  buildWorkspacePluginMention,
  isWorkspacePluginReferenceable,
} from "../src/WorkspacePluginPreview.js";

function entry(
  overrides: Partial<QuinPluginReferenceCatalogEntry> = {},
): QuinPluginReferenceCatalogEntry {
  return {
    pluginId: "pdf@quin-plugins-official",
    name: "pdf",
    marketplace: "quin-plugins-official",
    icon: "https://cdn.example.com/pdf.png",
    enabled: true,
    conflictingPluginIds: [],
    skillQualifiedNames: ["pdf:read"],
    mcpServerNames: [],
    subagentNames: [],
    ...overrides,
  };
}

describe("workspace plugin preview", () => {
  it("只允许已启用且无冲突的 workspace catalog 插件被引用", () => {
    expect(isWorkspacePluginReferenceable(entry())).toBe(true);
    expect(isWorkspacePluginReferenceable(entry({ enabled: false }))).toBe(false);
    expect(
      isWorkspacePluginReferenceable(entry({ conflictingPluginIds: ["pdf@personal-marketplace"] })),
    ).toBe(false);
  });

  it("构造与 Composer @ Picker 相同的 canonical 插件引用", () => {
    expect(buildWorkspacePluginMention(entry())).toEqual({
      id: "plugin:pdf@quin-plugins-official",
      category: "plugins",
      label: "pdf",
      value: "pdf@quin-plugins-official",
      markdown: "[@pdf](plugin://pdf@quin-plugins-official)",
      data: {
        pluginId: "pdf@quin-plugins-official",
        icon: "https://cdn.example.com/pdf.png",
      },
    });
  });
});
