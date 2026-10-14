import assert from "node:assert/strict";
import test from "node:test";
import {
  LUAN_ACTIVE_STREAMING_TOOL_INPUT_EAGER_DELTA_COUNT,
  LUAN_ACTIVE_STREAMING_TOOL_INPUT_PREVIEW_MIN_INTERVAL_MS,
  LUAN_ACTIVE_STREAMING_TOOL_INPUT_PREVIEW_MIN_RAW_GROWTH,
  LUAN_ACTIVE_STREAMING_TOOL_INPUT_TIME_BUDGET_MAX_RAW_INPUT,
  LUAN_FILE_STREAMING_TOOL_INPUT_PREVIEW_MIN_INTERVAL_MS,
  appendLuanStreamingToolInputDelta,
  buildLuanStreamingToolInputPreview,
  isLuanFileStreamingToolInputPreviewTool,
  markLuanStreamingToolInputPreviewMaterialized,
  shouldMaterializeLuanStreamingToolInputPreview,
  type LuanStreamingToolInputState,
} from "../src/streaming-tool-input-preview.js";

/**
 * 工具参数流式预览：累计半截 JSON → 投影出可显示的 input → 决定何时真正物化。
 *
 * 三个函数构成一条链：`appendLuanStreamingToolInputDelta` 负责累加，`buildLuanStreamingToolInputPreview`
 * 负责「完整的按 JSON 解析、没写完的按字符串字段尽力预览」，`shouldMaterialize...` 负责节流。
 * 节流判定除「`now` 缺省取 `Date.now()`」外没有隐藏状态，所以时间边界可以精确钉住，不依赖真实时钟。
 */

const BACKSLASH = "\\";

function state(overrides: Partial<LuanStreamingToolInputState> = {}): LuanStreamingToolInputState {
  return { rawInput: "", ...overrides };
}

test("常量契约：eager 阈值、两个时间窗与 8KB 增长/总长阈值", () => {
  // 这些常量是对外导出的节流契约，取值本身就是行为，不是实现细节。
  assert.equal(LUAN_ACTIVE_STREAMING_TOOL_INPUT_EAGER_DELTA_COUNT, 1);
  assert.equal(LUAN_ACTIVE_STREAMING_TOOL_INPUT_PREVIEW_MIN_INTERVAL_MS, 750);
  assert.equal(LUAN_ACTIVE_STREAMING_TOOL_INPUT_PREVIEW_MIN_RAW_GROWTH, 8 * 1024);
  assert.equal(LUAN_FILE_STREAMING_TOOL_INPUT_PREVIEW_MIN_INTERVAL_MS, 1_000);
  // 时间预算上限直接复用增长阈值：两条分支共用同一根「小输入」分界线。
  assert.equal(
    LUAN_ACTIVE_STREAMING_TOOL_INPUT_TIME_BUDGET_MAX_RAW_INPUT,
    LUAN_ACTIVE_STREAMING_TOOL_INPUT_PREVIEW_MIN_RAW_GROWTH,
  );
});

test("appendLuanStreamingToolInputDelta：累加计数与原文，并保留节流元数据", () => {
  // 无 state 时按空状态起算，且第一次 delta 就计为 1（eager 窗口依赖这个语义）。
  assert.deepEqual(appendLuanStreamingToolInputDelta(undefined, "abc"), {
    deltaCount: 1,
    rawInput: "abc",
  });
  assert.deepEqual(appendLuanStreamingToolInputDelta(undefined, ""), {
    deltaCount: 1,
    rawInput: "",
  });

  const previous = state({
    deltaCount: 5,
    lastPreviewAt: 42,
    lastPreviewRawInputLength: 3,
    rawInput: "a",
  });
  const next = appendLuanStreamingToolInputDelta(previous, "b");
  assert.deepEqual(next, {
    deltaCount: 6,
    lastPreviewAt: 42,
    lastPreviewRawInputLength: 3,
    rawInput: "ab",
  });
  // 纯函数：不改动传入的 state。
  assert.deepEqual(previous, {
    deltaCount: 5,
    lastPreviewAt: 42,
    lastPreviewRawInputLength: 3,
    rawInput: "a",
  });
});

