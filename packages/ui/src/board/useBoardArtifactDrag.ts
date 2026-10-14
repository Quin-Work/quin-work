import { useCallback, useEffect, useRef, useState } from "react";
import { artifactDragTargets } from "./boardArtifactSelection.js";
import type { BoardEditor } from "./engine/editor/Editor.js";
import {
  SNAP_THRESHOLD_PX,
  otherBounds,
  recordBounds,
  snapMove,
  unionOfBounds,
} from "./engine/editor/snap.js";
import { GRID_STEP } from "./engine/palette.js";
import { movableIds } from "./engine/editor/locks.js";
import type { BoardBounds } from "./engine/geometry.js";
import type { BoardStore } from "./engine/store.js";

/**
 * 产物卡片在画板上的选中与拖动。
 *
 * 为什么在宿主这一层做：卡片是 DOM（React 组件）盖在 canvas 上，事件被卡片自己吃掉，
 * 引擎的指针处理根本收不到。所以这里把**屏幕位移换算成页面位移**（除以相机缩放）后写回记录，
 * 走的是与引擎拖动形状同一条写路径（`store.update(id, { x, y })`）。
 *
 * 四个刻意的决定：
 * - **位移从"按下那一帧"重算**（不是逐帧累加）：吸附按绝对位移算才不会漂——逐帧累加会把
 *   前几帧的吸附量吃掉，越拖越歪。这与引擎拖形状的做法一致；
 * - **吸附与辅助线复用引擎的规则**（`editor/snap.ts`）：卡片和形状谁都不该有自己的一套手感，
 *   辅助线也画在同一张画布上（`editor.guides`）；
 * - **整段拖动是一个撤销步**：按下 `beginBatch()`、松开 `endBatch()`，否则撤销要按几十次才回到原位；
 * - **卡片里的交互控件不触发拖动**：按钮 / 播放器 / 沙箱 iframe 上的按下直接放行。
 */

export interface UseBoardArtifactDragOptions {
  readonly editor: BoardEditor | null;
  /** 拖动吸附开关（FR-20.20）。 */
  readonly snap: boolean;
  readonly store: BoardStore;
}

export interface BoardArtifactDrag {
  readonly draggingIds: readonly string[];
  readonly onCardPointerDown: (id: string, event: React.PointerEvent<HTMLElement>) => void;
}

interface DragSession {
  readonly bounds: BoardBounds | null;
  readonly ids: readonly string[];
  readonly originals: ReadonlyMap<string, { x: number; y: number }>;
  readonly others: readonly BoardBounds[];
  readonly pointerId: number;
  readonly startPage: { x: number; y: number };
}

/**
 * 卡片里自带交互控件（"在预览里打开"按钮、视频播放器、HTML 沙箱 iframe）：
 * 按在这些东西上不该顺手把整张卡片拖走，所以指针落在它们身上时不进入拖动。
 */
const INTERACTIVE_SELECTOR =
  "button, a, input, textarea, select, video, audio, iframe, [role='button'], [contenteditable='true']";

export function useBoardArtifactDrag({
  editor,
  snap,
  store,
}: UseBoardArtifactDragOptions): BoardArtifactDrag {
  const [draggingIds, setDraggingIds] = useState<readonly string[]>([]);
  const sessionRef = useRef<DragSession | null>(null);
  const listenersRef = useRef<(() => void) | null>(null);

  const finish = useCallback(() => {
    listenersRef.current?.();
    listenersRef.current = null;
    if (sessionRef.current !== null) {
      sessionRef.current = null;
      store.endBatch();
    }
    if (editor !== null) editor.guides = {};
    setDraggingIds([]);
  }, [editor, store]);

  useEffect(() => finish, [finish]);

  const onCardPointerDown = useCallback(
    (id: string, event: React.PointerEvent<HTMLElement>) => {
      if (editor === null || event.button !== 0) return;
      if (
        event.target instanceof HTMLElement &&
        event.target.closest(INTERACTIVE_SELECTOR) !== null
      ) {
        return;
      }
      const targets = artifactDragTargets({
        additive: event.shiftKey,
        clickedId: id,
        selection: [...editor.selection],
      });
      editor.setSelection(targets);
      // 选中照旧（锁定的记录仍然会被选中），但**搬动**跳过它们（FR-20.14）。
      const ids = movableIds(store, targets);
      if (ids.length === 0) return;

      const rect = editor.container.getBoundingClientRect();
      const toPage = (clientX: number, clientY: number) =>
        editor.screenToPage(clientX - rect.left, clientY - rect.top);
      const startPage = toPage(event.clientX, event.clientY);
      const originals = new Map<string, { x: number; y: number }>();
      const moving: BoardBounds[] = [];
      for (const target of ids) {
        const record = store.get(target);
        if (record === undefined) continue;
        originals.set(target, { x: record.x as number, y: record.y as number });
        const bounds = recordBounds(record);
        if (bounds !== null) moving.push(bounds);
      }
      sessionRef.current = {
        bounds: unionOfBounds(moving),
        ids,
        originals,
        others: snap ? otherBounds(store, new Set(ids)) : [],
        pointerId: event.pointerId,
        startPage,
      };
      setDraggingIds(ids);
      store.beginBatch();
      event.preventDefault();

      const onMove = (move: PointerEvent) => {
        const session = sessionRef.current;
        if (session === null || move.pointerId !== session.pointerId) return;
        const page = toPage(move.clientX, move.clientY);
        const rawX = page.x - session.startPage.x;
        const rawY = page.y - session.startPage.y;
        const snapped = snap
          ? snapMove({
              dx: rawX,
              dy: rawY,
              gridSize: editor.grid === "none" ? 0 : GRID_STEP,
              moving: session.bounds,
              others: session.others,
              threshold: SNAP_THRESHOLD_PX / editor.camera.z,
            })
          : { guideX: undefined, guideY: undefined, x: rawX, y: rawY };
        editor.guides = { x: snapped.guideX, y: snapped.guideY };
        store.transact(() => {
          for (const target of session.ids) {
            const original = session.originals.get(target);
            if (original === undefined) continue;
            store.update(target, { x: original.x + snapped.x, y: original.y + snapped.y });
          }
        });
        editor.requestRender();
      };
      const onUp = (up: PointerEvent) => {
        if (up.pointerId !== sessionRef.current?.pointerId) return;
        finish();
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
      listenersRef.current = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
      };
    },
    [editor, finish, snap, store],
  );

  return { draggingIds, onCardPointerDown };
}
