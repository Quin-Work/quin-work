/** 文档大纲条目；index 对应编辑器 DOM 中标题节点的出现顺序。 */
export interface MarkdownOutlineItem {
  readonly index: number;
  readonly level: number;
  readonly text: string;
}

/** ATX 标题：1-6 个 `#` 加空白；行尾连续的 `#` 属于可选闭合标记。 */
const HEADING_PATTERN = /^(#{1,6})[ \t]+(.+?)[ \t]*#*[ \t]*$/u;
const FENCE_PATTERN = /^[ \t]{0,3}(`{3,}|~{3,})/u;

/**
 * 从 Markdown 源文本提取 H1-H6 大纲。
 *
 * 围栏代码块内的 `#` 注释不会被误认为标题；内容为空或只有闭合 `#` 的标题跳过，
 * 因为没有可点击的语义文本。
 */
export function extractMarkdownOutline(markdown: string): MarkdownOutlineItem[] {
  if (!markdown) return [];
  const items: MarkdownOutlineItem[] = [];
  let fence: string | null = null;

  for (const line of markdown.split(/\r?\n/u)) {
    const fenceMatch = FENCE_PATTERN.exec(line);
    if (fenceMatch) {
      const marker = fenceMatch[1] ?? "";
      if (fence === null) fence = marker.charAt(0);
      else if (marker.charAt(0) === fence) fence = null;
      continue;
    }
    if (fence !== null) continue;

    const heading = HEADING_PATTERN.exec(line);
    if (!heading) continue;
    const text = (heading[2] ?? "").trim();
    if (!text) continue;
    items.push({ index: items.length, level: (heading[1] ?? "").length, text });
  }

  return items;
}