test("buildLuanStreamingToolInputPreview：合法 JSON 判定 complete，标量同样成立", () => {
  const object = buildLuanStreamingToolInputPreview('{"file_path":"a.ts"}');
  assert.equal(object.complete, true);
  assert.deepEqual(object.input, { file_path: "a.ts" });
  assert.equal(object.rawInput, '{"file_path":"a.ts"}');

  // 顶层标量也是合法 JSON，不会因为「不像工具参数」被降级成半截预览。
  const scalar = buildLuanStreamingToolInputPreview("123");
  assert.equal(scalar.complete, true);
  assert.equal(scalar.input, 123);

  const nullLiteral = buildLuanStreamingToolInputPreview("null");
  assert.equal(nullLiteral.complete, true);
  assert.equal(nullLiteral.input, null);

  const array = buildLuanStreamingToolInputPreview("[]");
  assert.equal(array.complete, true);
  assert.deepEqual(array.input, []);
});

test("completeInput 优先于 rawInput：null 属于「已提供」，undefined 才是「没提供」", () => {
  // 基准：显式传入的完成态被原样采纳，不再解析原文。
  const provided = buildLuanStreamingToolInputPreview('{"file_path":"a.ts"}', {
    file_path: "b.ts",
  });
  assert.equal(provided.complete, true);
  assert.deepEqual(provided.input, { file_path: "b.ts" });

  // 判据是 `!== undefined`，所以 null 被当作真实取值：原文合法也不会被解析。
  const nullInput = buildLuanStreamingToolInputPreview('{"file_path":"a.ts"}', null);
  assert.equal(nullInput.complete, true);
  assert.equal(nullInput.input, null);

  // undefined 走回解析路径；此时原文不可解析，于是落到半截预览。
  const undefinedInput = buildLuanStreamingToolInputPreview('{"file_path":"a.ts"', undefined);
  assert.equal(undefinedInput.complete, false);
  assert.deepEqual(undefinedInput.input, { file_path: "a.ts" });
});

test("半截 JSON：已闭合字段取完整值，未闭合字段一直读到流末尾", () => {
  const result = buildLuanStreamingToolInputPreview('{"file_path":"src/a.ts","content":"hello wor');
  assert.equal(result.complete, false);
  assert.deepEqual(result.input, { file_path: "src/a.ts", content: "hello wor" });
  // 原文在任何分支都原样回带，供 UI 显示原始流。
  assert.equal(result.rawInput, '{"file_path":"src/a.ts","content":"hello wor');
});

test("半截预览只认字符串字段：数字字段与未知字段都不进 input", () => {
  // 基准：同一形状里字符串字段能被预览（证明负例失败的原因是「非字符串」，不是「形状不对」）。
  const stringsOnly = buildLuanStreamingToolInputPreview('{"count":5,"command":"ls -la');
  assert.equal(stringsOnly.complete, false);
  assert.deepEqual(stringsOnly.input, { command: "ls -la" });

  // 负例：字段值不是字符串时正则不匹配；未登记的键即使写成字符串也不进预览。
  const numbersOnly = buildLuanStreamingToolInputPreview('{"count":5,"unknown_key":"zzz');
  assert.equal(numbersOnly.complete, false);
  assert.deepEqual(numbersOnly.input, {});
});

test("半截预览保留闭引号之后的转义：引号与换行解码成真实字符", () => {
  const withQuote = buildLuanStreamingToolInputPreview('{"command":"echo \\"hi');
  assert.equal(withQuote.complete, false);
  assert.deepEqual(withQuote.input, { command: 'echo "hi' });

  // JSON 里的 `\n` 是两个字符，预览阶段就该还原成换行，而不是留字面量。
  const withNewline = buildLuanStreamingToolInputPreview('{"content":"a\\nb');
  assert.deepEqual(withNewline.input, { content: "a\nb" });
});

