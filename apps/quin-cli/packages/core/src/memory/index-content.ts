import { Lexer } from "marked";

/** 项目记忆索引文件名；context 组成明细里按 `<memoryRoot>/MEMORY.md` 展示。 */
export const MEMORY_INDEX_FILE_NAME = "MEMORY.md";

const MEMORY_INDEX_LINE_LIMIT = 200;
const MEMORY_INDEX_CHARACTER_LIMIT = 25_000;
const LEADING_FRONTMATTER_PATTERN = /^---\s*\n[\s\S]*?---\s*\n?/u;
const HTML_COMMENT_PATTERN = /<!--[\s\S]*?-->/gu;

export function formatProjectMemoryIndexContent(
  content: string,
  options: { ignoredFileNames?: readonly string[] } = {},
): string {
  const withoutFrontmatter = content.replace(LEADING_FRONTMATTER_PATTERN, "");
  const withoutComments = stripTopLevelMarkdownHtmlComments(withoutFrontmatter);
  return formatMemoryIndexContent(
    dropIgnoredMemoryIndexLines(withoutComments, options.ignoredFileNames),
  );
}

/**
 * 去掉指向「已忽略」记忆的索引行（PRD-Quin-Work.md FR-18.M3 的"忽略要从索引里也去掉"）。
 *
 * 为什么需要它：检索路径已经把忽略的条目过滤掉了，但**没有检索结果时会退回注入索引全文**
 * （`request-user-context` 的兜底），那条路径会把忽略的条目又送回模型——用户会以为
 * 自己的「忽略」没有生效，从此不再信任这个开关。
 *
 * 只按链接目标匹配：索引行的形态是 `- [标题](file.md) — 一句话`，
 * 文件名是那里唯一稳定的标识（标题是模型写的，会变）。标题、正文、警告行一律不动。
 */
export function dropIgnoredMemoryIndexLines(
  content: string,
  ignoredFileNames: readonly string[] | undefined,
): string {
  if (!ignoredFileNames || ignoredFileNames.length === 0) return content;
  const ignored = new Set(
    ignoredFileNames.flatMap((fileName) => {
      const normalized = fileName.trim().toLowerCase().replace(/^\.\//u, "");
      if (!normalized) return [];
      const base = normalized.split("/").pop() ?? normalized;
      return [normalized, base, base.replace(/\.md$/u, "")];
    }),
  );
  if (ignored.size === 0) return content;

  return content
    .split("\n")
    .filter((line) => !indexLineTargetsIgnoredEntry(line, ignored))
    .join("\n");
}

function indexLineTargetsIgnoredEntry(line: string, ignored: ReadonlySet<string>): boolean {
  const targets = line.matchAll(/\]\(\s*([^)\s]+)\s*\)/gu);
  for (const target of targets) {
    const raw = (target[1] ?? "").trim().toLowerCase().replace(/^\.\//u, "");
    if (!raw) continue;
    const base = raw.split("/").pop() ?? raw;
    if (ignored.has(raw) || ignored.has(base) || ignored.has(base.replace(/\.md$/u, ""))) {
      return true;
    }
  }
  return false;
}

export function formatMemoryIndexContent(content: string): string {
  const trimmed = content.trim();
  if (!trimmed) return "";

  const lines = trimmed.split("\n");
  const lineCount = lines.length;
  const characterCount = trimmed.length;
  const lineTruncated = lineCount > MEMORY_INDEX_LINE_LIMIT;
  const characterTruncated = characterCount > MEMORY_INDEX_CHARACTER_LIMIT;
  if (!lineTruncated && !characterTruncated) return trimmed;

  let truncated = lineTruncated ? lines.slice(0, MEMORY_INDEX_LINE_LIMIT).join("\n") : trimmed;
  if (truncated.length > MEMORY_INDEX_CHARACTER_LIMIT) {
    const finalNewline = truncated.lastIndexOf("\n", MEMORY_INDEX_CHARACTER_LIMIT);
    truncated = truncated.slice(0, finalNewline > 0 ? finalNewline : MEMORY_INDEX_CHARACTER_LIMIT);
  }

  const sizeDescription =
    characterTruncated && !lineTruncated
      ? `${formatBytes(characterCount)} (limit: ${formatBytes(MEMORY_INDEX_CHARACTER_LIMIT)}) — index entries are too long`
      : lineTruncated && !characterTruncated
        ? `${lineCount} lines (limit: ${MEMORY_INDEX_LINE_LIMIT})`
        : `${lineCount} lines and ${formatBytes(characterCount)}`;

  return `${truncated}\n\n> WARNING: MEMORY.md is ${sizeDescription}. Only part of it was loaded. Keep index entries to one line under ~200 chars; move detail into topic files.`;
}

function formatBytes(value: number): string {
  const kilobytes = value / 1024;
  if (kilobytes < 1) return `${value} bytes`;
  if (kilobytes < 1024) return `${kilobytes.toFixed(1).replace(/\.0$/u, "")}KB`;
  const megabytes = kilobytes / 1024;
  if (megabytes < 1024) return `${megabytes.toFixed(1).replace(/\.0$/u, "")}MB`;
  return `${(megabytes / 1024).toFixed(1).replace(/\.0$/u, "")}GB`;
}

function stripTopLevelMarkdownHtmlComments(content: string): string {
  if (!content.includes("<!--")) return content;

  let result = "";
  for (const token of new Lexer({ gfm: false }).lex(content)) {
    if (token.type === "html") {
      const trimmedToken = token.raw.trimStart();
      if (trimmedToken.startsWith("<!--") && trimmedToken.includes("-->")) {
        const withoutComments = token.raw.replace(HTML_COMMENT_PATTERN, "");
        // 只删除 Markdown lexer 识别到的顶层 HTML comment token；
        // list、blockquote、paragraph 和 code token 内的 comment 必须保持 provider-visible。
        if (withoutComments.trim().length > 0) result += withoutComments;
        continue;
      }
    }
    result += token.raw;
  }
  return result;
}
