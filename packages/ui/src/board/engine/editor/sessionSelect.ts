import type { BoardEditor, BoardSession } from "./Editor.js";
import { duplicateSelectionRecords } from "./selection.js";
import { GRID_STEP } from "../palette.js";
import { SNAP_THRESHOLD_PX, otherBounds, recordBounds, snapMove, unionOfBounds } from "./snap.js";
import { movableIds } from "./locks.js";
import type { BoardBounds } from "../geometry.js";
export function beginSelect(
  editor: BoardEditor,
  event: PointerEvent,
  screen: { x: number; y: number },
  page: { x: number; y: number },
): void {
  const additive = event.shiftKey;
  const hit = editor.hitTest(page.x, page.y);
  if (hit === null) {
    editor.session = {
      type: "marquee",
      origin: page,
      base: [...editor.selection],
      additive,
      rect: null,
    };
    if (!additive) editor.setSelection([]);
    return;
  }
  // 点在已选中项上 → 进入搬动；否则先落到该形状（pointerup 时定选择）。
  if (editor.selection.has(hit.id) && !event.shiftKey) {
    beginTranslate(editor, page, event.altKey);
    return;
  }
  editor.session = {
    type: "pressing",
    page,
    start: screen,
    hit,
    additive,
    added: !editor.selection.has(hit.id),
  };
}

/** 按住后拖动 = 开始搬动（alt = 拖出副本）。 */
export function beginPressDrag(
  editor: BoardEditor,
  page: { x: number; y: number },
  altKey: boolean,
  boardPoint: { x: number; y: number },
): void {
  beginTranslate(editor, page, altKey);
  const session: BoardSession | null = editor.session;
  if (session?.type === "translating") dragTranslate(editor, session, boardPoint);
}

export function beginTranslate(
  editor: BoardEditor,
  page: { x: number; y: number },
  alt: boolean,
): void {
  const ids = movableIds(
    editor.store,
    alt ? duplicateSelectionRecords(editor.store, [...editor.selection], 0) : [...editor.selection],
  );
  const originals = new Map<string, { x: number; y: number }>();
  const moving: BoardBounds[] = [];
  for (const id of ids) {
    const record = editor.store.get(id);
    if (record === undefined) continue;
    originals.set(id, { x: record.x as number, y: record.y as number });
    const bounds = recordBounds(record);
    if (bounds !== null) moving.push(bounds);
  }
  // 吸附候选在拖动开始时算一次：拖动过程中它们不该变（自己不是自己的候选）。
  const others = editor.snap ? otherBounds(editor.store, new Set(ids)) : [];
  editor.store.beginBatch();
  editor.session = {
    type: "translating",
    ids,
    originals,
    start: page,
    last: page,
    alt,
    copies: ids,
    movingBounds: unionOfBounds(moving),
    others,
  };
}

export function dragTranslate(
  editor: BoardEditor,
  session: Extract<BoardSession, { type: "translating" }>,
  page: { x: number; y: number },
): void {
  // 位移按页面坐标计算（originals 就是页面坐标）。
  const rawX = page.x - session.start.x;
  const rawY = page.y - session.start.y;
  // 吸附（FR-20.20）：阈值是屏幕像素、按缩放换算；网格只在网格开着时兜底。
  const snap = editor.snap
    ? snapMove({
        dx: rawX,
        dy: rawY,
        gridSize: editor.grid === "none" ? 0 : GRID_STEP,
        moving: session.movingBounds,
        others: session.others,
        threshold: SNAP_THRESHOLD_PX / editor.camera.z,
      })
    : { guideX: undefined, guideY: undefined, x: rawX, y: rawY };
  editor.guides = { x: snap.guideX, y: snap.guideY };
  const dx = snap.x;
  const dy = snap.y;
  editor.store.transact(() => {
    for (const id of session.ids) {
      const original = session.originals.get(id);
      if (original === undefined) continue;
      editor.store.update(id, { x: original.x + dx, y: original.y + dy });
    }
  });
  (session as { last: { x: number; y: number } }).last = page;
  editor.requestRender();
}
