import assert from "node:assert/strict";
import test from "node:test";
import {
  dropIgnoredMemoryIndexLines,
  formatProjectMemoryIndexContent,
} from "../src/memory/index-content.js";

/**
 * 索引行的过滤（PRD-Luan-Work.md FR-18.M3 的「忽略要从索引里也去掉」）。
 *
 * 检索路径已经过滤忽略项，但**没有检索结果时会退回注入索引全文**——
 * 那条兜底路径要是不过滤，用户点的「忽略」会在这些轮次里静默失效。
 *
 * 匹配只看链接目标（`](file.md)`），因为索引行的标题是模型写的、会变；
 * 正文与标题一律不碰，宁可少删也不能误删。
 */

const INDEX = [
  "# Project memory",
  "",
  "- [发布检查清单](release-checklist.md) — 发布前先跑测试",
  "- [编辑器偏好](editor-preference.md) — 默认用 VS Code",
  "- [旧流程](nested/legacy-flow.md) — 已废弃的步骤",
  "",
  "## 说明",
  "release-checklist.md 这个文件名出现在正文里，不该被整段删掉。",
].join("\n");

test("按链接目标删掉被忽略的索引行，正文与标题不动", () => {
  const filtered = dropIgnoredMemoryIndexLines(INDEX, ["release-checklist.md"]);

  assert.doesNotMatch(filtered, /- \[发布检查清单\]/u, "被忽略条目的索引行要消失");
  assert.match(filtered, /- \[编辑器偏好\]\(editor-preference\.md\)/u, "其它条目保持原样");
  assert.match(filtered, /## 说明/u);
  assert.match(filtered, /release-checklist\.md 这个文件名出现在正文里/u, "正文里的提及不删");
});

test("路径与裸名字都能匹配；`.md` 可有可无", () => {
  for (const key of ["nested/legacy-flow.md", "legacy-flow.md", "legacy-flow"]) {
    const filtered = dropIgnoredMemoryIndexLines(INDEX, [key]);
    assert.doesNotMatch(filtered, /旧流程/u, `key=${key} 应当命中子目录里的条目`);
  }
  assert.match(
    dropIgnoredMemoryIndexLines(INDEX, ["./release-checklist.md"]),
    /^# Project memory/mu,
  );
  assert.doesNotMatch(
    dropIgnoredMemoryIndexLines(INDEX, ["./release-checklist.md"]),
    /发布检查清单/u,
  );
});

test("没有忽略项时逐字节不动（不能用过滤器改写索引）", () => {
  assert.equal(dropIgnoredMemoryIndexLines(INDEX, []), INDEX);
  assert.equal(dropIgnoredMemoryIndexLines(INDEX, undefined), INDEX);
  assert.equal(dropIgnoredMemoryIndexLines(INDEX, ["  "]), INDEX);
});

test("整条链路：formatProjectMemoryIndexContent 也能过滤（兜底注入用的就是它）", () => {
  const filtered = formatProjectMemoryIndexContent(INDEX, {
    ignoredFileNames: ["release-checklist.md"],
  });

  assert.doesNotMatch(filtered, /发布检查清单/u);
  assert.match(filtered, /编辑器偏好/u);
});
