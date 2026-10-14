import assert from "node:assert/strict";
import test from "node:test";
import {
  cssColorOrEmpty,
  cssIdentOrEmpty,
  cssVariableKeyOrEmpty,
  sanitizeSvgForInjection,
  type SvgSanitizer,
} from "../src/lib/sanitizeHtmlSinks.js";

/**
 * 三处 HTML 注入点的净化（PRD-Luan-Work.md FR-6.10）。
 *
 * 这里测的是**我们自己的纪律**，不是 DOMPurify 的能力（那是它的测试集该管的事）：
 *   ① SVG 走净化器，且配置里真的禁掉了脚本/事件/外部文档；
 *   ② **净化器不可用时返回空串**（fail closed）——重构中最容易被改成"没净化也照插"的一条；
 *   ③ 净化后为空时标记 `rejected`，让调用方能给提示而不是渲染一个空盒子；
 *   ④ CSS 值按白名单校验：`;` `}` `<` 这类能改结构的一律拒绝（`<style>` 里转义没有语义）。
 */

const fakeSanitizer = (
  impl: (dirty: string, config: Record<string, unknown>) => string,
): SvgSanitizer & { calls: Array<{ config: Record<string, unknown>; dirty: string }> } => {
  const calls: Array<{ config: Record<string, unknown>; dirty: string }> = [];
  return {
    calls,
    sanitize: (dirty, config) => {
      calls.push({ config, dirty });
      return impl(dirty, config);
    },
  };
};

test("SVG 过净化器：配置里禁掉脚本、外部文档与事件属性", () => {
  const sanitizer = fakeSanitizer(() => "<svg/>");
  const result = sanitizeSvgForInjection("<svg><script>alert(1)</script></svg>", sanitizer);

  assert.equal(result.svg, "<svg/>");
  assert.equal(result.rejected, false);
  const config = sanitizer.calls[0]?.config ?? {};
  assert.deepEqual(config.USE_PROFILES, { svg: true, svgFilters: true });
  for (const tag of ["script", "foreignObject", "iframe", "object", "embed", "style"]) {
    assert.ok(
      (config.FORBID_TAGS as string[]).includes(tag),
      `${tag} 必须在禁掉名单里`,
    );
  }
  assert.ok((config.FORBID_ATTR as string[]).includes("onload"));
  assert.equal(config.RETURN_TRUSTED_TYPE, false);
});

test("净化器不可用（没有 DOM）：返回空串，而不是未净化的内容", () => {
  const result = sanitizeSvgForInjection("<svg onload=alert(1)/>", undefined);
  assert.equal(result.svg, "");
  assert.equal(result.rejected, true, "被拒要有标记，调用方才能提示而不是显示空白");
});

test("净化后为空：标记 rejected（内容被整段拒掉）", () => {
  const sanitizer = fakeSanitizer(() => "   ");
  const result = sanitizeSvgForInjection("<svg><script/></svg>", sanitizer);
  assert.equal(result.svg, "");
  assert.equal(result.rejected, true);
});

test("空输入不算被拒：没有内容要渲染，也不该提示", () => {
  const sanitizer = fakeSanitizer(() => "");
  const result = sanitizeSvgForInjection("   ", sanitizer);
  assert.deepEqual(result, { rejected: false, svg: "" });
  assert.equal(sanitizer.calls.length, 0, "空输入不调用净化器");
});

test("CSS 颜色：接受受控写法，拒绝能改结构的值", () => {
  for (const value of ["#fff", "#ff8800", "#ff880080", "rgb(1, 2, 3)", "hsl(1 2% 3%)", "oklch(0.7 0.1 200)", "var(--chart-1)", "rebeccapurple", "transparent"]) {
    assert.equal(cssColorOrEmpty(value), value, `${value} 应当被接受`);
  }
  // 仓库里真实在用的写法（chart config 里就是这些）：必须原样通过，否则是"净化顺手改坏了功能"。
  for (const value of ["var(--color-usage-chart-1)", "var(--color-usage-chart-5)", "currentcolor"]) {
    assert.equal(cssColorOrEmpty(value), value, `${value} 应当被接受`);
  }
  // 函数式颜色里嵌一层 var()：允许（常见写法），但别的括号形态仍被拒。
  assert.equal(cssColorOrEmpty("hsl(var(--chart-1) / 50%)"), "hsl(var(--chart-1) / 50%)");
  assert.equal(cssColorOrEmpty("rgb(var(--a) var(--b))"), "");
  for (const value of [
    "red; } body { display:none",
    "red</style><script>alert(1)</script>",
    "url(javascript:alert(1))",
    'red"',
    "red\\}",
    "expression(alert(1))",
  ]) {
    assert.equal(cssColorOrEmpty(value), "", `${value} 必须被拒绝`);
  }
});

test("CSS 标识符与变量键：只允许标识符字符", () => {
  assert.equal(cssIdentOrEmpty("chart-abc_1"), "chart-abc_1");
  assert.equal(cssIdentOrEmpty("a b"), "");
  assert.equal(cssIdentOrEmpty("a] }"), "");
  assert.equal(cssVariableKeyOrEmpty("chart1"), "chart1");
  assert.equal(cssVariableKeyOrEmpty("a: {"), "");
});

test("超长值被拒：长度上限也算白名单的一部分", () => {
  assert.equal(cssIdentOrEmpty("a".repeat(65)), "");
  assert.equal(cssColorOrEmpty("#".concat("a".repeat(64))), "");
});
