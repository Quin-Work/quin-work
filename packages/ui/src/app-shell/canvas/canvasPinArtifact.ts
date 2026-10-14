import { isHtmlArtifact } from "./canvasArtifactSize.js";
import type { CanvasArtifactItem, CanvasDocNodeKind } from "./canvasArtifactItem.js";
import {
  addPinnedArtifact,
  readPinnedArtifacts,
  removePinnedArtifact,
  type CanvasPinnedArtifact,
  type CanvasPinnedArtifactStorage,
} from "./canvasPinnedArtifacts.js";

/**
 * 从**产物侧**也能一键上画布（PRD FR-20.15）。
 *
 * 与 `canvasPinnedArtifacts.ts` 的分工（两个文件名只差词序，读代码时按这条区分）：
 * - 那个模块是**清单本身**：localStorage 读写、坏数据清洗、到上限截断；
 * - 这里回答另两件事——「这一件产物钉上去长什么样」与「这一次点击到底做了什么」。
 *   画布侧（`useBoardPinSelection`，从选中的卡片钉）与产物侧（`ArtifactCanvasPinButton`，
 *   从产物自己的按钮钉）共用同一份答案，不各写一遍。
 *
 * 上限的如实性也在这一层：`addPinnedArtifact` 到顶时丢**最旧的**，这里把被丢的那一件
 * 原样报出去（id + 标题），调用方据此提示用户——静默丢一件用户亲手放上去的东西是不能接受的。
 */

/** 一件可钉的产物：清单记录里除「钉住时刻」（由清单侧写）以外的全部字段。 */
export type CanvasPinTarget = Omit<CanvasPinnedArtifact, "pinnedAtMs">;

/**
 * 同一次运行里的同一件产物在画布上的条目 id。
 *
 * 两处必须是**同一个**口径：钉住的条目要与自动吸收的那条按 id 配对去重
 * （`useCanvasArtifactItems` 按 id 判「已经在画布上了」），
 * 否则一件产物会在画布上出现两份。
 */
export function workflowArtifactCanvasItemId(runId: string, artifactId: string): string {
  return `${runId}:${artifactId}`;
}

/**
 * 产物种类 → 画布文档的节点种类（写进画布文档时据此落节点）。
 *
 * 预置看板（chart / table / metrics / board）与 markdown 按 kind 一一对应；
 * `file` 要看 content type——一份 html 报告与一张 png 都是 `file` 产物，
 * 落成同一个节点会让画布文档丢掉它们的区别。
 */
export function canvasDocKindForArtifact(input: {
  readonly kind: string;
  readonly contentType?: string | undefined;
}): CanvasDocNodeKind {
  switch (input.kind) {
    case "board":
    case "chart":
    case "markdown":
    case "metrics":
    case "table":
      return input.kind;
    default:
      break;
  }
  if (isHtmlArtifact(input.contentType)) return "html";
  const mimeType = input.contentType?.split(";")[0]?.trim().toLowerCase() ?? "";
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("video/")) return "video";
  return "file";
}

/**
 * 画布条目 → 可钉记录（画布侧那条路径）。
 *
 * 条目可能已经不在 `items` 里（画布上还有它的记录，但产物清单刚刷新过）：
 * 那时只留 id 与标题，不编造句柄——句柄是后面「加入对话上下文」的依据，编不得。
 */
export function canvasPinTargetFromCanvasItem(input: {
  readonly id: string;
  readonly item?: CanvasArtifactItem | undefined;
}): CanvasPinTarget {
  const source = input.item?.source;
  const title = input.item?.title ?? input.id;
  return {
    docKind: source?.docKind ?? "file",
    id: input.id,
    kindLabel: source?.kindLabel ?? title,
    title,
    ...(source?.mimeType === undefined ? {} : { mimeType: source.mimeType }),
    ...(source?.path === undefined ? {} : { path: source.path }),
    ...(source?.sizeBytes === undefined ? {} : { sizeBytes: source.sizeBytes }),
    ...(source?.sourceSessionId === undefined ? {} : { sourceSessionId: source.sourceSessionId }),
    ...(source?.uri === undefined ? {} : { uri: source.uri }),
  };
}

