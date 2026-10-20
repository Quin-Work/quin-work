import assert from "node:assert/strict";
import test from "node:test";
import {
  buildAppContentSecurityPolicy,
  cspHeaderName,
  resolveCspEnforcement,
  resolveCspMode,
} from "../src/csp.js";

/**
 * CSP 策略（PRD-Quin-Work.md FR-6.11）。
 *
 * 三处（Electron renderer / Web dev / 自托管 server）共用这一份文本，
 * 所以这里要钉住的是"哪些指令必须有、dev 与 prod 差在哪、默认是不是 report-only"——
 * 这些都是 enforce 之后一出问题就白屏的地方。
 */

function parsePolicy(policy: string): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  for (const part of policy.split(";")) {
    const [name, ...values] = part.trim().split(/\s+/u);
    if (name) result[name] = values;
  }
  return result;
}

test("默认是 report-only；只有显式 QUIN_CSP_MODE=enforce 才收紧", () => {
  assert.equal(resolveCspEnforcement(undefined), "report-only");
  assert.equal(resolveCspEnforcement({}), "report-only");
  assert.equal(resolveCspEnforcement({ QUIN_CSP_MODE: "observe" }), "report-only");
  assert.equal(resolveCspEnforcement({ QUIN_CSP_MODE: " enforce " }), "enforce");

  assert.equal(cspHeaderName("report-only"), "Content-Security-Policy-Report-Only");
  assert.equal(cspHeaderName("enforce"), "Content-Security-Policy");
});

test("必守指令：默认只信自己、不嵌帧、禁对象、禁 base 改写", () => {
  const policy = parsePolicy(
    buildAppContentSecurityPolicy({ enforcement: "report-only", mode: "production" }),
  );

  assert.deepEqual(policy["default-src"], ["'self'"]);
  assert.deepEqual(policy["object-src"], ["'none'"]);
  assert.deepEqual(policy["base-uri"], ["'self'"]);
  assert.deepEqual(policy["form-action"], ["'self'"]);
  assert.deepEqual(policy["frame-ancestors"], ["'none'"]);
  // HTML 产物走沙箱 iframe（FR-6.15）：只放开同源与 blob。
  assert.deepEqual(policy["frame-src"], ["'self'", "blob:"]);
});

test("生产环境脚本只允许同源；开发环境为 Vite 与 HMR 放宽", () => {
  const prod = parsePolicy(
    buildAppContentSecurityPolicy({ enforcement: "enforce", mode: "production" }),
  );
  assert.deepEqual(prod["script-src"], ["'self'"]);

  const dev = parsePolicy(
    buildAppContentSecurityPolicy({ enforcement: "report-only", mode: "development" }),
  );
  assert.ok(dev["script-src"]?.includes("'unsafe-inline'"));
  assert.ok(dev["script-src"]?.includes("'unsafe-eval'"));
});

test("开发环境的 connect-src 允许本地端口与 websocket（否则 HMR 连不上）", () => {
  const dev = parsePolicy(
    buildAppContentSecurityPolicy({ enforcement: "report-only", mode: "development" }),
  );
  assert.ok(dev["connect-src"]?.includes("ws:"));
  assert.ok(dev["connect-src"]?.includes("http://localhost:*"));
});

test("生产环境 connect-src 允许远端 workspace（用户自填地址）——这条是刻意的宽松", () => {
  const prod = parsePolicy(
    buildAppContentSecurityPolicy({ enforcement: "enforce", mode: "production" }),
  );
  assert.ok(prod["connect-src"]?.includes("https:"));
  assert.ok(prod["connect-src"]?.includes("wss:"));
  // 内联样式在这一刀保留（Tailwind/xyflow/组件内联样式都依赖它）。
  assert.ok(prod["style-src"]?.includes("'unsafe-inline'"));
});

test("quin-media: 自定义协议在 img/media/connect 中放行（生产与开发均生效）", () => {
  const prod = parsePolicy(
    buildAppContentSecurityPolicy({ enforcement: "enforce", mode: "production" }),
  );
  assert.ok(prod["img-src"]?.includes("quin-media:"));
  assert.ok(prod["media-src"]?.includes("quin-media:"));
  assert.ok(prod["connect-src"]?.includes("quin-media:"));

  const dev = parsePolicy(
    buildAppContentSecurityPolicy({ enforcement: "report-only", mode: "development" }),
  );
  assert.ok(dev["img-src"]?.includes("quin-media:"));
  assert.ok(dev["media-src"]?.includes("quin-media:"));
  assert.ok(dev["connect-src"]?.includes("quin-media:"));
});

test("mode 由运行环境判定：dev 走开发策略、打包走生产策略", () => {
  assert.equal(resolveCspMode({ isDevelopment: true }), "development");
  assert.equal(resolveCspMode({ isDevelopment: false }), "production");
});
