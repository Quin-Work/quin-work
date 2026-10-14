import assert from "node:assert/strict";
import test from "node:test";
import { buildRequestUserContextSection } from "../src/context/sections/request-user-context.js";

/**
 * 记忆注入的取舍（PRD-Luan-Work.md FR-18.M2）。
 *
 * 规则只有一条，但必须是"硬"的：**检索结果在场就替代索引全文**。
 * 如果两者同时注入，等于既付了检索的成本又保留了整份索引的 token 开销，
 * 那就白做了；所以这里断言的是"索引不再出现"，而不只是"检索结果出现"。
 */

const MEMORY_ROOT = "C:/workspace/.luan/memory";
const MEMORY_INDEX = "# Memory\n\n- 用户偏好中文回复\n";

function build(memoryRecall?: string) {
  return buildRequestUserContextSection({
    memoryIndexContent: MEMORY_INDEX,
    memoryRoot: MEMORY_ROOT,
    ...(memoryRecall === undefined ? {} : { memoryRecall }),
  });
}

test("检索结果在场：注入片段，且整份 MEMORY.md 索引不再出现", () => {
  const section = build("# Recalled memories\n\n- [note] 偏好\n  用户偏好中文回复\n  file: a.md");

  assert.ok(section, "有检索结果就该有段落");
  assert.match(section.content, /# Recalled memories/);
  // 关键断言：索引的标题行不能再出现，否则等于两份都注入了。
  assert.doesNotMatch(section.content, /MEMORY\.md/);
  assert.equal(section.source, "request_user_context");
  assert.equal(section.injectionTarget, "meta_user");
  assert.equal(section.chars, section.content.length);
});

test("检索结果缺席：退回索引（检索失败不该让记忆整段消失）", () => {
  const section = build();

  assert.ok(section);
  assert.match(section.content, /MEMORY\.md/);
  assert.match(section.content, /用户偏好中文回复/);
});

test("检索结果是空白串：按缺席处理，仍退回索引", () => {
  for (const blank of ["", "   ", "\n"]) {
    const section = build(blank);

    assert.ok(section, `空白串 ${JSON.stringify(blank)} 应退回索引`);
    assert.match(section.content, /MEMORY\.md/);
  }
});
