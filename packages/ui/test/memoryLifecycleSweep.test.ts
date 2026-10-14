import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

/**
 * 记忆生命周期建议区块（PRD-Luan-Work.md FR-18.M3 的界面呈现）。
 *
 * 界面没有渲染器，所以这里钉住**内容与契约**（UI 包既有测试都是这个路子）：
 * 只呈现元数据可判定的两类、默认不删、逐条复用既有删除通道、且带 test-id。
 */

const uiRoot = resolve(import.meta.dirname, "..");

function read(relativePath: string): string {
  return readFileSync(resolve(uiRoot, relativePath), "utf8");
}

test("建议区块只呈现失效与过期两类，并明确不判重复", () => {
  const source = read("src/settings/MemoryLifecycleSweep.tsx");
  assert.match(source, /file\.invalidated === true/u);
  assert.match(source, /file\.expiresAtMs <= nowMs/u);
  // 不做重复检测：需要正文，界面上不该假装能判
  assert.equal(/duplicate/u.test(source), false, "界面不得声称能判重复项");
  assert.match(source, /luan memory sweep/u, "应把重复项检测指向 CLI");
});

test("默认不删：有候选也只是展示，点了按钮才逐条删除", () => {
  const source = read("src/settings/MemoryLifecycleSweep.tsx");
  assert.match(source, /for \(const candidate of candidates\)/u, "逐条删除，复用既有单条通道");
  assert.match(source, /data-testid=\{TID_MEMORY_SWEEP_APPLY\}/u);
  assert.match(source, /onClick=\{\(\) => void apply\(\)\}/u);
  // 组件自身不直接调后端：删除能力由调用方注入，避免出现第二条删除路径。
  assert.equal(/deleteProjectMemoryFile/u.test(source), false);
});

test("viewer 接入了建议区块，且用的是既有删除通道", () => {
  const viewer = read("src/settings/MemorySettingsViewer.tsx");
  assert.match(viewer, /<MemoryLifecycleSweep/u);
  assert.match(viewer, /service\.deleteProjectMemoryFile\(\{ fileName, workspaceId/u);
});
