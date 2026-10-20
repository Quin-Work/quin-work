/**
 * WorkBuddy 风格 Markdown 扩展块的编解码。
 *
 * Lexical 不能直接识别 GFM 表格 / 公式 / Callout / details / 分栏这类多行结构，
 * 因此导入前先把它们编码成单行 `<quin-block data="base64">`，由自定义节点接管；
 * 导出时再还原成标准 Markdown / HTML。这样编辑器内是块级 UI，磁盘上仍是可读文本。
 */

export type MarkdownCustomBlockKind = "table" | "equation" | "callout" | "toggle" | "columns";

export interface MarkdownTableBlockData {
  readonly kind: "table";
  readonly rows: readonly (readonly string[])[];
  readonly header: boolean;
}

export interface MarkdownEquationBlockData {
  readonly kind: "equation";
  readonly tex: string;
}

export interface MarkdownCalloutBlockData {
  readonly kind: "callout";
  readonly variant: "note" | "tip" | "warning" | "caution";
  readonly text: string;
}

export interface MarkdownToggleBlockData {
  readonly kind: "toggle";
  readonly summary: string;
  readonly text: string;
}

export interface MarkdownColumnsBlockData {
  readonly kind: "columns";
  readonly columns: readonly string[];
}

export type MarkdownCustomBlockData =
  | MarkdownTableBlockData
  | MarkdownEquationBlockData
  | MarkdownCalloutBlockData
  | MarkdownToggleBlockData
  | MarkdownColumnsBlockData;

export const CUSTOM_BLOCK_TAG_REGEXP = /^<quin-block data="([A-Za-z0-9+/=]+)"><\/quin-block>$/u;

