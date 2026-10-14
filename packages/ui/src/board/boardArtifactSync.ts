import type { CanvasArtifactItem } from "@/app-shell/canvas/canvasArtifactItem.js";
import type { BoardRecord, BoardStore } from "./engine/store.js";

/**
 * 产物条目 → 画板记录（`typeName: "artifact"`）的同步。
 *
 * 两条刻意的规则：
 * - **位置沿用已存记录，新条目才自动网格排布**：产物是从会话里流进来的，用户摆好的位置不能被
 *   后来的新产物冲掉（那是"整理"按钮的活，不是自动行为的活）；
 * - **配对用 `sourceId`（条目 id）而不是记录 id**：记录 id 是 `artifact:<条目 id>` 由这里生成，
 *   按 sourceId 配对才能在条目暂时消失再回来时认出"还是同一件"；
 * - **`pinned: true` 的记录不参与清理**：那是用户手动钉住的（FR-20.15），
 *   自动同步只负责"自动吸收"的那一批。
 */

const BOARD_PADDING = 40;
const BOARD_CARD_WIDTH = 320;
const BOARD_CARD_HEIGHT = 240;
const BOARD_COLUMNS = 4;
const BOARD_GAP = 24;

export function syncArtifactRecords(store: BoardStore, items: readonly CanvasArtifactItem[]): void {
  const existing = store.all().filter((record) => record.typeName === "artifact");
  const bySource = new Map<string, BoardRecord>();
  for (const record of existing) {
    const sourceId = record.sourceId as string | undefined;
    if (sourceId !== undefined) bySource.set(sourceId, record);
  }
  const present = new Set(items.map((item) => item.id));
  for (const record of existing) {
    if (record.sourceId === undefined) continue;
    if (present.has(record.sourceId as string)) continue;
    // **用户钉住的记录不随产物清单消失**（FR-20.15）：它是用户亲手放上去的，
    // 切会话 / 产物被清理都不该把它扫走——要移除得由用户自己"取消钉住"。
    if (record.pinned === true) continue;
    store.remove([record.id]);
  }

  let column = 0;
  let row = 0;
  for (const item of items) {
    const id = `artifact:${item.id}`;
    if (bySource.has(item.id)) continue;
    store.put({
      id,
      typeName: "artifact",
      sourceId: item.id,
      title: item.title,
      x: BOARD_PADDING + column * (BOARD_CARD_WIDTH + BOARD_GAP),
      y: BOARD_PADDING + row * (BOARD_CARD_HEIGHT + BOARD_GAP),
      w: BOARD_CARD_WIDTH,
      h: BOARD_CARD_HEIGHT,
      rot: 0,
      z: store.maxZ() + 1,
    } as unknown as BoardRecord);
    column += 1;
    if (column >= BOARD_COLUMNS) {
      column = 0;
      row += 1;
    }
  }
}
