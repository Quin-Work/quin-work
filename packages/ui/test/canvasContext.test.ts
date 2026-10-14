import assert from "node:assert/strict";
import test from "node:test";
import {
  buildCanvasContextText,
  isCanvasAddToChatPayload,
  matchesCanvasWorkspace,
  toCanvasContextItems,
} from "../src/lib/canvasContext.js";

/**
 * 画布引用 → 会话上下文（PRD-Luan-Work.md FR-20.27）。
 *
 * 三条要钉住的：
 * 1. **有句柄才进上下文**：没有路径也没有 uri 的条目在对话侧读不到，塞进去只会制造噪音；
 * 2. 引用文本的形状稳定（模型要读、用例逐字断言）；
 * 3. 事件只送给**同一个工作区**的 composer——侧板会常驻多个工作区的画布。
 */

test("构造引用条目：只有带句柄的才留下，路径优先于 uri", () => {
  const items = toCanvasContextItems([
    { source: { kindLabel: "图片", uri: "luan-artifact://s/1" }, title: "第一版封面" },
    {
      source: { kindLabel: "HTML", path: "D:/ws/report.html", uri: "luan-artifact://s/2" },
      title: "报告",
    },
    { title: "看板（没有句柄）", source: { kindLabel: "board" } },
    { title: "什么都没有" },
  ]);

  assert.deepEqual(items, [
    { kindLabel: "图片", title: "第一版封面", uri: "luan-artifact://s/1" },
    { kindLabel: "HTML", path: "D:/ws/report.html", title: "报告", uri: "luan-artifact://s/2" },
  ]);
  assert.deepEqual(toCanvasContextItems([]), []);
});

test("引用文本：逐字形状稳定（标题 + 种类 + 句柄），空列表给空串", () => {
  const text = buildCanvasContextText([
    { kindLabel: "图片", title: "第一版封面", uri: "luan-artifact://s/1" },
    { kindLabel: "HTML", path: "D:/ws/report.html", title: "报告" },
  ]);
  assert.equal(
    text,
    [
      "Canvas references (2):",
      "- 第一版封面（图片）",
      "  luan-artifact://s/1",
      "- 报告（HTML）",
      "  D:/ws/report.html",
    ].join("\n"),
  );
  assert.equal(buildCanvasContextText([]), "", "空列表不生成任何文本（调用方据此不发附件）");
});

test("事件负载的校验：缺工作区、空清单、条目缺句柄都不算合法", () => {
  assert.equal(
    isCanvasAddToChatPayload({
      items: [{ kindLabel: "图片", title: "a", uri: "u" }],
      workspacePath: "/ws",
    }),
    true,
  );
  assert.equal(
    isCanvasAddToChatPayload({ items: [], workspacePath: "/ws" }),
    false,
    "空清单不该被派发",
  );
  assert.equal(isCanvasAddToChatPayload({ items: [{ title: "a" }], workspacePath: "/ws" }), false);
  assert.equal(
    isCanvasAddToChatPayload({ items: [{ title: "a", uri: "u" }], workspacePath: "/ws" }),
    false,
    "kindLabel 缺失：引用文本会少一截",
  );
  assert.equal(isCanvasAddToChatPayload({ items: [{ title: "a", uri: "u" }] }), false);
});

test("工作区匹配：路径与身份都要对上（侧板常驻多个工作区）", () => {
  const payload = { workspaceIdentity: "ws-1", workspacePath: "/ws" };
  assert.equal(matchesCanvasWorkspace(payload, { workspaceIdentity: "ws-1", workspacePath: "/ws" }), true);
  assert.equal(matchesCanvasWorkspace(payload, { workspacePath: "/ws" }), false, "身份不同即不匹配");
  assert.equal(
    matchesCanvasWorkspace(payload, { workspaceIdentity: "ws-1", workspacePath: "/other" }),
    false,
  );
  assert.equal(
    matchesCanvasWorkspace({ workspacePath: "/ws" }, { workspacePath: "/ws" }),
    true,
    "两边都没有身份时按路径比",
  );
});
