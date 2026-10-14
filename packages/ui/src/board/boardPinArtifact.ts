import type { CanvasPinnedArtifact } from "@/app-shell/canvas/canvasPinnedArtifacts.js";
import type { BoardRecord, BoardStore } from "./engine/store.js";

/**
 * 用户钉住的产物 → 画板记录（PRD FR-20.15）。
 *
 * 与 `boardArtifactSync`（自动吸收当前会话产物）的分工：
 * - 自动吸收的条目**跟着产物清单走**，清单里没有就移除；
 * - 这里产出的记录带 `pinned: true`，**永远不会被自动同步清掉**，位置也一直沿用用户的摆放。
 *
 * 两条刻意的规则：
 * - **按 `sourceId` 去重**：同一件产物重复点"加到画布"只会有一条记录（返回既有那条）；
 * - **自动落位挑空位**：钉进来时找一个不与既有记录重叠的位置，而不是叠在最上面那一张身上。
 */

/** 可钉的产物：本地清单那条记录的信息，**不需要**钉住时刻（那是清单侧的事）。 */
export type BoardPinnableArtifact = Omit<CanvasPinnedArtifact, "pinnedAtMs"> & {
  readonly pinnedAtMs?: number | undefined;
};

const PIN_WIDTH = 320;
const PIN_HEIGHT = 240;
const PIN_PADDING = 40;
const PIN_GAP = 24;
const PIN_COLUMNS = 4;
const PIN_MAX_ROWS = 64;

export function pinnedRecordId(artifactId: string): string {
  return `pinned:${artifactId}`;
}

/** 找一个未被占用的网格位（从左上开始按行扫）。 */
export function findFreePinSlot(store: BoardStore): { x: number; y: number } {
  const occupied = new Set(store.all().map((record) => `${record.x},${record.y}`));
  for (let row = 0; row < PIN_MAX_ROWS; row += 1) {
    for (let column = 0; column < PIN_COLUMNS; column += 1) {
      const candidate = {
        x: PIN_PADDING + column * (PIN_WIDTH + PIN_GAP),
        y: PIN_PADDING + row * (PIN_HEIGHT + PIN_GAP),
      };
      if (!occupied.has(`${candidate.x},${candidate.y}`)) return candidate;
    }
  }
  // 网格排满（极不可能）：退回右上角依次排，绝不与既有位置重叠判断混在一起。
  const count = store.all().length;
  return {
    x: PIN_PADDING + count * (PIN_WIDTH + PIN_GAP),
    y: PIN_PADDING,
  };
}

/** 钉一个产物到画布；已存在则原样返回（幂等）。 */
export function pinArtifactRecord(store: BoardStore, artifact: BoardPinnableArtifact): BoardRecord {
  const id = pinnedRecordId(artifact.id);
  const existing = store.get(id);
  if (existing !== undefined) return existing;

  const slot = findFreePinSlot(store);
  const record = {
    h: PIN_HEIGHT,
    id,
    pinned: true,
    rot: 0,
    sourceId: artifact.id,
    title: artifact.title,
    typeName: "artifact",
    w: PIN_WIDTH,
    x: slot.x,
    y: slot.y,
    z: store.maxZ() + 1,
  } as unknown as BoardRecord;
  store.put(record);
  return record;
}

/** 画布上**被用户钉住**的记录（自动吸收的那些不在内）。 */
export function listPinnedArtifactRecords(store: BoardStore): readonly BoardRecord[] {
  return store.all().filter((record) => record.pinned === true);
}

/** 用户取消钉住：只移除记录，留下的来源产物不受影响。 */
export function unpinArtifactRecord(store: BoardStore, artifactId: string): boolean {
  const id = pinnedRecordId(artifactId);
  if (store.get(id) === undefined) return false;
  store.remove([id]);
  return true;
}

/**
 * 选中项 → 可钉住的产物 id（FR-20.15 的入口判据）。
 *
 * 只有"自动吸收的产物记录"可以钉（有 `sourceId`、且还没被钉过）：
 * 普通图形、已经钉过的、以及没有来源句柄的记录都不在内——钉一个没有来源的东西没有意义。
 */
export function pinCandidateIds(records: readonly BoardRecord[]): readonly string[] {
  const ids: string[] = [];
  for (const record of records) {
    if (record.typeName !== "artifact" || record.pinned === true) continue;
    const sourceId = record.sourceId;
    if (typeof sourceId === "string" && sourceId !== "") ids.push(sourceId);
  }
  return ids;
}

/** 选中项里**已经钉住**的产物 id（用于"取消钉住"）。 */
export function unpinCandidateIds(records: readonly BoardRecord[]): readonly string[] {
  const ids: string[] = [];
  for (const record of records) {
    if (record.pinned !== true) continue;
    const sourceId = record.sourceId;
    if (typeof sourceId === "string" && sourceId !== "") ids.push(sourceId);
  }
  return ids;
}

export const PIN_ARTIFACT_GEOMETRY = {
  height: PIN_HEIGHT,
  gap: PIN_GAP,
  padding: PIN_PADDING,
  width: PIN_WIDTH,
} as const;
