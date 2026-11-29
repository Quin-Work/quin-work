/**
 * 设计令牌 codegen（PRD-Quin-Work.md FR-8.22，以及 FR-8.25 的漂移检测）。
 *
 * 为什么必须生成而不是手写三份：三端各手抄一份颜色，必然在某次改配色时漏掉一端，
 * 而"某端颜色不对"是那种没人报 bug、但所有人觉得不对的问题（R27 把它列为高风险）。
 * 真相源只有一个：**Web 的 `styles.css`**（外加 Tailwind 的默认调色板作为基底）。
 *
 * 三条刻意的取舍：
 * 1. **只认语义令牌，不认内部实现**：清单写死在 {@link COLOR_TOKENS} 里（对外承诺），
 *    往里加要走"只增不删"的规矩；`--color-subagent-node-hover` 这类内部变量永远不出现。
 * 2. **解析不出来就让构建失败**：`color-mix`/`oklch`/`var` 链能解就解，解不了直接抛，
 *    绝不"猜一个近似色"——那会让三端各错一点，且没人能发现。
 * 3. **输出去重后仍可读**：生成物是给人看的常量文件（含令牌注释与来源），不是压缩产物；
 *    文件里第一行写明"由脚本生成，勿手改"，避免有人改完下次生成被覆盖。
 *
 * 已知边界：生成的是**内置主题（浅色/深色）**的令牌。用户主题包（FR-17 的 CSS 变量覆盖）
 * 在三端生效是另一件事（FR-8.25 的后半句），这里不假装覆盖。
 */

import { readFile } from "node:fs/promises";
import { join } from "node:path";

/** 语义颜色令牌（顺序即生成顺序：先底、再面、再强调，读起来与设计语言一致）。 */
export const COLOR_TOKENS = [
  "background",
  "foreground",
  "foreground-subtle",
  "foreground-subtlest",
  "card",
  "card-border",
  "card-selected",
  "popover",
  "popover-foreground",
  "surface",
  "surface-hover",
  "border",
  "border-hover",
  "primary",
  "primary-foreground",
  "accent",
  "hover",
  "selected",
  "header",
  "panel",
  "sidebar",
  "brand",
  "find-highlight",
  "find-highlight-active",
] as const;

/** 字号令牌（px 数值）：`--text-ui-*` 直接来自 Web，保证三端字号一致。 */
export const TEXT_TOKENS = ["xl", "lg", "base", "caption", "sm", "xs", "2xs"] as const;

/** 圆角令牌（px 数值）：Web 的真实取值来自 Tailwind 默认刻度。 */
export const RADIUS_TOKENS = ["xs", "sm", "md", "lg", "xl", "2xl"] as const;

export interface Rgba {
  readonly alpha: number;
  readonly blue: number;
  readonly green: number;
  readonly red: number;
}

export interface DesignTokens {
  readonly dark: Record<string, Rgba>;
  readonly fonts: { readonly mono: string; readonly sans: string };
  readonly light: Record<string, Rgba>;
  readonly radius: Record<string, number>;
  readonly text: Record<string, number>;
}

/** 从 CSS 文本里抽出某个选择器块里的 `--name: value`（块按第一个 `}` 结束，够用且可预期）。 */
function readVariables(css: string, selector: string): Map<string, string> {
  const variables = new Map<string, string>();
  const start = css.indexOf(`${selector} {`);
  if (start === -1) return variables;
  const end = css.indexOf("\n}", start);
  const block = css.slice(start, end === -1 ? undefined : end);
  for (const match of block.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gu)) {
    variables.set(match[1] as string, (match[2] as string).trim().replace(/\s+/gu, " "));
  }
  return variables;
}

/**
 * 令牌查找的三个来源（测试会直接构造它——解析规则比"当前 styles.css 里恰好写什么"更值得钉住）。
 */
export interface TokenSources {
  /** Tailwind 默认调色板：Web 的调色基底（`--color-neutral-*` 等）。 */
  readonly base: Map<string, string>;
  readonly dark: Map<string, string>;
  readonly light: Map<string, string>;
}

function lookup(sources: TokenSources, name: string, theme: "light" | "dark"): string | undefined {
  const scoped = theme === "dark" ? sources.dark : sources.light;
  // 级联语义：深色优先 `.dark`，其次 `:root`，最后是基底调色板（与浏览器里的解析顺序一致）。
  return scoped.get(name) ?? sources.light.get(name) ?? sources.base.get(name);
}