test("半截预览裁掉流末尾的悬空转义，且不抛异常", () => {
  // `\u00` 是流边界切开的半个 unicode 转义：裁掉比抛错或留字面量更合理。
  assert.deepEqual(buildLuanStreamingToolInputPreview('{"command":"abc\\u00').input, {
    command: "abc",
  });

  // 单个反斜杠是「还没转义完」的半个转义，会被整段裁掉（不保留字面量反斜杠）。
  const danglingBackslash = buildLuanStreamingToolInputPreview('{"command":"tail' + BACKSLASH);
  assert.deepEqual(danglingBackslash.input, { command: "tail" });

  // 与之相对：JSON 里成对的反斜杠是**已完成的转义**，裁掉尾巴后仍保留一个反斜杠。
  const pairedBackslash = buildLuanStreamingToolInputPreview(
    '{"command":"tail' + BACKSLASH + BACKSLASH,
  );
  assert.deepEqual(pairedBackslash.input, { command: "tail" + BACKSLASH });

  // 真实换行（未转义）不会让解码失败后丢内容。
  const literalNewline = buildLuanStreamingToolInputPreview('{"command":"line1\nline2');
  assert.deepEqual(literalNewline.input, { command: "line1\nline2" });
});

test("空输入没有可预览字段：complete=false 且 input 是空对象而不是 null", () => {
  const empty = buildLuanStreamingToolInputPreview("");
  assert.equal(empty.complete, false);
  assert.deepEqual(empty.input, {});
  assert.equal(empty.rawInput, "");

  const whitespace = buildLuanStreamingToolInputPreview("   ");
  assert.equal(whitespace.complete, false);
  assert.deepEqual(whitespace.input, {});
});

test("shouldMaterialize：background-summary 模式一律不物化", () => {
  const busy = state({
    deltaCount: 99,
    lastPreviewAt: 1,
    lastPreviewRawInputLength: 0,
    rawInput: "x".repeat(100_000),
  });
  // 增长与时间都远超阈值，仍然被 mode 短路——这是后台摘要相对 active 的唯一差别。
  assert.equal(
    shouldMaterializeLuanStreamingToolInputPreview(busy, {
      mode: "background-summary",
      now: 1_000_000,
      toolName: "Write",
    }),
    false,
  );
  // 基准：同一份 state 在 active 模式下会被物化。
  assert.equal(
    shouldMaterializeLuanStreamingToolInputPreview(busy, { mode: "active-live", now: 1_000_000 }),
    true,
  );
});

test("shouldMaterialize：eager 窗口内前两个 delta 无条件物化", () => {
  const recent = { lastPreviewAt: 10_000, lastPreviewRawInputLength: 0 };
  // deltaCount 缺省视为 0，同样落在 eager 窗口内。
  assert.equal(
    shouldMaterializeLuanStreamingToolInputPreview(state(recent), { now: 10_000 }),
    true,
  );
  assert.equal(
    shouldMaterializeLuanStreamingToolInputPreview(state({ ...recent, deltaCount: 1 }), {
      now: 10_000,
      toolName: "Write",
    }),
    true,
  );
  // deltaCount 2 起才进入节流判断（此处时间未到、增长为 0）。
  assert.equal(
    shouldMaterializeLuanStreamingToolInputPreview(state({ ...recent, deltaCount: 2 }), {
      now: 10_000,
      toolName: "Write",
    }),
    false,
  );
});

