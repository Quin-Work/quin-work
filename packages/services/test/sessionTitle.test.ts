import assert from "node:assert/strict";
import test from "node:test";
import type { LuanPromptAttachment } from "@luan/shared";
import { deriveSessionTitle } from "../src/session/sessionTitle.js";

/**
 * 会话标题的派生规则（Claude 原生历史导入出的预览标题与导入任务标题都走这里）。
 *
 * 这层逻辑很短，但决定用户在列表里第一眼看到什么，所以钉住的是三件事：
 * **优先级**（有文本就绝不看附件）、**截断边界**（50 码元是加不加省略号的分界）、
 * **兜底顺序**（文本 → 附件文件名 → 空标题）。
 */

const imageAttachment = (filename: string): LuanPromptAttachment => ({
  kind: "image",
  filename,
  mimeType: "image/png",
});

const pdfAttachment = (filename: string): LuanPromptAttachment => ({
  kind: "pdf",
  filename,
  mimeType: "application/pdf",
});

test("主路径：短文本原样作为标题，不加省略号", () => {
  const content = "帮我修复登录页的 401 报错";
  assert.equal(deriveSessionTitle(content, []), content);
});

test("主路径：只有单字文本时同样原样返回", () => {
  assert.equal(deriveSessionTitle("改", []), "改");
});

test("不变量：有文本时附件完全不参与标题，既不拼接也不计数", () => {
  const attachments = [imageAttachment("screenshot.png"), imageAttachment("console.log")];
  assert.equal(deriveSessionTitle("看下这个报错", attachments), "看下这个报错");
});

test("边界：恰好 50 个码元时不加省略号", () => {
  const exact = "甲".repeat(50);
  const title = deriveSessionTitle(exact, []);
  assert.equal(title, exact);
  assert.equal(title.length, 50);
});

test("边界：超过 50 个码元时截前 50 并补三个半角点，总长 53", () => {
  const long = "修复 401 报错 ".repeat(10);
  const title = deriveSessionTitle(long, []);

  assert.equal(long.length > 50, true);
  assert.equal(title, long.slice(0, 50) + "...");
  assert.equal(title.length, 53);
  assert.equal(title.startsWith(long.slice(0, 50)), true);
});

test("边界：第 50 个位置上的 emoji 不会被切成孤立代理项", () => {
  // 49 个 BMP 字符 + 1 个 emoji（2 个 UTF-16 码元）+ 1 个字符：按码元切会把 emoji 切一半，
  // 界面上渲染成方块。按码点切则 emoji 是第 50 个码点，完整保留。
  const content = `${"甲".repeat(49)}🚀乙`;
  const title = deriveSessionTitle(content, []);

  assert.equal(title, `${"甲".repeat(49)}🚀...`);
  // 结尾是完整 emoji，而不是孤立的高代理项。
  const lastUnit = title.charCodeAt(title.length - 4);
  assert.equal(lastUnit >= 0xd800 && lastUnit <= 0xdbff, false, "不应留下孤立的高代理项");
  assert.equal(title.includes("\uFFFD"), false);
});

test("边界：emoji 在截断点之后时不影响结果（截断仍按码点计数）", () => {
  const content = `${"甲".repeat(60)}🚀`;
  const title = deriveSessionTitle(content, []);
  assert.equal(title, `${"甲".repeat(50)}...`);
});

test("附件兜底：无文本时用首个附件的文件名", () => {
  assert.equal(deriveSessionTitle("", [pdfAttachment("需求文档.pdf")]), "需求文档.pdf");
});

test("附件兜底：多个附件时在首个文件名后追加其余数量，不列出后缀名", () => {
  const attachments = [
    imageAttachment("a.png"),
    imageAttachment("b.png"),
    imageAttachment("c.png"),
  ];
  assert.equal(deriveSessionTitle("", attachments), "a.png +2");
});

test("负例：既无文本也无附件时返回空标题（同结构的单附件输入见上一条能通过）", () => {
  assert.equal(deriveSessionTitle("", []), "");
});

test("边界：「空」只按长度判定、不做 trim，纯空白文本不会回落到附件名", () => {
  const title = deriveSessionTitle("   ", [imageAttachment("screenshot.png")]);
  assert.equal(title, "   ");
  assert.notEqual(title, "screenshot.png");
});
