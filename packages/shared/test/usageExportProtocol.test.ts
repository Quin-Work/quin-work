import assert from "node:assert/strict";
import test from "node:test";
import {
  USAGE_EXPORT_CONTENT_MAX_BYTES,
  USAGE_EXPORT_UI_MAX_ROWS,
  v4UsageExportParamsSchema,
  v4UsageExportResultSchema,
} from "../src/quin-protocol-v4/transport.js";

/**
 * 成本明细导出的线上契约（PRD-Quin-Work.md FR-10.11）。
 *
 * 唯一的取舍点在**上限由谁定**：协议单帧 1 MiB，所以界面路径的行数与内容长度
 * 都必须有界，而且**不接受调用方放大**——一个放大请求应当被 schema 直接拒掉，
 * 而不是等传输层在几 MB 之后报一个看不懂的错。
 */

test("入参：格式二选一，窗口可选，行数上限写死在服务端", () => {
  assert.equal(v4UsageExportParamsSchema.safeParse({ format: "csv" }).success, true);
  assert.equal(
    v4UsageExportParamsSchema.safeParse({ format: "json", since: 1, until: 2 }).success,
    true,
  );
  assert.equal(
    v4UsageExportParamsSchema.safeParse({ format: "csv", limit: USAGE_EXPORT_UI_MAX_ROWS }).success,
    true,
  );
  // 放大请求：拒（不能让一次导出把单帧上限顶爆）。
  assert.equal(
    v4UsageExportParamsSchema.safeParse({ format: "csv", limit: USAGE_EXPORT_UI_MAX_ROWS + 1 })
      .success,
    false,
  );
  assert.equal(v4UsageExportParamsSchema.safeParse({ format: "xlsx" }).success, false);
  assert.equal(v4UsageExportParamsSchema.safeParse({ format: "csv", extra: 1 }).success, false);
});

test("结果：内容长度有界，五个字段一个都不能少", () => {
  const full = {
    content: "a,b\r\n1,2\r\n",
    format: "csv",
    kind: "text",
    rowCount: 1,
    truncated: false,
  };
  assert.deepEqual(v4UsageExportResultSchema.parse(full), full);

  assert.equal(
    v4UsageExportResultSchema.safeParse({
      ...full,
      content: "x".repeat(USAGE_EXPORT_CONTENT_MAX_BYTES + 1),
    }).success,
    false,
  );
  for (const key of ["content", "format", "kind", "rowCount", "truncated"] as const) {
    const partial: Record<string, unknown> = { ...full };
    delete partial[key];
    assert.equal(
      v4UsageExportResultSchema.safeParse(partial).success,
      false,
      `缺少 ${key} 时应解析失败`,
    );
  }
});

test("空账本也要能导出：只有表头、0 行、未截断", () => {
  assert.equal(
    v4UsageExportResultSchema.safeParse({
      content: "id,providerId\r\n",
      format: "csv",
      kind: "text",
      rowCount: 0,
      truncated: false,
    }).success,
    true,
  );
});