test("shouldMaterialize：非文件工具的 raw growth 达 8KB 直接放行，差 1 字节则被抑制", () => {
  const options = { now: 5_000, toolName: "Bash" };
  // 基准：gap 正好等于阈值即放行（>= 语义）。
  assert.equal(
    shouldMaterializeLuanStreamingToolInputPreview(
      state({
        deltaCount: 3,
        lastPreviewAt: 5_000,
        lastPreviewRawInputLength: 1,
        rawInput: "x".repeat(8_193),
      }),
      options,
    ),
    true,
  );
  // 边界：8191 < 8192，且时间窗未到，于是抑制。
  assert.equal(
    shouldMaterializeLuanStreamingToolInputPreview(
      state({
        deltaCount: 3,
        lastPreviewAt: 5_000,
        lastPreviewRawInputLength: 1,
        rawInput: "x".repeat(8_192),
      }),
      options,
    ),
    false,
  );
});

test("shouldMaterialize：非文件工具的按时间放行受 8KB 总长上限约束", () => {
  const count = 3;
  // 落在时间窗上（>=750ms）且总长不超过上限 → 放行。
  assert.equal(
    shouldMaterializeLuanStreamingToolInputPreview(
      state({
        deltaCount: count,
        lastPreviewAt: 0,
        lastPreviewRawInputLength: 8_192,
        rawInput: "x".repeat(8_192),
      }),
      { now: 750 },
    ),
    true,
  );
  // 差 1ms → 抑制。
  assert.equal(
    shouldMaterializeLuanStreamingToolInputPreview(
      state({
        deltaCount: count,
        lastPreviewAt: 0,
        lastPreviewRawInputLength: 8_192,
        rawInput: "x".repeat(8_192),
      }),
      { now: 749 },
    ),
    false,
  );
  // 时间够但原文超过上限 → 抑制（否则大输入会每个时间窗都整体重解析）。
  assert.equal(
    shouldMaterializeLuanStreamingToolInputPreview(
      state({
        deltaCount: count,
        lastPreviewAt: 0,
        lastPreviewRawInputLength: 8_193,
        rawInput: "x".repeat(8_193),
      }),
      { now: 750 },
    ),
    false,
  );
});

test("shouldMaterialize：Write/Edit 走 1 秒窗口，忽略增长与总长上限", () => {
  const huge = state({
    deltaCount: 9,
    lastPreviewAt: 1_000,
    lastPreviewRawInputLength: 0,
    rawInput: "x".repeat(50_000),
  });
  // 增长远超 8KB、总长远超上限，但文件工具只看时间：999ms → 抑制。
  assert.equal(
    shouldMaterializeLuanStreamingToolInputPreview(huge, { now: 1_999, toolName: "Write" }),
    false,
  );
  assert.equal(
    shouldMaterializeLuanStreamingToolInputPreview(huge, { now: 2_000, toolName: "Edit" }),
    true,
  );

  // 反向：1 秒到点后即使零增长、输入极短也放行（与 active 分支的 8KB 上限不同）。
  const short = state({
    deltaCount: 9,
    lastPreviewAt: 1_000,
    lastPreviewRawInputLength: 4,
    rawInput: "abcd",
  });
  assert.equal(
    shouldMaterializeLuanStreamingToolInputPreview(short, { now: 2_000, toolName: "  edit " }),
    true,
  );

  // 工具名归一化只做 trim + 小写，不做前缀匹配：`write_file` 仍走 active 分支，
  // 于是同一个 999ms 时刻，8KB 以上的增长反而把它放行。
  assert.equal(
    shouldMaterializeLuanStreamingToolInputPreview(huge, { now: 1_999, toolName: "write_file" }),
    true,
  );
});

test("isLuanFileStreamingToolInputPreviewTool：仅 Write/Edit，忽略大小写与空白", () => {
  assert.equal(isLuanFileStreamingToolInputPreviewTool("Write"), true);
  assert.equal(isLuanFileStreamingToolInputPreviewTool("EDIT"), true);
  assert.equal(isLuanFileStreamingToolInputPreviewTool("  edit\t"), true);
  assert.equal(isLuanFileStreamingToolInputPreviewTool("write_file"), false);
  assert.equal(isLuanFileStreamingToolInputPreviewTool("Read"), false);
  assert.equal(isLuanFileStreamingToolInputPreviewTool(""), false);
  assert.equal(isLuanFileStreamingToolInputPreviewTool(undefined), false);
});