/** 工作流产物 → 可钉记录（产物侧那条路径）。id 用画布条目的口径。 */
export function canvasPinTargetFromWorkflowArtifact(input: {
  readonly artifact: {
    readonly id: string;
    readonly kind: string;
    readonly title?: string | undefined;
    readonly contentType?: string | undefined;
    readonly bytes?: number | undefined;
    readonly sourcePath?: string | undefined;
  };
  /** 人话的种类名：清单里存的是给人看的标签，i18n 由接线处算好。 */
  readonly kindLabel: string;
  readonly runId: string;
  /** 产出它的会话（FR-20.17 的「按来源会话」筛选用）。 */
  readonly sourceSessionId?: string | undefined;
}): CanvasPinTarget {
  const { artifact } = input;
  return {
    docKind: canvasDocKindForArtifact({ contentType: artifact.contentType, kind: artifact.kind }),
    id: workflowArtifactCanvasItemId(input.runId, artifact.id),
    // 元数据缺席（老 CLI）时标题兜底到 id，与画布条目的写法一致。
    title: artifact.title?.trim() || artifact.id,
    kindLabel: input.kindLabel,
    ...(artifact.contentType === undefined ? {} : { mimeType: artifact.contentType }),
    ...(artifact.sourcePath === undefined ? {} : { path: artifact.sourcePath }),
    ...(artifact.bytes === undefined ? {} : { sizeBytes: artifact.bytes }),
    ...(input.sourceSessionId === undefined ? {} : { sourceSessionId: input.sourceSessionId }),
  };
}

export interface CanvasPinEviction {
  readonly id: string;
  readonly title: string;
}

export interface CanvasPinResult {
  /** 这次**实际**做了什么：`unchanged` = 清单本来就是这个状态（没写成，也就没什么可提示的）。 */
  readonly action: "pinned" | "unpinned" | "unchanged";
  /** 因为到上限被挤掉的那一件：**如实报出去**，让调用方提示用户，而不是静默丢最旧的。 */
  readonly evicted?: CanvasPinEviction | undefined;
}

/** 钉一件（幂等：已在清单里返回 `unchanged`）。 */
export function addCanvasPin(input: {
  readonly scopeKey: string;
  readonly storage: CanvasPinnedArtifactStorage | undefined;
  readonly target: CanvasPinTarget;
}): CanvasPinResult {
  // 先读一遍：被挤掉的那一件在被挤掉之前还在清单里，它的标题只有这一份。
  const before = readPinnedArtifacts(input.storage, input.scopeKey);
  const result = addPinnedArtifact({
    artifact: input.target,
    scopeKey: input.scopeKey,
    storage: input.storage,
  });
  if (!result.added) return { action: "unchanged" };
  const evictedId = result.evictedId;
  if (evictedId === undefined) return { action: "pinned" };
  const evicted = before.find((item) => item.id === evictedId);
  return {
    action: "pinned",
    evicted: { id: evictedId, title: evicted?.title ?? evictedId },
  };
}

/** 取消钉住（清单里没有这一件就是 `unchanged`，不假装改过什么）。 */
export function removeCanvasPin(input: {
  readonly id: string;
  readonly scopeKey: string;
  readonly storage: CanvasPinnedArtifactStorage | undefined;
}): CanvasPinResult {
  const before = readPinnedArtifacts(input.storage, input.scopeKey);
  if (!before.some((item) => item.id === input.id)) return { action: "unchanged" };
  removePinnedArtifact({ id: input.id, scopeKey: input.scopeKey, storage: input.storage });
  return { action: "unpinned" };
}

/**
 * 产物侧那枚按钮的语义：**看清单说话**，不看按钮自己以为的状态。
 *
 * 按钮显示的钉住态来自订阅，而清单可能被另一个窗口改过；方向按清单判，
 * 返回的结果才是这一次真正发生的事。
 */
export function toggleCanvasPin(input: {
  readonly scopeKey: string;
  readonly storage: CanvasPinnedArtifactStorage | undefined;
  readonly target: CanvasPinTarget;
}): CanvasPinResult {
  const existing = readPinnedArtifacts(input.storage, input.scopeKey);
  return existing.some((item) => item.id === input.target.id)
    ? removeCanvasPin({ id: input.target.id, scopeKey: input.scopeKey, storage: input.storage })
    : addCanvasPin(input);
}
