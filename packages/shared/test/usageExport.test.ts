import assert from "node:assert/strict";
import test from "node:test";
import {
  escapeUsageCsvCell,
  serializeUsageMediaExport,
  serializeUsageExport,
  toUsageCsv,
  toUsageJson,
  toUsageMediaCsv,
  USAGE_EXPORT_COLUMNS,
  USAGE_MEDIA_EXPORT_COLUMNS,
  type UsageExportRow,
} from "../src/usage-export.js";

/**
 * 成本明细导出（PRD-Luan-Work.md FR-10.11）。
 *
 * 这份文件会被用户拿去记账，所以三条口径必须钉死：
 *   ① **未知是空单元格，不是 0**（写 0 会被 Excel 加进合计——FR-10.10 要防的正是这个）；
 *   ② 金额按原始精确值写，不做本地化；
 *   ③ CSV 用 RFC 4180（含逗号/引号/换行的字段加引号并把引号翻倍，行尾 CRLF）。
 */

const row = (overrides: Partial<UsageExportRow> = {}): UsageExportRow => ({
  cacheCreationInputTokens: 0,
  cacheReadInputTokens: 0,
  costCacheRead: null,
  costCacheWrite: null,
  costInput: 0.000123,
  costOutput: null,
  costTotal: null,
  currency: null,
  durationMs: 1234,
  id: "usage-1",
  inputTokens: 1000,
  modelId: "model-1",
  outputTokens: 200,
  providerId: "provider-1",
  querySource: "main",
  reasoningTokens: 0,
  sessionId: "session-1",
  startedAt: 1_700_000_000_000,
  status: "completed",
  timeToFirstTokenMs: 420,
  turnId: "turn-1",
  ...overrides,
});

test("表头就是列清单本身（顺序稳定，加列不会悄悄改变已有列的位置）", () => {
  const csv = toUsageCsv([]);
  assert.equal(csv, `${USAGE_EXPORT_COLUMNS.join(",")}\r\n`);
});

test("未知写空单元格、免费写 0：两者在文件里一眼能分开", () => {
  const csv = toUsageCsv([
    row({ costInput: 0, costTotal: 0 }),
    row({ costInput: null, costTotal: null }),
  ]);
  const lines = csv.trimEnd().split("\r\n");
  const [header, known, unknown] = lines;

  const columns = (header ?? "").split(",");
  const idxTotal = columns.indexOf("costTotal");
  assert.equal((known ?? "").split(",")[idxTotal], "0", "免费是 0，必须写出来");
  assert.equal((unknown ?? "").split(",")[idxTotal], "", "未知必须留空，不能写 0");
});

test("金额按原始精确值写（不做本地化、不四舍五入）", () => {
  const csv = toUsageCsv([row({ costInput: 0.000123, costOutput: 1.5 })]);
  assert.match(csv, /0\.000123/u);
  assert.match(csv, /,1\.5,/u);
});

test("CSV 转义：逗号、引号、换行都必须被包住并翻倍", () => {
  assert.equal(escapeUsageCsvCell("plain"), "plain");
  assert.equal(escapeUsageCsvCell("a,b"), '"a,b"');
  assert.equal(escapeUsageCsvCell('say "hi"'), '"say ""hi"""');
  assert.equal(escapeUsageCsvCell("line\nbreak"), '"line\nbreak"');
  assert.equal(escapeUsageCsvCell("cr\rlf"), '"cr\rlf"');

  const csv = toUsageCsv([row({ modelId: 'weird,"model"', providerId: "p,q" })]);
  assert.match(csv, /"weird,""model"""/u);
  assert.match(csv, /"p,q"/u);
});

test("JSON 形态自带列清单（读的人不必猜列名，加列也不破坏解析）", () => {
  const parsed = JSON.parse(toUsageJson([row()])) as {
    columns: readonly string[];
    rows: UsageExportRow[];
  };
  assert.deepEqual(parsed.columns, [...USAGE_EXPORT_COLUMNS]);
  assert.equal(parsed.rows[0]?.modelId, "model-1");
  // null 在 JSON 里保持 null（不变成 0，也不变成空串）。
  assert.equal(parsed.rows[0]?.costTotal, null);
});

test("serializeUsageExport：两种格式各走各的，不共享半份实现", () => {
  assert.equal(serializeUsageExport([row()], "csv"), toUsageCsv([row()]));
  assert.equal(serializeUsageExport([row()], "json"), toUsageJson([row()]));
});

test("媒体明细：单位随行导出（张/秒/分钟），未计价留空（FR-10.12）", () => {
  const csv = toUsageMediaCsv([
    {
      capability: "image",
      costAmount: 0.08,
      durationMs: 1200,
      id: "t1",
      quantity: 2,
      sessionId: "s1",
      startedAt: 1,
      status: "completed",
      toolCallId: "call-1",
      toolName: "generate_image",
      turnId: null,
      unit: "image",
    },
    {
      capability: "video",
      costAmount: null,
      durationMs: null,
      id: "t2",
      quantity: 5,
      sessionId: "s1",
      startedAt: 2,
      status: "completed",
      toolCallId: "call-2",
      toolName: "generate_video",
      turnId: null,
      unit: "second",
    },
  ]);
  const lines = csv.trimEnd().split("\r\n");
  const header = (lines[0] ?? "").split(",");
  const idxCost = header.indexOf("costAmount");
  const idxUnit = header.indexOf("unit");

  assert.equal((lines[1] ?? "").split(",")[idxUnit], "image");
  assert.equal((lines[1] ?? "").split(",")[idxCost], "0.08");
  assert.equal((lines[2] ?? "").split(",")[idxUnit], "second");
  assert.equal((lines[2] ?? "").split(",")[idxCost], "", "未计价留空，不写 0");

  // 媒体列清单与文本列清单**不是同一份**：单位不同的数字不该出现在同一张表里。
  assert.notDeepEqual([...USAGE_MEDIA_EXPORT_COLUMNS], [...USAGE_EXPORT_COLUMNS]);
  assert.ok(!USAGE_MEDIA_EXPORT_COLUMNS.includes("costTotal" as never));
  assert.ok(USAGE_MEDIA_EXPORT_COLUMNS.includes("quantity"));
  assert.equal(serializeUsageMediaExport([], "json").startsWith('{\n  "columns"'), true);
});