/** oklch → sRGB（Tailwind v4 的默认调色板用 oklch，原生端只认 sRGB 十六进制/分量）。 */
export function oklchToRgba(oklch: string, alpha: number): Rgba {
  const match =
    /^oklch\(\s*([\d.]+)%\s+([\d.]+)\s+([\d.]+)(?:deg)?\s*(?:\/\s*([\d.]+%?))?\s*\)$/u.exec(
      oklch.trim(),
    );
  if (match === null) throw new Error(`无法解析 oklch：${oklch}`);
  const lightness = Number(match[1]) / 100;
  const chroma = Number(match[2]);
  const hue = (Number(match[3]) * Math.PI) / 180;
  const a = chroma * Math.cos(hue);
  const b = chroma * Math.sin(hue);

  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;

  const linear = {
    blue: -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    green: -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    red: 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
  };
  const encode = (value: number): number => {
    const clamped = Math.min(1, Math.max(0, value));
    const srgb = clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * clamped ** (1 / 2.4) - 0.055;
    return Math.round(Math.min(1, Math.max(0, srgb)) * 255);
  };
  return {
    alpha,
    blue: encode(linear.blue),
    green: encode(linear.green),
    red: encode(linear.red),
  };
}

function parseHex(value: string, alpha: number): Rgba | undefined {
  const hex = value.trim();
  if (!/^#[0-9a-f]{3,8}$/iu.test(hex)) return undefined;
  const digits = hex.slice(1);
  const expand = (part: string): number =>
    Number.parseInt(part.length === 1 ? part + part : part, 16);
  if (digits.length === 3 || digits.length === 4) {
    return {
      alpha: digits.length === 4 ? expand(digits.slice(3)) / 255 : alpha,
      blue: expand(digits.slice(2, 3)),
      green: expand(digits.slice(1, 2)),
      red: expand(digits.slice(0, 1)),
    };
  }
  if (digits.length === 6 || digits.length === 8) {
    return {
      alpha: digits.length === 8 ? expand(digits.slice(6, 8)) / 255 : alpha,
      blue: expand(digits.slice(4, 6)),
      green: expand(digits.slice(2, 4)),
      red: expand(digits.slice(0, 2)),
    };
  }
  return undefined;
}

function parseRgbFunction(value: string, alpha: number): Rgba | undefined {
  const match = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)$/u.exec(
    value.trim(),
  );
  if (match === null) return undefined;
  const channel = (raw: string): number => Math.round(Math.min(255, Math.max(0, Number(raw))));
  const rawAlpha = match[4];
  const resolvedAlpha =
    rawAlpha === undefined
      ? alpha
      : rawAlpha.endsWith("%")
        ? Number(rawAlpha.slice(0, -1)) / 100
        : Number(rawAlpha);
  return {
    alpha: resolvedAlpha,
    blue: channel(match[3] as string),
    green: channel(match[2] as string),
    red: channel(match[1] as string),
  };
}

/** 解析颜色字面量（hex / rgb / rgba / oklch）。解析不了返回 undefined，由调用方决定是否失败。 */
export function parseColorLiteral(value: string, alpha = 1): Rgba | undefined {
  const text = value.trim();
  if (text === "transparent") return { alpha: 0, blue: 0, green: 0, red: 0 };
  if (text.startsWith("oklch(")) {
    try {
      return oklchToRgba(text, alpha);
    } catch {
      return undefined;
    }
  }
  return parseHex(text, alpha) ?? parseRgbFunction(text, alpha);
}

/**
 * 把一个令牌值解析成颜色。支持：
 * - 字面量（hex / rgb / rgba / oklch）；
 * - `var(--x)` 链（带环检测）；
 * - `color-mix(in oklab, <颜色> <p>%, transparent)`：与透明混合就是**按比例缩放 alpha**，
 *   颜色分量不变（oklab 下与透明的混合不改变色相与明度，只降不透明度）。
 */
