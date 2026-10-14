import type { CanvasDocNodeKind } from "./canvasArtifactItem.js";

/**
 * **用户手动钉到画布上**的产物（PRD FR-20.15 的"一键上画布"）。
 *
 * 与"自动吸收当前会话产物"的区别，正是这一层存在的理由：
 * - 自动吸收的那批条目**跟着产物清单走**——产物没了（换会话、产物被清理），条目就消失；
 * - 用户**亲手**放上去的那件，是他整理画布的一部分，不该因为切了个会话就消失。
 *
 * 三条取舍：
 * - **存本地（localStorage）并按 scopeKey 分区**：与"上次看哪张画布"同一类——这是视图侧的事实，
 *   不是画布文档的事实；写成文档字段会让它跟着画布跑到别的机器/别的会话上；
 * - **按 id 去重**（同一件产物重复点"加到画布"不会出现两份）；
 * - **有上限**（默认 200）：没有上限的本地列表迟早会变成一份拖慢启动的清单；
 *   到上限时**丢最旧的**并在 UI 上提示（这里只如实截断，不假装成功）。
 */

const PINNED_ARTIFACTS_KEY_PREFIX = "quin-canvas-pinned:";
export const MAX_PINNED_ARTIFACTS = 200;

export interface CanvasPinnedArtifact {
  /** 产物条目 id（与 `CanvasArtifactItem.id` 同源，用于与自动同步区分去重）。 */
  readonly id: string;
  readonly title: string;
  /** 机器值种类：写进画布文档时据此落节点（见 `CanvasDocNodeKind`）。 */
  readonly docKind: CanvasDocNodeKind;
  /** 钉住的时刻（毫秒）：到上限时按它丢最旧的，也给 UI 排序用。 */
  readonly pinnedAtMs: number;
  readonly kindLabel?: string | undefined;
  readonly mimeType?: string | undefined;
  readonly path?: string | undefined;
  readonly sizeBytes?: number | undefined;
  readonly sourceSessionId?: string | undefined;
  readonly uri?: string | undefined;
}

export interface CanvasPinnedArtifactStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function pinnedArtifactsStorageKey(scopeKey: string): string {
  return `${PINNED_ARTIFACTS_KEY_PREFIX}${scopeKey}`;
}

const DOC_NODE_KINDS: ReadonlySet<string> = new Set([
  "board",
  "chart",
  "file",
  "html",
  "image",
  "markdown",
  "metrics",
  "table",
  "video",
]);

/** 单条记录的清洗：坏数据丢字段，不丢整条（用户钉过的东西不该因为一个字段坏了就消失）。 */
function parsePinnedArtifact(value: unknown): CanvasPinnedArtifact | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const record = value as Record<string, unknown>;
  const id = typeof record.id === "string" ? record.id.trim() : "";
  if (id === "") return undefined;
  const title = typeof record.title === "string" ? record.title.trim() : "";
  const docKind =
    typeof record.docKind === "string" && DOC_NODE_KINDS.has(record.docKind)
      ? (record.docKind as CanvasDocNodeKind)
      : "file";
  const pinnedAtMs = Number(record.pinnedAtMs);
  const stringField = (key: string): string | undefined => {
    const raw = record[key];
    return typeof raw === "string" && raw.trim() !== "" ? raw : undefined;
  };
  const numericField = (key: string): number | undefined => {
    const raw = Number(record[key]);
    return Number.isFinite(raw) && raw >= 0 ? raw : undefined;
  };
  return {
    docKind,
    id,
    pinnedAtMs: Number.isFinite(pinnedAtMs) && pinnedAtMs > 0 ? pinnedAtMs : 0,
    title: title === "" ? id : title,
    ...(stringField("kindLabel") === undefined ? {} : { kindLabel: stringField("kindLabel") }),
    ...(stringField("mimeType") === undefined ? {} : { mimeType: stringField("mimeType") }),
    ...(stringField("path") === undefined ? {} : { path: stringField("path") }),
    ...(stringField("sourceSessionId") === undefined
      ? {}
      : { sourceSessionId: stringField("sourceSessionId") }),
    ...(stringField("uri") === undefined ? {} : { uri: stringField("uri") }),
    ...(numericField("sizeBytes") === undefined ? {} : { sizeBytes: numericField("sizeBytes") }),
  };
}

