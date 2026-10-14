import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import type { PluginDiagnostic, PluginManifest } from "@quin/contracts";
import { enumeratePluginComponents } from "../src/plugins/plugin-components.js";

/**
 * 插件组件清单里的人设分组（PRD-Quin-Work.md FR-19.18）。
 *
 * 为什么要单测这一条：`outputStyles` 以前**只出现在诊断里**，
 * 用户在插件的组件清单里看不到它——"插件能贡献什么"与"能不能跑"是两件事，
 * 前者缺失会让功能等于不存在（没人会去翻诊断）。
 */

function makeRoot(): string {
  return mkdtempSync(join(tmpdir(), "quin-plugin-components-"));
}

test("插件带 outputStyles 时，组件清单里出现人设分组（名字 + 描述）", () => {
  const root = makeRoot();
  try {
    const manifest = {
      name: "demo-plugin",
      outputStyles: [
        { name: "深夜专注", prompt: "少寒暄。", description: "给赶时间的人" },
        { name: "评审者", prompt: "先找反例。" },
      ],
    } as PluginManifest;

    const groups = enumeratePluginComponents(root, manifest);
    const personaGroup = groups.find((group) => group.kind === "outputStyle");

    assert.ok(personaGroup, "组件清单里应该有人设分组");
    assert.deepEqual(
      personaGroup.items.map((item) => item.name),
      ["深夜专注", "评审者"],
    );
    assert.equal(personaGroup.items[0]?.description, "给赶时间的人");
    // 没写描述的项只显示名字，不伪造。
    assert.equal("description" in (personaGroup.items[1] ?? {}), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("目录形式的 outputStyles 同样出现在清单里", () => {
  const root = makeRoot();
  try {
    const stylesDir = join(root, "output-styles");
    mkdirSync(stylesDir, { recursive: true });
    writeFileSync(
      join(stylesDir, "focus.md"),
      "---\nname: 专注\ndescription: 只看当前任务\n---\n\n别发散。\n",
      "utf8",
    );

    const groups = enumeratePluginComponents(root, {
      name: "demo-plugin",
      outputStyles: "./output-styles",
    } as PluginManifest);
    const personaGroup = groups.find((group) => group.kind === "outputStyle");

    assert.ok(personaGroup);
    assert.deepEqual(personaGroup.items, [{ name: "专注", description: "只看当前任务" }]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("非法的人设声明只留诊断，不会让整个人设分组消失", () => {
  const root = makeRoot();
  const diagnostics: PluginDiagnostic[] = [];
  try {
    const manifest = {
      name: "demo-plugin",
      outputStyles: [
        { name: "", prompt: "没名字" },
        { name: "合法", prompt: "正常。" },
      ],
    } as PluginManifest;

    const groups = enumeratePluginComponents(root, manifest, { diagnostics });
    const personaGroup = groups.find((group) => group.kind === "outputStyle");

    assert.ok(personaGroup);
    assert.deepEqual(
      personaGroup.items.map((item) => item.name),
      ["合法"],
    );
    assert.equal(
      diagnostics.filter((entry) => entry.code === "plugin_output_style_invalid").length,
      1,
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("没声明 outputStyles 时不出现空分组", () => {
  const root = makeRoot();
  try {
    const groups = enumeratePluginComponents(root, { name: "demo-plugin" } as PluginManifest);

    assert.equal(
      groups.some((group) => group.kind === "outputStyle"),
      false,
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