/** UTF-8 安全的 base64：避免 btoa 在中文内容上抛 InvalidCharacterError。 */
function encodeBase64(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function decodeBase64(value: string): string {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeCustomBlockTag(data: MarkdownCustomBlockData): string {
  return `<quin-block data="${encodeBase64(JSON.stringify(data))}"></quin-block>`;
}

export function decodeCustomBlockTag(encoded: string): MarkdownCustomBlockData | null {
  try {
    const parsed = JSON.parse(decodeBase64(encoded)) as MarkdownCustomBlockData;
    return isCustomBlockData(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function isCustomBlockData(value: unknown): value is MarkdownCustomBlockData {
  if (!value || typeof value !== "object") return false;
  const kind = (value as { kind?: unknown }).kind;
  return (
    kind === "table" ||
    kind === "equation" ||
    kind === "callout" ||
    kind === "toggle" ||
    kind === "columns"
  );
}

/** 各类型的默认数据；斜杠菜单插入时使用。 */
export function createDefaultCustomBlock(kind: MarkdownCustomBlockKind): MarkdownCustomBlockData {
  switch (kind) {
    case "table":
      return {
        kind,
        header: true,
        rows: [
          ["列 1", "列 2", "列 3"],
          ["", "", ""],
          ["", "", ""],
        ],
      };
    case "equation":
      return { kind, tex: "E = mc^2" };
    case "callout":
      return { kind, variant: "note", text: "在这里输入高亮内容" };
    case "toggle":
      return { kind, summary: "折叠标题", text: "折叠内容" };
    case "columns":
      return { kind, columns: ["第一栏内容", "第二栏内容"] };
  }
}

/** 表格单元格中的 `|` 与换行需要转义，避免破坏 GFM 表格。 */
function escapeTableCell(value: string): string {
  return value.replace(/\|/gu, "\\|").replace(/\r?\n/gu, " ");
}

function serializeTable(data: MarkdownTableBlockData): string {
  const rows = data.rows.length > 0 ? data.rows : [["", ""]];
  const headerCells = rows[0]!;
  const columnCount = Math.max(1, ...rows.map((row) => row.length));
  const normalizeRow = (row: readonly string[]) =>
    Array.from({ length: columnCount }, (_, index) => escapeTableCell(row[index] ?? ""));
  const header = `| ${normalizeRow(headerCells).join(" | ")} |`;
  const divider = `| ${Array.from({ length: columnCount }, () => "---").join(" | ")} |`;
  const body = rows.slice(1).map((row) => `| ${normalizeRow(row).join(" | ")} |`);
  return [header, divider, ...body].join("\n");
}

/** 自定义块 → 磁盘上的标准 Markdown / HTML。 */
export function serializeCustomBlock(data: MarkdownCustomBlockData): string {
  switch (data.kind) {
    case "table":
      return serializeTable(data);
    case "equation":
      return `$$\n${data.tex.trim()}\n$$`;
    case "callout": {
      const tag = data.variant.toUpperCase();
      const text = data.text
        .split(/\r?\n/u)
        .map((line) => `> ${line}`)
        .join("\n");
      return `> [!${tag}]\n${text}`;
    }
    case "toggle":
      return [
        "<details>",
        `<summary>${data.summary}</summary>`,
        "",
        data.text,
        "",
        "</details>",
      ].join("\n");
    case "columns":
      return [
        `<div data-quin-columns="${data.columns.length}">`,
        ...data.columns.map((column) => `<div data-quin-column>\n${column}\n</div>`),
        "</div>",
      ].join("\n");
  }
}

/** 判断一行是否为 GFM 表格行。 */
function isTableRow(line: string): boolean {
  const trimmed = line.trim();
  return trimmed.startsWith("|") && trimmed.endsWith("|") && trimmed.length > 2;
}

function isTableDivider(line: string): boolean {
  return /^\|(?:\s*:?-{3,}:?\s*\|)+\s*$/u.test(line.trim());
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/u, "").replace(/\|$/u, "");
  return trimmed.split(/(?<!\\)\|/u).map((cell) => cell.trim().replace(/\\\|/gu, "|"));
}

/**
 * 导入预处理：把多行扩展块编码成单行自定义标签。
 *
 * 围栏代码内的内容完全不参与；`<quin-block>` 标签原样透传，保证幂等。
 */
export function encodeCustomMarkdownBlocks(markdown: string): string {
  if (!markdown.includes("\n") && !markdown.startsWith("|")) return markdown;
  const lines = markdown.split(/\r?\n/u);
  const output: string[] = [];
  let fence: string | null = null;

  const pushTag = (data: MarkdownCustomBlockData) => output.push(encodeCustomBlockTag(data));

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]!;
    const fenceMatch = /^[ \t]{0,3}(`{3,}|~{3,})/u.exec(line);
    if (fenceMatch) {
      const marker = fenceMatch[1]!.charAt(0);
      if (fence === null) fence = marker;
      else if (marker === fence) fence = null;
      output.push(line);
      continue;
    }
    if (fence !== null) {
      output.push(line);
      continue;
    }

    if (CUSTOM_BLOCK_TAG_REGEXP.test(line.trim())) {
      output.push(line);
      continue;
    }

    // GFM 表格：header + divider + 若干表体行。
    if (isTableRow(line) && index + 1 < lines.length && isTableDivider(lines[index + 1]!)) {
      const rows: string[][] = [splitTableRow(line)];
      let cursor = index + 2;
      while (cursor < lines.length && isTableRow(lines[cursor]!)) {
        rows.push(splitTableRow(lines[cursor]!));
        cursor += 1;
      }
      pushTag({ kind: "table", rows, header: true });
      index = cursor - 1;
      continue;
    }

    // 公式：单行 $$...$$ 或多行块。
    const inlineEquation = /^\s*\$\$(.+?)\$\$\s*$/u.exec(line);
    if (inlineEquation) {
      pushTag({ kind: "equation", tex: inlineEquation[1]!.trim() });
      continue;
    }
    if (/^\s*\$\$\s*$/u.test(line)) {
      const body: string[] = [];
      let cursor = index + 1;
      while (cursor < lines.length && !/^\s*\$\$\s*$/u.test(lines[cursor]!)) {
        body.push(lines[cursor]!);
        cursor += 1;
      }
      if (cursor < lines.length) {
        pushTag({ kind: "equation", tex: body.join("\n").trim() });
        index = cursor;
        continue;
      }
    }

    // GitHub Alerts → callout。
    const calloutStart = /^\s*>\s*\[!(NOTE|TIP|WARNING|CAUTION|IMPORTANT)\]\s*$/iu.exec(line);
    if (calloutStart) {
      const variantRaw = calloutStart[1]!.toLowerCase();
      const variant: MarkdownCalloutBlockData["variant"] =
        variantRaw === "tip"
          ? "tip"
          : variantRaw === "warning" || variantRaw === "caution" || variantRaw === "important"
            ? "warning"
            : "note";
      const body: string[] = [];
      let cursor = index + 1;
      while (cursor < lines.length && /^\s*>/u.test(lines[cursor]!)) {
        body.push(lines[cursor]!.replace(/^\s*>\s?/u, ""));
        cursor += 1;
      }
      pushTag({ kind: "callout", variant, text: body.join("\n") });
      index = cursor - 1;
      continue;
    }

    // <details><summary>…</summary>…</details> → toggle。
    if (/^\s*<details>\s*$/iu.test(line)) {
      const body: string[] = [];
      let cursor = index + 1;
      while (cursor < lines.length && !/^\s*<\/details>\s*$/iu.test(lines[cursor]!)) {
        body.push(lines[cursor]!);
        cursor += 1;
      }
      if (cursor < lines.length) {
        const inner = body.join("\n");
        const summaryMatch = /<summary>([\s\S]*?)<\/summary>/iu.exec(inner);
        const summary = summaryMatch?.[1]?.trim() ?? "详情";
        const text = inner.replace(/<summary>[\s\S]*?<\/summary>/iu, "").trim();
        pushTag({ kind: "toggle", summary, text });
        index = cursor;
        continue;
      }
    }

    // 分栏 HTML → columns。
    const columnsStart = /^\s*<div\s+data-quin-columns="(\d+)"\s*>\s*$/iu.exec(line);
    if (columnsStart) {
      const columns: string[] = [];
      let cursor = index + 1;
      let depth = 1;
      while (cursor < lines.length && depth > 0) {
        const current = lines[cursor]!;
        if (/^\s*<div\s+data-quin-column\s*>/iu.test(current)) {
          depth += 1;
          const body: string[] = [];
          cursor += 1;
          while (cursor < lines.length && !/^\s*<\/div>\s*$/iu.test(lines[cursor]!)) {
            body.push(lines[cursor]!);
            cursor += 1;
          }
          columns.push(body.join("\n").trim());
          depth -= 1;
          cursor += 1;
          continue;
        }
        if (/^\s*<\/div>\s*$/iu.test(current)) {
          depth -= 1;
          cursor += 1;
          continue;
        }
        cursor += 1;
      }
      if (columns.length > 0) {
        pushTag({ kind: "columns", columns });
        index = cursor - 1;
        continue;
      }
    }

    output.push(line);
  }

  return output.join("\n");
}
