import assert from "node:assert/strict";
import test from "node:test";
import { normalizeBrowserUrl } from "../src/embeddedBrowserHelpers.js";

/**
 * 地址栏归一化对**已知非 Web 协议**的拒绝（安全/正确性边界）。
 *
 * 旧判据是"冒号后面像不像端口"，而 `javascript:1234` 与 `example.com:443` 形状完全一样，
 * 于是前者被当成"主机 javascript + 端口 1234"补成 `http://javascript:1234` 放行。
 * 现在改成显式列出非 Web 协议。这里把两个方向都钉住：
 * ① 危险/非 Web 协议要被拒；② 合法的主机:端口不能被误伤。
 */

test("已知非 Web 协议一律拒绝（含冒号后跟数字这种旧判据会放行的形状）", () => {
  for (const input of [
    "javascript:1234",
    "javascript:alert(1)",
    "vbscript:99",
    "mailto:1234",
    "tel:10086",
    "chrome:1234",
    "view-source:1",
    "ws:1",
  ]) {
    assert.equal(normalizeBrowserUrl(input), null, input);
  }
});

test("合法的主机:端口不被误伤（它们与上一条形状相同，区别在协议名）", () => {
  assert.equal(normalizeBrowserUrl("example.com:443"), "https://example.com:443");
  assert.equal(normalizeBrowserUrl("localhost:5173"), "http://localhost:5173");
  assert.equal(normalizeBrowserUrl("127.0.0.1:8080"), "http://127.0.0.1:8080");
});

test("内置浏览器白名单内的协议仍然放行（about / data / file 是刻意允许的内联内容）", () => {
  assert.equal(normalizeBrowserUrl("about:blank"), "about:blank");
  assert.equal(normalizeBrowserUrl("data:text/html,x"), "data:text/html,x");
});

test("未知 scheme 形状且冒号后不像端口的输入仍被拒（交给 URL 解析判定）", () => {
  assert.equal(normalizeBrowserUrl("foo:bar"), null);
});

test("已知边界：带凭据的主机名当前仍被拒（记录现状，非修复目标）", () => {
  // `user:pass@example.com` 会被当成"未知协议 user:"。修它需要再加一条"冒号后含 @"的启发式，
  // 而现在没有——这里如实钉住现状，避免以后误以为它已经能用。
  assert.equal(normalizeBrowserUrl("user:pass@example.com"), null);
  // 但显式带协议时完全正常（这是真实可用的写法）。
  assert.equal(
    normalizeBrowserUrl("https://user:pass@example.com"),
    "https://user:pass@example.com",
  );
});