export function resolveColorToken(
  sources: TokenSources,
  name: string,
  theme: "light" | "dark",
): Rgba {
  const resolveValue = (raw: string, depth: number): Rgba => {
    if (depth > 16) throw new Error(`令牌解析过深（可能有循环）：${name}`);
    const value = raw.trim();

    const varMatch = /^var\(\s*(--[a-z0-9-]+)\s*(?:,\s*([^)]+))?\)$/u.exec(value);
    if (varMatch !== null) {
      const next = lookup(sources, varMatch[1] as string, theme) ?? varMatch[2];
      if (next === undefined) throw new Error(`令牌 ${name} 引用了未定义的变量：${varMatch[1]}`);
      return resolveValue(next, depth + 1);
    }

    const mixMatch =
      /^color-mix\(\s*in\s+oklab\s*,\s*(.+?)\s+([\d.]+)%\s*,\s*transparent\s*\)$/u.exec(value);
    if (mixMatch !== null) {
      const inner = resolveValue(mixMatch[1] as string, depth + 1);
      const ratio = Number(mixMatch[2]) / 100;
      return { ...inner, alpha: inner.alpha * ratio };
    }

    const literal = parseColorLiteral(value);
    if (literal !== undefined) return literal;
    throw new Error(`令牌 ${name}（${theme}）的值无法解析：${value}`);
  };

  const declared = lookup(sources, `--color-${name}`, theme);
  if (declared === undefined) throw new Error(`令牌 --color-${name} 在 ${theme} 下不存在`);
  return resolveValue(declared, 0);
}

/** 解析长度令牌（px / rem / em / calc(±Npx)）。 */
export function resolveLength(
  sources: TokenSources,
  raw: string,
  name: string,
  depth = 0,
): { readonly unit: "em" | "px"; readonly value: number } {
  if (depth > 16) throw new Error(`长度令牌解析过深：${name}`);
  const value = raw.trim();

  const varMatch = /^var\(\s*(--[a-z0-9-]+)\s*\)$/u.exec(value);
  if (varMatch !== null) {
    const next = lookup(sources, varMatch[1] as string, "light");
    if (next === undefined) throw new Error(`长度令牌 ${name} 引用了未定义的变量：${varMatch[1]}`);
    return resolveLength(sources, next, name, depth + 1);
  }

  // `calc(var(--ui-font-size) + 4px)`：内层自己带括号，所以只能"去外层 calc(" 而不能用 `[^)]+`。
  if (value.startsWith("calc(") && value.endsWith(")")) {
    const inner = value.slice("calc(".length, -1).trim();
    // 运算符两侧**必须**有空白（CSS calc 的规矩）：否则 `var(--ui-font-size)` 里的连字符也会被当成减号。
    const parts = inner.split(/\s+([+-])\s+/u);
    if (parts.length === 3) {
      const left = resolveLength(sources, parts[0] as string, name, depth + 1);
      const right = resolveLength(sources, parts[2] as string, name, depth + 1);
      if (left.unit !== right.unit)
        throw new Error(`长度令牌 ${name} 的 calc 单位不一致：${inner}`);
      const sign = parts[1] === "+" ? 1 : -1;
      return { unit: left.unit, value: left.value + sign * right.value };
    }
    throw new Error(`长度令牌 ${name} 的 calc 无法解析：${inner}`);
  }

  const emMatch = /^(-?[\d.]+)em$/u.exec(value);
  if (emMatch !== null) return { unit: "em", value: Number(emMatch[1]) };
  const pxMatch = /^(-?[\d.]+)px$/u.exec(value);
  if (pxMatch !== null) return { unit: "px", value: Number(pxMatch[1]) };
  const remMatch = /^(-?[\d.]+)rem$/u.exec(value);
  if (remMatch !== null) return { unit: "px", value: Number(remMatch[1]) * 16 };
  throw new Error(`长度令牌 ${name} 的值无法解析：${value}`);
}

