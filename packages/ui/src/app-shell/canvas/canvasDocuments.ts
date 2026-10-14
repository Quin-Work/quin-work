import type { CanvasDocument, CanvasDocumentSummary } from "@luan/services";

/**
 * 画布列表的状态变换（PRD-Luan-Work.md FR-20.3 的多画布）。
 *
 * 为什么要有这一层：列表是**从服务读来的快照**，而新建/重命名/删除都是"改完之后本地要立刻一致"的操作。
 * 每种做法都容易出问题——
 *
 * - 改完重新拉一次列表：多一次往返，而且中间那一下界面是旧的（用户会以为没生效）；
 * - 只改本地：与服务漂移（别处也建了一张，本地就少一条）。
 *
 * 这里的做法是：**用服务返回的那份文档去更新本地那一条**（服务是权威），并把排序规则显式写下来。
 * 纯函数，因此"重命名之后列表里那一条叫什么、排在哪"可以被逐条断言。
 */

/**
 * 列表排序：**最近更新的在前**。
 *
 * 与 `updatedAt` 而不是 `createdAt` 排：用户找画布时想的是"我最近动过的那张"。
 * `id` 兜底保证同时间戳时顺序稳定（否则两次渲染顺序不同，看起来像列表在跳）。
 */
export function sortCanvasSummaries(
  summaries: readonly CanvasDocumentSummary[],
): CanvasDocumentSummary[] {
  return [...summaries].sort(
    (left, right) => right.updatedAt.localeCompare(left.updatedAt) || left.id.localeCompare(right.id),
  );
}

/** 新建之后：插入并重排（服务已经落盘，这里只是把列表对齐）。 */
export function applyCreatedSummary(
  summaries: readonly CanvasDocumentSummary[],
  created: CanvasDocument,
): CanvasDocumentSummary[] {
  const next = summaries.filter((summary) => summary.id !== created.id);
  next.push(summarize(created));
  return sortCanvasSummaries(next);
}

/**
 * 重命名之后：只改那一条的 `name` 与 `updatedAt`。
 *
 * 拿服务返回的文档来改（而不是把新名字直接写进列表）：**服务顺手会更新 `updatedAt`**，
 * 而"重命名之后它跳到列表最前"正是用户期待的行为。
 */
export function applyRenamedSummary(
  summaries: readonly CanvasDocumentSummary[],
  renamed: CanvasDocument,
): CanvasDocumentSummary[] {
  const next = summaries.map((summary) =>
    summary.id === renamed.id ? summarize(renamed) : summary,
  );
  return sortCanvasSummaries(next);
}

/** 删除之后：移除那一条。删掉的不是当前这张时，列表与当前选中都要各自保持不变。 */
export function applyDeletedSummary(
  summaries: readonly CanvasDocumentSummary[],
  canvasId: string,
): CanvasDocumentSummary[] {
  return summaries.filter((summary) => summary.id !== canvasId);
}

function summarize(document: CanvasDocument): CanvasDocumentSummary {
  return {
    createdAt: document.createdAt,
    id: document.id,
    name: document.name,
    nodeCount: document.nodes.length,
    updatedAt: document.updatedAt,
  };
}

/**
 * 新画布的名字：`画布 2`、`画布 3`…（第一张沿用默认名时不需要数字）。
 *
 * 用"最小的未占用序号"而不是"现有条数 + 1"：删掉中间一张之后再建，序号不会撞上已有的名字。
 */
export function nextCanvasName(
  existingNames: readonly string[],
  fallbackName: string,
): string {
  const taken = new Set(existingNames.map((name) => name.trim()));
  if (!taken.has(fallbackName)) return fallbackName;
  for (let index = 2; index < 1_000; index += 1) {
    const candidate = `${fallbackName} ${index}`;
    if (!taken.has(candidate)) return candidate;
  }
  return `${fallbackName} ${Date.now()}`;
}
