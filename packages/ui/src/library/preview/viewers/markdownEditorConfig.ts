import { CodeHighlightNode, CodeNode } from "@lexical/code";
// 副作用导入：为代码块注册 WorkBuddy 同款语言高亮集合。
import "@/library/preview/viewers/markdownPrismLanguages.js";
import { LinkNode } from "@lexical/link";
import { ListItemNode, ListNode } from "@lexical/list";
import {
  TRANSFORMERS,
  type ElementTransformer,
  type Transformer,
} from "@lexical/markdown";
import { HeadingNode, QuoteNode } from "@lexical/rich-text";
import {
  $createHorizontalRuleNode,
  $isHorizontalRuleNode,
  HorizontalRuleNode,
} from "@lexical/react/LexicalHorizontalRuleNode";
import type { EditorThemeClasses, Klass, LexicalNode } from "lexical";
import {
  MARKDOWN_IMAGE_TRANSFORMER,
  MarkdownImageNode,
} from "@/library/preview/viewers/MarkdownImageNode.js";
import {
  MARKDOWN_VIDEO_TRANSFORMER,
  MarkdownVideoNode,
} from "@/library/preview/viewers/MarkdownVideoNode.js";
import {
  MARKDOWN_CUSTOM_BLOCK_TRANSFORMER,
  MarkdownCustomBlockNode,
} from "@/library/preview/viewers/MarkdownCustomBlockNode.js";
import { encodeCustomMarkdownBlocks } from "@/library/preview/viewers/markdownCustomBlocks.js";

/**
 * 资料库 Markdown 编辑器注册的 Lexical 节点。
 *
 * 顺序不影响行为，但必须与 Markdown 转换器覆盖的块类型一一对应，
 * 否则导入时会把标题/列表等降级成纯文本。
 */
export const MARKDOWN_EDITOR_NODES: ReadonlyArray<Klass<LexicalNode>> = [
  HeadingNode,
  QuoteNode,
  ListNode,
  ListItemNode,
  CodeNode,
  CodeHighlightNode,
  LinkNode,
  MarkdownImageNode,
  MarkdownVideoNode,
  MarkdownCustomBlockNode,
  HorizontalRuleNode,
];

/**
 * 分割线转换器。
 *
 * 官方 `TRANSFORMERS` 没有水平线规则，这里补一条 `---` ↔ `HorizontalRuleNode`
 * 的双向转换，保证斜杠菜单插入的分割线可以存成 Markdown 并再次导入。
 */
const MARKDOWN_HORIZONTAL_RULE_TRANSFORMER: ElementTransformer = {
  dependencies: [HorizontalRuleNode],
  export: (node) => ($isHorizontalRuleNode(node) ? "---" : null),
  regExp: /^---[ \t]*$/u,
  replace: (parentNode) => {
    parentNode.replace($createHorizontalRuleNode());
  },
  type: "element",
};

/**
 * 双向 Markdown 转换器。
 *
 * 图片规则必须位于官方 TRANSFORMERS 之前（见 MARKDOWN_IMAGE_TRANSFORMER 注释）；
 * 其余标题、引用、列表、任务列表、代码块、链接、粗体/斜体/删除线/行内代码
 * 直接复用 `@lexical/markdown` 的官方实现。
 */
export const MARKDOWN_TRANSFORMERS: Array<Transformer> = [
  MARKDOWN_CUSTOM_BLOCK_TRANSFORMER,
  MARKDOWN_IMAGE_TRANSFORMER,
  MARKDOWN_VIDEO_TRANSFORMER,
  MARKDOWN_HORIZONTAL_RULE_TRANSFORMER,
  ...TRANSFORMERS,
];

/**
 * Lexical 主题映射。
 *
 * `codeHighlight` 必须逐项给出：`CodeHighlightNode.createDOM()` 只会读取
 * `theme.codeHighlight[tokenType]`，缺项时对应 token 不会获得任何 class。
 * Prism 的 token 名称与 `styles.css` 中既有的 `.library-token-*` 一一对应。
 */
export const MARKDOWN_EDITOR_THEME: EditorThemeClasses = {
  code: "library-markdown-code-block",
  link: "library-markdown-link",
  hr: "library-markdown-hr",
  text: {
    code: "library-markdown-inline-code",
  },
  codeHighlight: {
    atrule: "library-token-atrule",
    attr: "library-token-attr-name",
    boolean: "library-token-boolean",
    builtin: "library-token-builtin",
    cdata: "library-token-cdata",
    char: "library-token-char",
    class: "library-token-class",
    "class-name": "library-token-class",
    comment: "library-token-comment",
    constant: "library-token-constant",
    deleted: "library-token-deleted",
    doctype: "library-token-doctype",
    entity: "library-token-entity",
    function: "library-token-function",
    important: "library-token-important",
    inserted: "library-token-inserted",
    keyword: "library-token-keyword",
    namespace: "library-token-namespace",
    number: "library-token-number",
    operator: "library-token-operator",
    prolog: "library-token-prolog",
    property: "library-token-property",
    punctuation: "library-token-punctuation",
    regex: "library-token-regex",
    selector: "library-token-selector",
    string: "library-token-string",
    symbol: "library-token-symbol",
    tag: "library-token-tag",
    url: "library-token-variable",
    variable: "library-token-variable",
  },
};