test("markLuanStreamingToolInputPreviewMaterialized：就地写回时间与当前原文长度", () => {
  const target = state({ deltaCount: 4, rawInput: "abcdef" });
  assert.equal(markLuanStreamingToolInputPreviewMaterialized(target, 12_345), undefined);
  assert.deepEqual(target, {
    deltaCount: 4,
    lastPreviewAt: 12_345,
    lastPreviewRawInputLength: 6,
    rawInput: "abcdef",
  });

  // 缺省 now 取当前时间；同一时刻的后续 delta 会被节流压住。
  const now = state({ deltaCount: 4, rawInput: "abcdef" });
  const before = Date.now();
  markLuanStreamingToolInputPreviewMaterialized(now);
  const after = Date.now();
  assert.ok(now.lastPreviewAt !== undefined);
  assert.ok(now.lastPreviewAt >= before && now.lastPreviewAt <= after);
  assert.equal(shouldMaterializeLuanStreamingToolInputPreview(now, { toolName: "Write" }), false);
});

test("串流主路径：累加 chunk → 预览出半截字段 → 标记后立刻到来的 chunk 被节流", () => {
  let current: LuanStreamingToolInputState | undefined;
  current = appendLuanStreamingToolInputDelta(current, '{"file_path":"src/index.ts",');
  current = appendLuanStreamingToolInputDelta(current, '"content":"export const a = 1;\\n');

  // deltaCount 已到 2，出了 eager 窗口；但这份 state 从未物化过（lastPreviewAt 缺省为 0），
  // Write 的 1 秒窗口因此成立，仍然物化。
  assert.equal(current.deltaCount, 2);
  assert.equal(current.lastPreviewAt, undefined);
  assert.equal(
    shouldMaterializeLuanStreamingToolInputPreview(current, { now: 10_000, toolName: "Write" }),
    true,
  );

  const preview = buildLuanStreamingToolInputPreview(current.rawInput);
  assert.equal(preview.complete, false);
  assert.deepEqual(preview.input, {
    file_path: "src/index.ts",
    content: "export const a = 1;\n",
  });

  markLuanStreamingToolInputPreviewMaterialized(current, 10_000);
  assert.equal(current.lastPreviewRawInputLength, current.rawInput.length);

  // 这一 chunk 先把 content 的引号收上，再写下一个字段；此时对象仍未闭合。
  current = appendLuanStreamingToolInputDelta(current, '","old_string":"a"');
  // Write 的 1 秒窗口内的第三个 delta 被压住；到点后放行。
  assert.equal(
    shouldMaterializeLuanStreamingToolInputPreview(current, { now: 10_500, toolName: "Write" }),
    false,
  );
  assert.equal(
    shouldMaterializeLuanStreamingToolInputPreview(current, { now: 11_000, toolName: "Write" }),
    true,
  );

  // 尚未闭合：预览已经把三个字段都扫出来，但 complete 仍为 false。
  const stillPartial = buildLuanStreamingToolInputPreview(current.rawInput);
  assert.equal(stillPartial.complete, false);
  assert.deepEqual(stillPartial.input, {
    file_path: "src/index.ts",
    content: "export const a = 1;\n",
    old_string: "a",
  });

  // 补上右括号后成为合法 JSON，complete 翻转为 true，input 换成解析结果。
  const completed = buildLuanStreamingToolInputPreview(current.rawInput + "}");
  assert.equal(completed.complete, true);
  assert.deepEqual(completed.input, {
    file_path: "src/index.ts",
    content: "export const a = 1;\n",
    old_string: "a",
  });
});
