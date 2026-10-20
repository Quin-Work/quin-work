/**
 * Markdown 源文预处理：在交给 react-markdown 之前做轻量归一化。
 *
 * 只处理代码边界之外的正文，确保 fenced code 与 inline code 内容与源文件一致。
 */

const REPEATED_CHAR_LIMIT = 200;

export interface MarkdownSegment {
  readonly isCode: boolean;
  readonly text: string;
}

/** 围栏起始行：最多 3 个空格/制表符缩进，后接 3 个以上 ` 或 ~。 */
const FENCE_OPEN_PATTERN = /^[ \t]{0,3}(`{3,}|~{3,})/u;
/** 围栏闭合行：只允许围栏字符与行尾空白，且字符与长度需与起始围栏一致。 */
const FENCE_CLOSE_PATTERN = /^[ \t]{0,3}(`{3,}|~{3,})[ \t]*$/u;
/** 按行切分但保留行尾换行符，便于原样拼接。 */
const LINE_PATTERN = /[^\n]*\n|[^\n]+$/gu;

/** 找出从 `from` 开始、长度恰为 `length` 的反引号串起始下标；找不到返回 -1。 */
function findBacktickRun(text: string, from: number, length: number): number {
  let index = from;
  while (index < text.length) {
    if (text[index] !== "`") {
      index += 1;
      continue;
    }
    const runStart = index;
    while (index < text.length && text[index] === "`") index += 1;
    if (index - runStart === length) return runStart;
  }
  return -1;
}

/**
 * 先按 fenced code（``` / ~~~）切分源文，代码段原样保留。
 *
 * 未闭合的围栏按 CommonMark 语义视为“直到文末都是代码”，避免把残缺代码块
 * 当作正文改写。
 */
function splitFencedSegments(input: string): MarkdownSegment[] {
  const segments: MarkdownSegment[] = [];
  let prose = "";
  let codeLines: string[] | null = null;
  let fenceChar = "";
  let fenceLength = 0;

  const flushProse = () => {
    if (prose.length > 0) {
      segments.push({ isCode: false, text: prose });
      prose = "";
    }
  };

  for (const line of input.match(LINE_PATTERN) ?? []) {
    const content = line.replace(/\r?\n$/u, "");
    if (codeLines === null) {
      const opening = FENCE_OPEN_PATTERN.exec(content);
      const openingFence = opening?.[1];
      if (openingFence) {
        flushProse();
        fenceChar = openingFence.charAt(0);
        fenceLength = openingFence.length;
        codeLines = [line];
      } else {
        prose += line;
      }
      continue;
    }

    codeLines.push(line);
    const closing = FENCE_CLOSE_PATTERN.exec(content);
    const closingFence = closing?.[1];
    if (
      closingFence &&
      closingFence.charAt(0) === fenceChar &&
      closingFence.length >= fenceLength
    ) {
      segments.push({ isCode: true, text: codeLines.join("") });
      codeLines = null;
    }
  }

  if (codeLines !== null) {
    segments.push({ isCode: true, text: codeLines.join("") });
  }
  flushProse();
  return segments;
}

/** 把非围栏文本再按 inline code（`...`）切分。未闭合的反引号按普通文本处理。 */
function splitInlineCode(text: string): MarkdownSegment[] {
  const segments: MarkdownSegment[] = [];
  let index = 0;
  let proseStart = 0;

  while (index < text.length) {
    if (text[index] !== "`") {
      index += 1;
      continue;
    }
    const runStart = index;
    while (index < text.length && text[index] === "`") index += 1;
    const runLength = index - runStart;
    const closeStart = findBacktickRun(text, index, runLength);
    if (closeStart < 0) continue;

    if (runStart > proseStart) {
      segments.push({ isCode: false, text: text.slice(proseStart, runStart) });
    }
    const codeEnd = closeStart + runLength;
    segments.push({ isCode: true, text: text.slice(runStart, codeEnd) });
    proseStart = codeEnd;
    index = codeEnd;
  }

  if (proseStart < text.length) {
    segments.push({ isCode: false, text: text.slice(proseStart) });
  }
  return segments;
}

/** 对段落前面的分隔线补空行，防止被误判为 setext 标题。 */
function fixSetextSeparators(text: string): string {
  return text.replace(
    /^(.+)\n---(\n|$)/gmu,
    (_, paragraph: string, tail: string) => `${paragraph}\n\n---${tail}`,
  );
}

/** 只对正文片段应用改写：重复字符截断与 LaTeX 括号归一。 */
function transformProse(text: string): string {
  let transformed = text.replace(
    /(.)\1{200,}/gu,
    (match, char: string) =>
      `${char.repeat(REPEATED_CHAR_LIMIT)}…[${match.length - REPEATED_CHAR_LIMIT} chars omitted]`,
  );
  transformed = transformed.replace(/\\\[([\s\S]*?)\\\]/gu, (_, body: string) => `$$${body}$$`);
  transformed = transformed.replace(/\\\(([\s\S]*?)\\\)/gu, (_, body: string) => `$${body}$`);
  return transformed;
}

/**
 * 预处理 Markdown 源文：
 * - 截断超长重复字符，避免恶意/异常内容撑爆渲染；
 * - 把 `\[...\]` 与 `\(...\)` 归一为 `$`/`$$` 公式语法；
 * - 为紧贴段落的分隔线补空行，防止被误判为 setext 标题。
 *
 * fenced code 与 inline code 内的内容必须与源文件一致，因此先按代码边界切分，
 * 三条规则只作用于代码之外的片段。
 */
export function normalizeMarkdownInput(input: string): string {
  return splitFencedSegments(input)
    .map((segment) => {
      if (segment.isCode) return segment.text;
      // setext 修正在 inline code 切分前执行：`---` 上一行即使包含行内代码，
      // 也仍属于正文段落，需要补空行。
      return splitInlineCode(fixSetextSeparators(segment.text))
        .map((inline) => (inline.isCode ? inline.text : transformProse(inline.text)))
        .join("");
    })
    .join("");
}
