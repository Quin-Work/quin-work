import assert from "node:assert/strict";
import test from "node:test";
import {
  extractConversationPreviewFileReferences,
  getConversationPreviewFileType,
  resolveConversationPreviewPath,
} from "../src/conversation-preview-artifacts.js";

/**
 * 会话预览卡片的**路径解析与引用抽取**（决定"正文里提到的文件"能不能变成卡片）。
 *
 * 两条边界必须钉死：
 * 1. **只认 workspace 内的引用**：正文里出现 `~/…` 或任何绝对路径都不该变成分享卡片
 *    ——那是把用户的 home 目录结构暴露成可点击对象；
 * 2. **抽取是去重的、且保留正文顺序**：同一文件在一段话里提三次只该出一张卡，
 *    但出现顺序要跟正文一致（否则用户按提示找顺序会找不到）。
 */

const WORKSPACE = "/ws/project";

test("解析：相对路径接到 workspace 下", () => {
  assert.equal(
    resolveConversationPreviewPath(WORKSPACE, "src/report.md"),
    `${WORKSPACE}/src/report.md`,
  );
});

test("解析：绝对路径原样保留（是否在 workspace 内由上层决定）", () => {
  assert.equal(resolveConversationPreviewPath(WORKSPACE, "/ws/project/a.md"), "/ws/project/a.md");
});

test("解析：home 相对路径被拒（不得把 ~ 当成 workspace 文件）", () => {
  for (const raw of ["~/secret.md", "~/.ssh/id_rsa.md", "~\\secret.md"]) {
    assert.equal(resolveConversationPreviewPath(WORKSPACE, raw), null, raw);
  }
});

test("解析：空值与无法归一的值返回 null 而不是拼出怪路径", () => {
  assert.equal(resolveConversationPreviewPath(WORKSPACE, ""), null);
  assert.equal(resolveConversationPreviewPath(WORKSPACE, "   "), null);
});

test("文件类型：按扩展名判定，大小写不敏感", () => {
  assert.equal(getConversationPreviewFileType("/ws/a.md")?.kind, "markdown");
  assert.equal(getConversationPreviewFileType("/ws/a.HTML")?.kind, "html");
  assert.equal(getConversationPreviewFileType("/ws/a.docx")?.kind, "docx");
  assert.equal(getConversationPreviewFileType("/ws/a.xlsx")?.kind, "xlsx");
  assert.equal(getConversationPreviewFileType("/ws/a.pptx")?.kind, "pptx");
  // 不认识的后缀没有定义（不是猜一个"文档"类型）。
  assert.equal(getConversationPreviewFileType("/ws/a.unknownext"), null);
  assert.equal(getConversationPreviewFileType("/ws/noext"), null);
});

test("抽取：Markdown 链接里的 workspace 文件变成引用，区间覆盖整个链接", () => {
  const content = "见 [报告](src/report.md) 里的结论。";
  const refs = extractConversationPreviewFileReferences(content, WORKSPACE);

  assert.equal(refs.length, 1);
  assert.equal(refs[0]?.path, `${WORKSPACE}/src/report.md`);
  assert.equal(refs[0]?.kind, "markdown");
  // 区间必须落在正文内且非空（上层用它做高亮替换）。
  assert.equal((refs[0]?.start ?? -1) >= 0, true);
  assert.equal((refs[0]?.end ?? 0) > (refs[0]?.start ?? 0), true);
  assert.equal(content.slice(refs[0]!.start, refs[0]!.end).length, refs[0]!.end - refs[0]!.start);
});

test("抽取：home 相对路径的 Markdown 链接不产生引用", () => {
  const refs = extractConversationPreviewFileReferences("见 [密钥](~/.ssh/key.md)。", WORKSPACE);
  assert.deepEqual(refs, []);
});

test("抽取：不认识的后缀不产生引用（不给每个文件名都发一张卡）", () => {
  const refs = extractConversationPreviewFileReferences("见 [配置](a.unknownext)。", WORKSPACE);
  assert.deepEqual(refs, []);
});

test("抽取：同一文件多次出现只留一条（去重）", () => {
  const refs = extractConversationPreviewFileReferences(
    "[报告](src/report.md) 与 again [报告](src/report.md) 以及 file:///ws/project/src/report.md",
    WORKSPACE,
  );
  assert.equal(refs.length, 1);
});

test("抽取：结果按正文出现顺序返回（不是按去重哈希顺序）", () => {
  const refs = extractConversationPreviewFileReferences(
    "先 [A](a.md) 后 [B](b.html) 再 [C](c.docx)",
    WORKSPACE,
  );
  assert.deepEqual(
    refs.map((reference) => reference.path),
    [`${WORKSPACE}/a.md`, `${WORKSPACE}/b.html`, `${WORKSPACE}/c.docx`],
  );
});

test("抽取：空内容与纯空白返回空数组", () => {
  assert.deepEqual(extractConversationPreviewFileReferences("", WORKSPACE), []);
  assert.deepEqual(extractConversationPreviewFileReferences("   \n  ", WORKSPACE), []);
});

test("抽取：正文里没有文件引用时，普通文本不会误报", () => {
  const refs = extractConversationPreviewFileReferences(
    "这是一段普通说明，提到了 markdown 与 docx 这两个词，但没有路径。",
    WORKSPACE,
  );
  assert.deepEqual(refs, []);
});
