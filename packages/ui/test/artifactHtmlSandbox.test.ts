import assert from "node:assert/strict";
import test from "node:test";
import { htmlArtifactSandboxTokens } from "../src/app-shell/workflow-artifacts/htmlArtifactSandbox.js";

/**
 * HTML 产物沙箱渲染的安全不变量（PRD-Quin-Work.md FR-6.15 / NFR-S14）。
 *
 * 这个测试存在的唯一理由：**`allow-same-origin` 一旦被人加回去，沙箱等于没有**。
 * 带它的 iframe 文档会拿到我们自己的源，可以读 storage、直接操作我们的 DOM——
 * 那不是"更宽松的沙箱"，那是把不受信任的 HTML 提权成我们自己的页面。
 */

const TOKENS = htmlArtifactSandboxTokens();

test("绝不允许 allow-same-origin（不透明源是这个沙箱的全部意义）", () => {
  assert.equal(TOKENS.includes("allow-same-origin"), false);
});

test("不允许把父窗口导航走，也不允许下载", () => {
  assert.equal(TOKENS.includes("allow-top-navigation"), false);
  assert.equal(
    TOKENS.some((token) => token.startsWith("allow-top-navigation")),
    false,
  );
  assert.equal(TOKENS.includes("allow-downloads"), false);
});

test("保留渲染所需的宽松项：脚本、表单、弹窗（聊天里的 HTML 产物要用）", () => {
  assert.ok(TOKENS.includes("allow-scripts"));
  assert.ok(TOKENS.includes("allow-forms"));
  assert.ok(TOKENS.includes("allow-popups"));
});

test("属性列表是空格分隔的已知 token（写错名字不会静默失效）", () => {
  const known = new Set([
    "allow-scripts",
    "allow-forms",
    "allow-modals",
    "allow-popups",
    "allow-popups-to-escape-sandbox",
    "allow-downloads",
    "allow-top-navigation",
    "allow-same-origin",
    "allow-storage-access-by-user-activation",
    "allow-presentation",
  ]);
  for (const token of TOKENS) {
    assert.ok(known.has(token), `未知的 sandbox token：${token}`);
  }
});
