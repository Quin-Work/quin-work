import assert from "node:assert/strict";
import test from "node:test";
import { toSimplifiedChinese } from "../src/voice-text.js";

/**
 * 本地识别的繁简后处理（Whisper 的中文输出常是繁体，SenseVoice 是简体）。
 * 只做字符级映射；词组的地区用词差异不在这里处理。
 */

test("繁转简：Whisper 常见输出", () => {
  assert.equal(
    toSimplifiedChinese("今天下午3點開會 討論項目進度"),
    "今天下午3点开会 讨论项目进度",
  );
});

test("简体输入原样返回（同一引用，不做无谓分配）", () => {
  const text = "今天下午3点开会";
  assert.equal(toSimplifiedChinese(text), text);
});

test("空串与非中文原样返回", () => {
  assert.equal(toSimplifiedChinese(""), "");
  assert.equal(toSimplifiedChinese("hello world"), "hello world");
});

test("中英混排中的繁体字符也会转换", () => {
  assert.equal(toSimplifiedChinese("Q3 項目/會議"), "Q3 项目/会议");
});
