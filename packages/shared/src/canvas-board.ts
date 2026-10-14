/**
 * 画板（Quickdraw 移植版）快照的**线格式**：引擎快照 ↔ 画布文档 `ui.board` 一节。
 *
 * 放在 shared 的原因与 image-generation 同一套：CLI/services/UI 都要说这条契约，
 * 而它只是一次形状转换（引擎的 `{ document: { store } }` ↔ 文档的 `{ version, records }`），
 * 不依赖 zod、不依赖 Node —— 谁都能引，也就不会出现两份实现漂移。
 */

export const BOARD_SNAPSHOT_VERSION = 1;

export interface BoardSnapshot {
  readonly version: typeof BOARD_SNAPSHOT_VERSION;
  readonly records: Record<string, Record<string, unknown>>;
}

/** 引擎快照（`{ document: { store: { id: record } } }`）→ 文档里的画板一节。 */
export function toBoardSnapshot(snapshot: {
  document?: { store?: Record<string, Record<string, unknown>> } | undefined;
}): BoardSnapshot {
  return {
    version: BOARD_SNAPSHOT_VERSION,
    records: snapshot.document?.store ?? {},
  };
}

/** 文档里的画板一节 → 引擎快照（喂回 `store.loadSnapshot`）。 */
export function fromBoardSnapshot(snapshot: BoardSnapshot): {
  document: { store: Record<string, Record<string, unknown>> };
} {
  return { document: { store: snapshot.records } };
}
