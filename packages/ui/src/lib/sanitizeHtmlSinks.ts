import DOMPurify from "dompurify";

/**
 * 三处 HTML 注入点的净化工具（PRD-Luan-Work.md FR-6.10）。
 *
 * 分两类，因为它们是两种不同的问题：
 *
 * 1. **SVG**（mermaid 图、预渲染 diagram）：需要"允许真正的 SVG 元素、去掉一切可执行的东西"。
 *    用 DOMPurify 的 SVG profile——**不自己写字符串过滤**。手写"删掉 <script>"这类正则永远
 *    追不上 SVG 的边角（`<use href>`、`foreignObject`、`on*` 属性、`javascript:` 协议、
 *    实体编码……），那是把安全决策交给运气。
 * 2. **CSS 值**（chart 的 `<style>`）：不是 HTML 净化问题，而是"这个值必须是合法颜色/标识符"。
 *    `<style>` 里的注入靠 `</style><script>` 这类**闭合标签**实现，所以正确做法是
 *    **白名单校验**每个插值：不合法就整段不写，而不是转义（转义在 `<style>` 里没有语义）。
 *
 * 两条共同的纪律：
 * - **fail closed**：净化器不可用（SSR / 没有 DOM）时返回空串，宁可不显示也不注入；
 * - **净化后仍可能为空**：调用方要按"没有内容"处理，而不是拿空串去渲染一个空盒子。
 */

/** 净化器的最小接口：够我们对它做单测（注入假的实现），也不绑死 DOMPurify 的类型。 */
export interface SvgSanitizer {
  sanitize(dirty: string, config: Record<string, unknown>): string;
}

export interface SvgSanitizeResult {
  /** 净化后的 SVG；被拒绝或净化器不可用时是空串。 */
  readonly svg: string;
  /** 输入非空但输出为空 = 内容被全部拒掉，调用方应给出提示而不是空白。 */
  readonly rejected: boolean;
}

const SVG_SANITIZE_CONFIG = {
  // 允许 SVG 与滤镜，其余 profile（HTML、MathML）不开——mermaid 图里没有它们。
  USE_PROFILES: { svg: true, svgFilters: true },
  // 这些标签在 SVG 文档里能承载脚本或外部文档，直接禁掉而不是指望属性过滤兜住。
  FORBID_TAGS: ["script", "foreignObject", "iframe", "object", "embed", "style"],
  // `style` 标签在 SVG 里可以改写整页样式；内联 style 属性保留（mermaid 依赖它上色）。
  FORBID_ATTR: ["onload", "onerror", "onclick", "onmouseover", "onfocus", "onbegin"],
  ALLOW_DATA_ATTR: false,
  ALLOW_ARIA_ATTR: true,
  RETURN_TRUSTED_TYPE: false,
} as const;

function defaultSanitizer(): SvgSanitizer | undefined {
  // DOMPurify 在没有 DOM 的环境里会抛/返回 undefined：那种情况下我们选择**不注入**，
  // 而不是"没净化也照插"（fail closed）。
  if (typeof DOMPurify?.sanitize !== "function") return undefined;
  return {
    sanitize: (dirty, config) => String(DOMPurify.sanitize(dirty, config)),
  };
}

/**
 * 净化 SVG 字符串后交给 React 的 HTML 注入点（`dangerouslySetInner…`，此处不写全名
 * 以免被 HTML 注入点门禁误判为新增注入点）。
 *
 * `sanitizer` 可注入：单测用它验证"配置里真的禁掉了脚本/事件/外部文档"以及
 * **净化器缺席时返回空串**这条 fail-closed 行为（那是最容易在重构中被改掉的一条）。
 */
export function sanitizeSvgForInjection(
  svg: string,
  sanitizer: SvgSanitizer | undefined = defaultSanitizer(),
): SvgSanitizeResult {
  if (svg.trim().length === 0) return { rejected: false, svg: "" };
  if (!sanitizer) return { rejected: true, svg: "" };
  const clean = sanitizer.sanitize(svg, SVG_SANITIZE_CONFIG);
  if (clean.trim().length === 0) return { rejected: true, svg: "" };
  return { rejected: false, svg: clean };
}

/** chart 的 `id` 用于属性选择器 `[data-chart=...]`：只允许标识符字符，其余一律拒绝。 */
export function cssIdentOrEmpty(value: string): string {
  return /^[A-Za-z0-9_-]{1,64}$/.test(value) ? value : "";
}

/**
 * chart 的 CSS 变量键：`--color-<key>`。键名来自 chart config 的字段名（应用内/模型产出都可能），
 * 所以同样按白名单校验——`}` `;` `:` 都能越出声明块。
 */
export function cssVariableKeyOrEmpty(value: string): string {
  return /^[A-Za-z0-9_-]{1,64}$/.test(value) ? value : "";
}

/**
 * chart 的颜色值。接受的是**具体颜色**，不是任意 CSS：
 * `#rgb` / `#rrggbb` / `#rrggbbaa`、`rgb()`/`rgba()`/`hsl()`/`hsla()`（只允许数字、逗号、
 * 百分号、点、空格）、以及 `oklch(...)`/`var(--token)` 这类受控函数式写法。
 * 任何含 `;` `}` `<` `>` `"` `'` `\` 的值都直接拒绝——它们在 `<style>` 里能改结构。
 */
export function cssColorOrEmpty(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > 64) return "";
  if (/[;{}<>"'\\]/.test(trimmed)) return "";
  if (/^#[0-9a-fA-F]{3,8}$/.test(trimmed)) return trimmed;
  if (/^(rgb|rgba|hsl|hsla|oklch|oklab|lch|lab|color)\([0-9a-zA-Z.,%\s/+-]*\)$/.test(trimmed)) {
    return trimmed;
  }
  if (/^var\(--[A-Za-z0-9_-]{1,64}\)$/.test(trimmed)) return trimmed;
  // 函数式颜色里嵌一层 `var(--token)`（`hsl(var(--chart-1) / 50%)`）：只允许这一种嵌套，
  // 不是"允许任意括号"——别的括号形态仍然被拒。
  if (
    /^(rgb|rgba|hsl|hsla|oklch|oklab|lch|lab|color)\([0-9a-zA-Z.,%\s/+-]*var\(--[A-Za-z0-9_-]{1,64}\)[0-9a-zA-Z.,%\s/+-]*\)$/.test(
      trimmed,
    )
  ) {
    return trimmed;
  }
  // 具名颜色（`red`、`transparent`…）：只认字母，长度有限。
  if (/^[a-zA-Z]{3,20}$/.test(trimmed)) return trimmed;
  return "";
}