/** 读钉住的产物：坏数据一律丢（读不出来就当没钉过），与画布其它本地偏好的策略一致。 */
export function readPinnedArtifacts(
  storage: CanvasPinnedArtifactStorage | undefined,
  scopeKey: string,
): readonly CanvasPinnedArtifact[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(pinnedArtifactsStorageKey(scopeKey));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const items: CanvasPinnedArtifact[] = [];
    for (const entry of parsed) {
      const item = parsePinnedArtifact(entry);
      if (item === undefined || seen.has(item.id)) continue;
      seen.add(item.id);
      items.push(item);
    }
    // 新的在前：UI 列表、上限截断都以它为准，避免"最旧的留在列表里、新的被丢"。
    return items.sort((left, right) => right.pinnedAtMs - left.pinnedAtMs);
  } catch {
    return [];
  }
}

export interface AddPinnedArtifactResult {
  readonly items: readonly CanvasPinnedArtifact[];
  /** 这次是否真的新增了（同一件再点一次是 `false`，UI 据此决定要不要提示）。 */
  readonly added: boolean;
  /** 因为到上限而被挤掉的条目 id（UI 如实告知，不静默丢）。 */
  readonly evictedId?: string | undefined;
}

export function addPinnedArtifact(input: {
  readonly artifact: Omit<CanvasPinnedArtifact, "pinnedAtMs"> & { readonly pinnedAtMs?: number };
  readonly now?: (() => number) | undefined;
  readonly scopeKey: string;
  readonly storage: CanvasPinnedArtifactStorage | undefined;
}): AddPinnedArtifactResult {
  const existing = readPinnedArtifacts(input.storage, input.scopeKey);
  if (existing.some((item) => item.id === input.artifact.id)) {
    return { added: false, items: existing };
  }
  const pinnedAtMs = input.artifact.pinnedAtMs ?? (input.now ?? Date.now)();
  const next = [{ ...input.artifact, pinnedAtMs }, ...existing];
  const kept = next.slice(0, MAX_PINNED_ARTIFACTS);
  const evicted = next.length > kept.length ? next[kept.length] : undefined;
  writePinnedArtifacts(input.storage, input.scopeKey, kept);
  bumpPinnedRevision();
  return {
    added: true,
    items: kept,
    ...(evicted === undefined ? {} : { evictedId: evicted.id }),
  };
}

export function removePinnedArtifact(input: {
  readonly id: string;
  readonly scopeKey: string;
  readonly storage: CanvasPinnedArtifactStorage | undefined;
}): readonly CanvasPinnedArtifact[] {
  const existing = readPinnedArtifacts(input.storage, input.scopeKey);
  const next = existing.filter((item) => item.id !== input.id);
  if (next.length !== existing.length) {
    writePinnedArtifacts(input.storage, input.scopeKey, next);
    bumpPinnedRevision();
  }
  return next;
}

function writePinnedArtifacts(
  storage: CanvasPinnedArtifactStorage | undefined,
  scopeKey: string,
  items: readonly CanvasPinnedArtifact[],
): void {
  if (!storage) return;
  try {
    storage.setItem(pinnedArtifactsStorageKey(scopeKey), JSON.stringify(items));
  } catch {
    // 写不进去（配额满/隐私模式）不该让"加到画布"整个失败：调用方按内存里的结果继续。
  }
}

/**
 * 默认存储：浏览器/渲染层的 `localStorage`。
 *
 * 读不到（测试环境、隐私模式、被策略禁用）就返回 `undefined`——
 * 调用方按"没有钉过任何东西"处理，而不是让画布打不开（与其它画布偏好的策略一致）。
 */
export function getCanvasPinnedStorage(): CanvasPinnedArtifactStorage | undefined {
  try {
    if (typeof localStorage === "undefined") return undefined;
    return localStorage;
  } catch {
    return undefined;
  }
}

/**
 * 修订号订阅（给 React 用）。
 *
 * 为什么需要：钉住之后画布要**立刻**看到那一件，而钉住的清单存在 localStorage 里，
 * 不是 React 状态。没有订阅的话，界面要等到"产物清单变化"这种无关的事件才重算。
 * 用一个模块级计数器 + 订阅者是最小的做法（与画布偏好的其它键不同，它需要跨组件通知）。
 */
let pinnedRevision = 0;
const pinnedListeners = new Set<() => void>();

export function pinnedArtifactsRevision(): number {
  return pinnedRevision;
}

export function subscribePinnedArtifacts(listener: () => void): () => void {
  pinnedListeners.add(listener);
  return () => {
    pinnedListeners.delete(listener);
  };
}

function bumpPinnedRevision(): void {
  pinnedRevision += 1;
  for (const listener of pinnedListeners) listener();
}