/** 读真相源并解析出完整令牌集（浅色 + 深色）。 */
export async function loadDesignTokens(repoRoot: string): Promise<DesignTokens> {
  // 令牌已拆到 theme-tokens.css（styles.css 用 @import 引入），真相源要同时读两份；
  // `:root` 两处各一段（皮肤段 / 字号段）按文件顺序合并，`@theme`、`.dark` 用拼接串解析。
  const themeTokensCss = await readFile(join(repoRoot, "packages/ui/src/theme-tokens.css"), "utf8");
  const stylesCss = await readFile(join(repoRoot, "packages/ui/src/styles.css"), "utf8");
  const combinedCss = `${themeTokensCss}\n${stylesCss}`;
  const tailwindTheme = await readFile(join(repoRoot, "node_modules/tailwindcss/theme.css"), "utf8");
  // 三块都要读：`:root`（字号基准与品牌色）、`@theme`（真正的令牌主块）、`.dark`（深色覆盖）。
  // 只读 `:root` 会漏掉全部颜色——Tailwind v4 把令牌放在 `@theme` 里（真机踩过）。
  const lightVariables = new Map([
    ...readVariables(themeTokensCss, ":root"),
    ...readVariables(stylesCss, ":root"),
    ...readVariables(combinedCss, "@theme static"),
    ...readVariables(combinedCss, "@theme"),
  ]);
  const sources: TokenSources = {
    // Tailwind v4 的默认调色板在 `@theme default {` 里（不是 `:root`）。
    base: readVariables(tailwindTheme, "@theme default"),
    dark: new Map([...lightVariables, ...readVariables(combinedCss, ".dark")]),
    light: lightVariables,
  };

  const light: Record<string, Rgba> = {};
  const dark: Record<string, Rgba> = {};
  for (const token of COLOR_TOKENS) {
    light[token] = resolveColorToken(sources, token, "light");
    dark[token] = resolveColorToken(sources, token, "dark");
  }

  const text: Record<string, number> = {};
  for (const token of TEXT_TOKENS) {
    const declared = lookup(sources, `--text-ui-${token}`, "light");
    if (declared === undefined) throw new Error(`字号令牌 --text-ui-${token} 不存在`);
    const resolved = resolveLength(sources, declared, `--text-ui-${token}`);
    if (resolved.unit !== "px") throw new Error(`字号令牌 --text-ui-${token} 不是 px：${declared}`);
    text[token] = resolved.value;
  }

  const radius: Record<string, number> = {};
  for (const token of RADIUS_TOKENS) {
    const declared = lookup(sources, `--radius-${token}`, "light");
    if (declared === undefined) throw new Error(`圆角令牌 --radius-${token} 不存在`);
    const resolved = resolveLength(sources, declared, `--radius-${token}`);
    if (resolved.unit !== "px") throw new Error(`圆角令牌 --radius-${token} 不是长度`);
    radius[token] = Math.round(resolved.value * 100) / 100;
  }

  const fonts = {
    mono: lookup(sources, "--font-mono", "light") ?? "",
    sans: lookup(sources, "--font-sans", "light") ?? "",
  };
  if (fonts.mono === "" || fonts.sans === "") {
    throw new Error("字体令牌缺失：--font-mono / --font-sans 都必须在");
  }
  return { dark, fonts, light, radius, text };
}

/** 令牌名 → 各语言里的标识符（`foreground-subtle` → `foregroundSubtle`）。 */
export function toCamelCase(name: string): string {
  const parts = name.split(/[-_]/u).filter((part) => part !== "");
  const head = parts[0] ?? "";
  const headSafe = /^[0-9]/u.test(head) ? `_${head}` : head;
  return (
    headSafe +
    parts
      .slice(1)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join("")
  );
}

function cssRgba(token: Rgba): string {
  return `rgba(${token.red}, ${token.green}, ${token.blue}, ${Number(token.alpha.toFixed(3))})`;
}

/** ArkUI 的颜色是 `#AARRGGBB`（与 CSS 的 `#RRGGBBAA` 相反），这条转换错了颜色就全错。 */
function arktsHex(token: Rgba): string {
  const hex = (value: number): string => value.toString(16).padStart(2, "0");
  const alpha = hex(Math.round(Math.min(1, Math.max(0, token.alpha)) * 255));
  return `#${alpha}${hex(token.red)}${hex(token.green)}${hex(token.blue)}`;
}

function composeArgb(token: Rgba): string {
  const hex = (value: number): string => value.toString(16).padStart(2, "0");
  return `0x${hex(Math.round(Math.min(1, Math.max(0, token.alpha)) * 255))}${hex(token.red)}${hex(token.green)}${hex(token.blue)}`;
}

const GENERATED_HEADER =
  "由 scripts/build-native-tokens.mts 生成，勿手改（改令牌请改 packages/ui/src/styles.css）。";