/** 围栏起始行：最多 3 个空格/制表符缩进，后接 3 个以上 ` 或 ~。 */
const FENCE_OPEN_PATTERN = /^([ \t]{0,3})(`{3,}|~{3,})(.*)$/u;
/** 围栏闭合行：只允许围栏字符与行尾空白。 */
const FENCE_CLOSE_PATTERN = /^[ \t]{0,3}(`{3,}|~{3,})[ \t]*$/u;
/** 列表行：缩进 + 列表标记；只用于识别需要归一缩进的行。 */
const LIST_LINE_PATTERN = /^[ \t]*(?:[-*+]|\d{1,9}[.)])(?:[ \t]+|$)/u;

/** 合法语言 token：字母/数字与常见语言符号（c++、c#、objective-c、json5 等）。 */
const LANGUAGE_TOKEN_PATTERN = /^[A-Za-z0-9_+#.-]+$/u;

/** 只保留围栏 info string 中的语言，丢弃 `title=...`、`{1,3}` 等元信息。 */
function normalizeFenceInfo(info: string): string {
  const trimmed = info.trim();
  if (!trimmed) return "";
  const language = trimmed.split(/[ \t]+/u)[0] ?? "";
  return LANGUAGE_TOKEN_PATTERN.test(language) ? language : "";
}

/** 行首空格数（制表符不参与列表缩进归一，Lexical 会把一个制表符算作一级）。 */
function leadingSpaceCount(line: string): number {
  let count = 0;
  while (line[count] === " ") count += 1;
  return count;
}

/** 最大公约数，用于推断源文里「一级嵌套」对应多少空格。 */
function greatestCommonDivisor(a: number, b: number): number {
  return b === 0 ? a : greatestCommonDivisor(b, a % b);
}

/**
 * 将 2 空格 / 3 空格风格的列表缩进归一为 Lexical 的 4 空格一级。
 *
 * `@lexical/markdown` 的列表导入用 `floor(缩进空格 / 4)` 计算层级，所以
 * `  - b` 会被拍平成同级。这里根据整篇文档的缩进公约数推断风格后再放大：
 * 2 空格 → 4 / 8 / 12，3 空格 → 4 / 8 / 12。缩进本身是 4 的倍数时原样保留。
 * 围栏代码内的行不参与检测，也不会被改写。
 */
function normalizeListIndentation(lines: string[], isCodeLine: boolean[]): string[] {
  const positiveIndents: number[] = [];
  lines.forEach((line, index) => {
    if (isCodeLine[index] || !LIST_LINE_PATTERN.test(line)) return;
    const spaces = leadingSpaceCount(line);
    if (spaces > 0) positiveIndents.push(spaces);
  });
  if (positiveIndents.length === 0) return lines;

  const unit = positiveIndents.reduce(greatestCommonDivisor);
  if (unit >= 4) return lines;

  // 同篇文档混用 2/3 空格时公约数为 1，按更常见的 2 空格风格处理。
  const assumedUnit = unit === 1 ? 2 : unit;
  return lines.map((line, index) => {
    if (isCodeLine[index] || !LIST_LINE_PATTERN.test(line)) return line;
    const spaces = leadingSpaceCount(line);
    if (spaces === 0) return line;
    const normalized = Math.max(4, Math.round((spaces / assumedUnit) * 4));
    return " ".repeat(normalized) + line.slice(spaces);
  });
}

/**
 * 交给 `$convertFromMarkdownString` 之前的导入预处理。
 *
 * 修复两类会在保存时静默改写用户文档的问题：
 * 1. 代码围栏 info string 只保留语言；否则 `title="a"` / `{1,3}` 会被
 *    Lexical 当作代码正文写回。
 * 2. 2/3 空格的嵌套列表放大为 4 空格一级，避免层级被拍平。
 *
 * 代码围栏内容与行内代码不受影响。
 */
/** 宽松 Markdown 的强调标记：去掉 `** 文本 **` 内部多余空白，避免 WYSIWYG 里残留星号。 */
function trimEmphasisSpacing(line: string): string {
  // 分段处理反引号内联代码，不能改写代码内容。
  return line
    .split(/(`[^`]*`)/gu)
    .map((segment, index) =>
      index % 2 === 1
        ? segment
        : segment.replace(/(\*\*|__|~~)([^\n]*?)\1/gu, (_match, marker: string, inner: string) => {
            const trimmed = inner.trim();
            return trimmed ? `${marker}${trimmed}${marker}` : `${marker}${inner}${marker}`;
          }),
    )
    .join("");
}

export function normalizeMarkdownForImport(input: string): string {
  if (!input) return input;

  const lines: string[] = [];
  const isCodeLine: boolean[] = [];
  let fence: { char: string; length: number } | null = null;

  for (const line of input.split(/\r?\n/u)) {
    if (fence !== null) {
      lines.push(line);
      isCodeLine.push(true);
      const closingFence = FENCE_CLOSE_PATTERN.exec(line)?.[1];
      if (
        closingFence &&
        closingFence.charAt(0) === fence.char &&
        closingFence.length >= fence.length
      ) {
        fence = null;
      }
      continue;
    }

    const opening = FENCE_OPEN_PATTERN.exec(line);
    if (!opening) {
      lines.push(line);
      isCodeLine.push(false);
      continue;
    }

    const indent = opening[1] ?? "";
    const fenceText = opening[2] ?? "";
    const info = normalizeFenceInfo(opening[3] ?? "");
    lines.push(`${indent}${fenceText}${info}`);
    isCodeLine.push(true);
    fence = { char: fenceText.charAt(0), length: fenceText.length };
  }

  const normalized = normalizeListIndentation(lines, isCodeLine).map((line, index) =>
    isCodeLine[index] ? line : trimEmphasisSpacing(line),
  );
  return encodeCustomMarkdownBlocks(normalized.join("\n"));
}
