import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * 样式契约测试共用的 CSS 源码读取工具。
 *
 * 背景：主题变量（`@theme` 基座与 `.dark` / `.theme-zai-light` / `.theme-zai-dark`
 * 三套皮肤块）已从 `styles.css` 拆分到 `theme-tokens.css`，供桌宠独立页直接复用。
 * `styles.css` 只是在顶部 `@import` 它，源码文本里并不包含这些 token。测试若仍只读
 * `styles.css`，就会把「已拆分的 token」误判成「被删除的 token」。
 *
 * 因此这里统一返回两份文件的拼接结果，并保持与真实层叠一致的顺序：先 theme-tokens.css
 * （对应 styles.css 顶部的 @import 位置），后 styles.css 的组件样式。
 */

const uiSrcDir = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "src");

/** 读取仓库内的 UI 样式源码文件。 */
function readUiStyleFile(fileName: string): string {
  return readFileSync(join(uiSrcDir, fileName), "utf8");
}

/**
 * 返回主题令牌与组件样式的拼接源码。
 *
 * 统一归一 CRLF：仓库只对 *.mjs / *.sh 声明 `eol=lf`，Windows 检出可能是 CRLF，
 * 而断言关心的是 CSS 内容契约，与换行字节无关。
 */
export function readStylesSource(): string {
  const themeTokens = readUiStyleFile("theme-tokens.css").replaceAll("\r\n", "\n");
  const componentStyles = readUiStyleFile("styles.css").replaceAll("\r\n", "\n");
  return `${themeTokens}\n${componentStyles}`;
}

/**
 * 读取指定选择器的规则体，用于按皮肤块断言 token 值。
 *
 * 默认在拼接源码中查找；也可以传入自定义 `source` 便于复用。
 */
export function readCssBlock(selector: string, source = readStylesSource()): string {
  const escapedSelector = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = source.match(new RegExp(`${escapedSelector}\\s*\\{([\\s\\S]*?)\\n\\}`));
  return match?.[1] ?? "";
}

/** 从规则体中读取自定义属性的值。 */
export function readCssToken(block: string, token: string): string | undefined {
  const escapedToken = token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return block.match(new RegExp(`${escapedToken}:\\s*([^;]+);`))?.[1]?.trim();
}
