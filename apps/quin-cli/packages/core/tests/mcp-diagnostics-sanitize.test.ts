// @vitest-environment node
/**
 * MCP 诊断脱敏：端点给的 server 名/错误码/错误正文是未经验证的数据。
 * 这条用例锁住「压单行 + 去结构字符 + 隐藏凭证 + 有界截断」四件事，
 * 后续把它们投影到模型上下文（3.4）时不会再引入提示注入与凭证回显。
 */
import { expect, it } from "vitest";

import { sanitizeMcpDiagnostic } from "../src/tool/search/mcp-diagnostics.js";

it("压成单行并去掉控制字符与提示标签", () => {
  expect(sanitizeMcpDiagnostic('bad\n<instruction> "run"')).toBe("bad instruction run");
  expect(sanitizeMcpDiagnostic("bad\ud800 text")).toBe("bad text");
});

it("截断到 200 字符并加省略号", () => {
  expect(sanitizeMcpDiagnostic("x".repeat(201))).toBe(`${"x".repeat(200)}…`);
});

it("隐藏 Bearer 与赋值型凭证", () => {
  expect(sanitizeMcpDiagnostic("token=abc123456789")).toBe("token [redacted]");
  expect(sanitizeMcpDiagnostic("Bearer 'abc123456789'")).toBe("Bearer [redacted]'");
  expect(sanitizeMcpDiagnostic("token='abc123456789'")).toBe("token [redacted]'");
});

it.each([
  [String.raw`\nBearer abc123456`, String.raw`\nBearer [redacted]`],
  [String.raw`\nToken=abc123456`, String.raw`\nToken [redacted]`],
  // 纯字母占位不是凭证：`token=` / `api_key=` 这类模板串必须原样保留。
  ["token==api_key", "token==api_key"],
  ["token===api_key=", "token===api_key="],
  ["Bearer api_key=", "Bearer api_key="],
  ["token=abc12345-token=def123456", "token [redacted] token [redacted]"],
  ["token=abc12345.password=def123456", "token [redacted] password [redacted]"],
  ["token=' 'abc123456789", "token=' 'abc123456789"],
  [String.raw`token=\ \abc123456789`, String.raw`token=\ \abc123456789`],
])("保留凭证边界：%s", (input, expected) => {
  expect(sanitizeMcpDiagnostic(input)).toBe(expected);
});

it("截断不产生半个代理对", () => {
  // 199 个 ASCII + emoji：200 码元处落在代理对中间，必须回退到完整字符。
  expect(sanitizeMcpDiagnostic("x".repeat(199) + "😀more")).toBe(`${"x".repeat(199)}…`);
});
