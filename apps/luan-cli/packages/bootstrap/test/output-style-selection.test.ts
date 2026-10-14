import assert from "node:assert/strict";
import test from "node:test";
import type { PluginOutputStyleRuntime } from "@luan/contracts";
import { resolveSelectedPluginOutputStyle } from "../src/app/output-style-selection.js";

/**
 * 选中的插件人设 → 输出风格（PRD-Luan-Work.md FR-19.18）。
 *
 * 三条性质：
 *   ① 引用能解析就解析（含 `keepCodingInstructions` 的传递）；
 *   ② **解析不到就当作没选**——插件被卸载不该让会话起不来；
 *   ③ 没引用就什么都不返回（身份文件的 SOUL.md 才有机会顶上）。
 */

const STYLES: Record<string, PluginOutputStyleRuntime[]> = {
  "demo-plugin": [
    {
      id: "demo-plugin:深夜专注",
      name: "深夜专注",
      prompt: "少寒暄。",
      keepCodingInstructions: true,
    },
    { id: "demo-plugin:评审者", name: "评审者", prompt: "先找反例。" },
  ],
};

test("引用能解析时给出可注入的输出风格", () => {
  const resolved = resolveSelectedPluginOutputStyle({
    ref: "demo-plugin:深夜专注",
    stylesById: STYLES,
  });

  assert.deepEqual(resolved.style, {
    name: "深夜专注",
    prompt: "少寒暄。",
    keepCodingInstructions: true,
  });
  assert.equal(resolved.missingRef, undefined);

  // 没写 keepCodingInstructions 的项不该凭空带上这个键（默认行为由 builder 决定）。
  const second = resolveSelectedPluginOutputStyle({
    ref: "demo-plugin:评审者",
    stylesById: STYLES,
  });
  assert.deepEqual(second.style, { name: "评审者", prompt: "先找反例。" });
});

test("没配引用时什么都不返回（跟随身份文件）", () => {
  for (const ref of [undefined, "", "   "]) {
    const resolved = resolveSelectedPluginOutputStyle({ ref, stylesById: STYLES });
    assert.equal(resolved.style, undefined);
    assert.equal(resolved.missingRef, undefined);
  }
});

test("引用的插件不在（被卸载 / 停用）时当作没选，并如实报告缺失", () => {
  const resolved = resolveSelectedPluginOutputStyle({
    ref: "removed-plugin:深夜专注",
    stylesById: STYLES,
  });

  assert.equal(resolved.style, undefined);
  assert.equal(resolved.missingRef, "removed-plugin:深夜专注");
});

test("插件在但名字被改过时同样按缺失处理（引用是稳定键）", () => {
  const resolved = resolveSelectedPluginOutputStyle({
    ref: "demo-plugin:不存在的风格",
    stylesById: STYLES,
  });

  assert.equal(resolved.style, undefined);
  assert.equal(resolved.missingRef, "demo-plugin:不存在的风格");
});

test("插件加载结果整体缺席时不抛错", () => {
  const resolved = resolveSelectedPluginOutputStyle({
    ref: "demo-plugin:深夜专注",
    stylesById: undefined,
  });

  assert.equal(resolved.style, undefined);
  assert.equal(resolved.missingRef, "demo-plugin:深夜专注");
});
