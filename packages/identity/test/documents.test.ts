import assert from "node:assert/strict";
import test from "node:test";
import {
  applyIdentityFrontmatterPatch,
  IdentityDocumentError,
  identityTemplate,
  parseIdentityDocument,
  readAssistantName,
  readIdentityBody,
  readSoulFields,
  readUserFields,
  soulTemplate,
  userTemplate,
} from "../src/documents.js";

/**
 * 身份文档的 frontmatter 读写（PRD-Quin-Work.md FR-19.6）。
 *
 * 两条必须守住的约定：
 * 1. **未知键与注释保留**：用户会自己往 frontmatter 里加字段，保存一次就清掉等于禁止手写；
 * 2. **正文里再出现 `---` 不是新 frontmatter**：人会在正文写 Markdown 分隔线。
 */

test("解析 frontmatter 与正文，正文里的分隔线不影响解析", () => {
  const content = ["---", "name: 小囊", "---", "", "自我介绍", "", "---", "", "第二次分隔线"].join(
    "\n",
  );
  const parsed = parseIdentityDocument(content);

  assert.equal(parsed.frontmatter.name, "小囊");
  assert.equal(parsed.hasFrontmatter, true);
  assert.ok(parsed.body.includes("第二次分隔线"));
  assert.equal(readIdentityBody(content).trim(), "自我介绍\n\n---\n\n第二次分隔线");
});

test("没有 frontmatter 时整份都是正文", () => {
  const parsed = parseIdentityDocument("只有正文");

  assert.equal(parsed.hasFrontmatter, false);
  assert.deepEqual(parsed.frontmatter, {});
  assert.equal(parsed.body, "只有正文");
});

test("改已知键时保留未知键与注释", () => {
  const content = [
    "---",
    "# 我自己的备注",
    "name: 旧名字",
    "pronouns: they/them",
    "---",
    "",
    "正文",
    "",
  ].join("\n");
  const next = applyIdentityFrontmatterPatch(content, { name: "新名字" });

  assert.ok(next.includes("name: 新名字"));
  assert.ok(next.includes("pronouns: they/them"));
  assert.ok(next.includes("# 我自己的备注"));
  assert.ok(next.includes("正文"));
  assert.equal(next.endsWith("\n"), true);
  // 闭合标志后面必须还有换行，否则会拼出 `---正文`（之后解析就把整段当正文了）。
  assert.ok(next.includes("---\n"), "frontmatter 与正文之间必须有换行");
});

test("空 frontmatter 也能被识别（手写文件常见的第一版）", () => {
  const parsed = parseIdentityDocument("---\n---\n\n正文\n");

  assert.equal(parsed.hasFrontmatter, true);
  assert.deepEqual(parsed.frontmatter, {});
  // 空 frontmatter 的闭合标志前面本来就没有换行，所以它后面那两个换行都留在正文里。
  assert.equal(parsed.body, "\n\n正文\n");

  const next = applyIdentityFrontmatterPatch("---\n---\n\n正文\n", { name: "小囊" });
  assert.ok(next.includes("name: 小囊"));
  // 空 frontmatter 的闭合标志前面本来就没有换行，所以它后面那两个换行都留在正文里。
  assert.equal(parseIdentityDocument(next).body, "\n\n正文\n");
});

test("把值设为 null 会删掉该键，而不是留一个空值", () => {
  const content = ["---", "address: 老板", "relationship: colleague", "---", "", "正文"].join("\n");
  const next = applyIdentityFrontmatterPatch(content, { address: null });

  assert.ok(!next.includes("address:"));
  assert.ok(next.includes("relationship: colleague"));
  assert.equal(parseIdentityDocument(next).frontmatter.address, undefined);
});

test("patch 里值为 undefined 表示不动这一项", () => {
  const content = ["---", "name: 小囊", "---", "", "正文"].join("\n");
  const next = applyIdentityFrontmatterPatch(content, { name: undefined });

  assert.equal(next, content);
});

test("CRLF 文件写回还是 CRLF", () => {
  const content = "---\r\nname: 小囊\r\n---\r\n\r\n正文\r\n";
  const next = applyIdentityFrontmatterPatch(content, { name: "小小囊" });

  assert.ok(next.includes("\r\n"));
  assert.ok(!/[^\r]\n/.test(next.replace(/\r\n/g, "\r\n")));
  assert.equal(next.includes("name: 小小囊"), true);
});

test("frontmatter 有语法错误时拒绝改写（不能把用户原文换成我们的版本）", () => {
  const broken = ["---", "name: [未闭合", "---", "", "正文"].join("\n");

  assert.throws(() => applyIdentityFrontmatterPatch(broken, { name: "小囊" }), IdentityDocumentError);
});

test("frontmatter 不是键值对时按无 frontmatter 处理并给出说明", () => {
  const content = ["---", "- 一项", "- 另一项", "---", "", "正文"].join("\n");
  const parsed = parseIdentityDocument(content);

  assert.deepEqual(parsed.frontmatter, {});
  assert.ok(parsed.warning?.includes("不是键值对"));
});

test("字段读取：空字符串按未配置，非布尔值给出警告", () => {
  const identity = readAssistantName(["---", "name: '   '", "---"].join("\n"));
  assert.equal(identity.fields.name, undefined);
  assert.equal(identity.warnings.length, 1);

  const soul = readSoulFields(
    [
      "---",
      "name: 深夜模式",
      "keepCodingInstructions: maybe",
      "behavior:",
      "  verbosity: terse",
      "---",
    ].join("\n"),
  );
  assert.equal(soul.fields.name, "深夜模式");
  assert.equal(soul.fields.keepCodingInstructions, undefined);
  assert.deepEqual(soul.fields.behavior, { verbosity: "terse" });
  assert.ok(soul.warnings.some((warning) => warning.includes("keepCodingInstructions")));

  const user = readUserFields(
    [
      "---",
      "address: 老板",
      "relationship: colleague",
      "addressStyle: casual",
      "allowAssistantToAddressUser: false",
      "---",
    ].join("\n"),
  );
  assert.deepEqual(user.fields, {
    address: "老板",
    relationship: "colleague",
    addressStyle: "casual",
    allowAssistantToAddressUser: false,
  });
});

test("三个模板都能被自己的解析器读回去（模板不能自相矛盾）", () => {
  const assistantName = readAssistantName(identityTemplate("小囊"));
  assert.deepEqual(assistantName.fields, { name: "小囊" });
  assert.deepEqual(assistantName.warnings, []);

  const soul = readSoulFields(soulTemplate());
  assert.equal(soul.fields.name, "默认");
  assert.equal(soul.fields.keepCodingInstructions, true);
  assert.deepEqual(soul.warnings, []);

  const user = readUserFields(userTemplate());
  assert.deepEqual(user.fields, {});
  assert.deepEqual(user.warnings, []);
  assert.ok(userTemplate().includes("不会自动编一个"));
});