export function renderSwift(tokens: DesignTokens): string {
  const colors = COLOR_TOKENS.map((token) => {
    const value = tokens.light[token] as Rgba;
    const dark = tokens.dark[token] as Rgba;
    const literal = (token0: Rgba): string =>
      `Color(.sRGB, red: ${(token0.red / 255).toFixed(4)}, green: ${(token0.green / 255).toFixed(4)}, blue: ${(token0.blue / 255).toFixed(4)}, opacity: ${token0.alpha.toFixed(4)})`;
    return `        /// ${cssRgba(value)}\n        public static let ${toCamelCase(token)} = ${literal(value)}\n        /// 深色：${cssRgba(dark)}\n        public static let ${toCamelCase(token)}Dark = ${literal(dark)}`;
  }).join("\n\n");
  const radius = RADIUS_TOKENS.map(
    (token) => `        public static let ${toCamelCase(token)}: CGFloat = ${tokens.radius[token]}`,
  ).join("\n");
  const text = TEXT_TOKENS.map(
    (token) => `        public static let ${toCamelCase(token)}: CGFloat = ${tokens.text[token]}`,
  ).join("\n");
  const fontList = (stack: string): string =>
    stack
      .split(",")
      .map((part) => part.trim().replace(/^"|"$/gu, ""))
      .filter((part) => part !== "")
      .map((part) => `"${part}"`)
      .join(", ");
  return `// ${GENERATED_HEADER}
// 令牌真相源：packages/ui/src/styles.css（+ Tailwind 默认调色板作为基底）
import SwiftUI

public enum QuinTokens {
    public enum Color {
${colors}
    }

    public enum Radius {
${radius}
    }

    public enum Text {
${text}
    }

    public enum Font {
        public static let mono = [${fontList(tokens.fonts.mono)}]
        public static let sans = [${fontList(tokens.fonts.sans)}]
    }
}
`;
}

export function renderKotlin(tokens: DesignTokens): string {
  const colors = COLOR_TOKENS.map(
    (token) =>
      `        val ${toCamelCase(token)} = Color(${composeArgb(tokens.light[token] as Rgba)})\n        val ${toCamelCase(token)}Dark = Color(${composeArgb(tokens.dark[token] as Rgba)})`,
  ).join("\n");
  const radius = RADIUS_TOKENS.map(
    (token) => `        val ${toCamelCase(token)} = ${tokens.radius[token]}.dp`,
  ).join("\n");
  const text = TEXT_TOKENS.map(
    (token) => `        val ${toCamelCase(token)} = ${tokens.text[token]}.sp`,
  ).join("\n");
  const kotlinList = (stack: string): string =>
    stack
      .split(",")
      .map((part) => part.trim().replace(/^"|"$/gu, ""))
      .filter((part) => part !== "")
      .map((part) => `"${part}"`)
      .join(", ");
  return `// ${GENERATED_HEADER}
// 令牌真相源：packages/ui/src/styles.css（+ Tailwind 默认调色板作为基底）
package com.quinwork.design

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

object QuinTokens {
    object Colors {
${colors}
    }

    object Radius {
${radius}
    }

    object Text {
${text}
    }

    object Fonts {
        val mono = listOf(${kotlinList(tokens.fonts.mono)})
        val sans = listOf(${kotlinList(tokens.fonts.sans)})
    }
}
`;
}

export function renderArkTs(tokens: DesignTokens): string {
  const colors = COLOR_TOKENS.map(
    (token) =>
      `  ${toCamelCase(token)}: "${arktsHex(tokens.light[token] as Rgba)}",\n  ${toCamelCase(token)}Dark: "${arktsHex(tokens.dark[token] as Rgba)}",`,
  ).join("\n");
  const radius = RADIUS_TOKENS.map(
    (token) => `  ${toCamelCase(token)}: ${tokens.radius[token]},`,
  ).join("\n");
  const text = TEXT_TOKENS.map((token) => `  ${toCamelCase(token)}: ${tokens.text[token]},`).join(
    "\n",
  );
  return `// ${GENERATED_HEADER}
// 令牌真相源：packages/ui/src/styles.css（+ Tailwind 默认调色板作为基底）
// 注意：ArkUI 的颜色字面量是 #AARRGGBB（与 CSS 的 #RRGGBBAA 相反），这里已经转换过。

export const QuinColors: Record<string, string> = {
${colors}
};

export const QuinRadius: Record<string, number> = {
${radius}
};

export const QuinTextSize: Record<string, number> = {
${text}
};

export const QuinFonts = {
  mono: "${tokens.fonts.mono}",
  sans: "${tokens.fonts.sans}",
} as const;
`;
}
