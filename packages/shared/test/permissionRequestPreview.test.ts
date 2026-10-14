import assert from "node:assert/strict";
import test from "node:test";
import { getPermissionRequestPreview } from "../src/permission-request-preview.js";

/**
 * 权限请求的预览投影（批准前用户看到的东西）。
 *
 * 这一层决定"用户在点允许之前能不能看懂自己在批什么"：能显示成一条命令、一个文件路径，
 * 还是只剩一段通用 JSON。三种 scope 的判定顺序（command → file → generic）就是它的契约。
 *
 * 另外注意 `readPermissionInputSource` 同时认 `rawInput` 与 `input`：只认旧字段会让
 * Write/Edit 这类结构化工具退化成通用 JSON 预览——所以两种载体都要有断言。
 */

function preview(raw: unknown, overrides: Record<string, unknown> = {}) {
  return getPermissionRequestPreview({
    description: "描述",
    kind: "Bash",
    title: "标题",
    raw,
    ...overrides,
  });
}

test("标题回退链：title → description → kind，且归一成单行", () => {
  assert.equal(preview({}).title, "标题");
  assert.equal(preview({}, { title: undefined }).title, "描述");
  assert.equal(preview({}, { title: undefined, description: undefined }).title, "Bash");
  // 多行标题归一成单行（预览是一行卡片，不换行）。
  assert.equal(preview({}, { title: "第一行\n第二行" }).title, "第一行 第二行");
  // 纯空白标题**不会继续往回退**：`??` 只跳过 null/undefined，空白串会停在 title 这一级，
  // 归一成空串后直接落到常量。这条与"继续回退"是两种设计，钉住当前行为。
  assert.equal(preview({}, { title: "   " }).title, "permission");
});

test("kind 是**契约必填**：三级全空会抛错，而不是悄悄给个常量标题", () => {
  // `|| "permission"` 作用在 normalizeInlineText 的**返回值**上，所以三级全空会先在
  // normalizeInlineText 里对 undefined 调 trim 而抛错。契约内不可达
  //（`QuinPermissionRequest.kind` 是必填 string）；钉住它是为了别让人误以为"全空也能拿到标题"。
  assert.throws(() => preview({}, { description: undefined, kind: undefined, title: undefined }));
});

test("scope=command：能提出命令时优先按命令展示", () => {
  const result = preview({ input: { command: "npm run build" } });
  assert.equal(result.command, "npm run build");
  assert.equal(result.scope, "command");
});

test("scope=command：命令键的大小写不敏感，且支持 cmd / script 别名", () => {
  for (const key of ["command", "cmd", "script", "shellCommand", "CMD"]) {
    const result = preview({ input: { [key]: "echo hi" } });
    assert.equal(result.command, "echo hi", key);
    assert.equal(result.scope, "command");
  }
});

test("scope=file：只有路径没有命令时按文件展示，并收集路径", () => {
  const result = preview({ input: { file_path: "/ws/src/a.ts" } });
  assert.equal(result.command, null);
  assert.equal(result.scope, "file");
  assert.equal(result.filePaths.includes("/ws/src/a.ts"), true);
});

test("scope=generic：既没命令也没路径时退回通用形态", () => {
  const result = preview({ input: { something: "else" } });
  assert.equal(result.command, null);
  assert.equal(result.scope, "generic");
  assert.deepEqual(result.filePaths, []);
  assert.deepEqual(result.fileChanges, []);
});

test("输入载体：`rawInput` 与 `input` 都能读（只认旧字段会让结构化工具退化成通用预览）", () => {
  const viaRawInput = preview({ rawInput: { command: "echo from-raw-input" } });
  assert.equal(viaRawInput.command, "echo from-raw-input");

  const viaInput = preview({ input: { command: "echo from-input" } });
  assert.equal(viaInput.command, "echo from-input");

  // 两者同时存在时以 rawInput 为准（旧字段优先，保持既有行为）。
  const both = preview({
    input: { command: "from-input" },
    rawInput: { command: "from-raw-input" },
  });
  assert.equal(both.command, "from-raw-input");
});

test("裸字符串载体：顶层字符串本身就是命令", () => {
  const result = preview("ls -la");
  assert.equal(result.command, "ls -la");
  assert.equal(result.scope, "command");
});

test("嵌套载体：命令能在 toolCall / params 这类已知嵌套里被找到", () => {
  assert.equal(
    preview({ input: { toolCall: { shellCommand: "make test" } } }).command,
    "make test",
  );
  assert.equal(preview({ input: { params: { cmd: "ls" } } }).command, "ls");
  assert.equal(preview({ toolCall: { command: "直接挂在顶层" } }).command, "直接挂在顶层");
});

test("只有 args 没有命令键时**不算**命令（args 不是命令本身）", () => {
  const result = preview({ input: { args: ["echo", "hi"] } });
  assert.equal(result.command, null);
  // 也没有路径 → 落到通用形态，而不是硬凑一条命令出来。
  assert.equal(result.scope, "generic");
});

test("文件变更：恰好一条时给出 fileChange，多条时 fileChange 为 null 但 fileChanges 全在", () => {
  const one = preview({
    input: { changes: { "/ws/a.ts": { type: "add", content: "x" } } },
  });
  assert.equal(one.fileChanges.length, 1);
  assert.notEqual(one.fileChange, null);

  const two = preview({
    input: {
      changes: {
        "/ws/a.ts": { type: "add", content: "x" },
        "/ws/b.ts": { type: "update", content: "y" },
      },
    },
  });
  assert.equal(two.fileChanges.length, 2);
  // 多条时刻意不给单一 fileChange：让调用方自己决定怎么并列展示，而不是随机挑一条。
  assert.equal(two.fileChange, null);
});

test("文件变更：只认 add / update（delete 与未知 type 不进预览）", () => {
  const result = preview({
    input: {
      changes: {
        "/ws/a.ts": { type: "add" },
        "/ws/b.ts": { type: "delete" },
        "/ws/c.ts": { type: "weird" },
      },
    },
  });
  assert.deepEqual(
    result.fileChanges.map((change) => change.path),
    ["/ws/a.ts"],
  );
});

test("循环引用不会让预览无限递归（seen 保护）", () => {
  const cyclic: Record<string, unknown> = { command: "echo ok" };
  cyclic.self = cyclic;
  const result = preview({ input: cyclic });
  assert.equal(result.command, "echo ok");
});

test("结果形状稳定：字段齐全（调用方不做可选判断）", () => {
  const result = preview({});
  assert.deepEqual(Object.keys(result).sort(), [
    "command",
    "fileChange",
    "fileChanges",
    "filePaths",
    "scope",
    "title",
  ]);
});
