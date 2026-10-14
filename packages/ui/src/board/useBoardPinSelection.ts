import { useCallback, useMemo } from "react";
import type { CanvasArtifactItem } from "@/app-shell/canvas/canvasArtifactItem.js";
import { canvasPinTargetFromCanvasItem } from "@/app-shell/canvas/canvasPinArtifact.js";
import { useCanvasPinArtifact } from "@/app-shell/canvas/useCanvasPinArtifact.js";
import type { BoardRecord, BoardStore } from "./engine/store.js";
import {
  pinArtifactRecord,
  pinCandidateIds,
  unpinArtifactRecord,
  unpinCandidateIds,
} from "./boardPinArtifact.js";

/**
 * 「钉在画布上 / 取消钉住」（PRD FR-20.15）的选中态逻辑。
 *
 * 单独成 hook 而不是塞在画布宿主里：宿主已经顶着 400 行上限，
 * 而这一块**自成一体**（选中记录 → 候选 → 写本地清单 + 改板上记录），
 * 放在宿主里只会让"宿主编排"和"钉住语义"混在一起。
 *
 * 两条刻意的规则：
 * - **产物元信息从 `items` 里按 `sourceId` 取**：记录本身只有标题，没有句柄/种类/来源会话；
 *   取不到就退化成"只有标题的 file 卡片"（不编造句柄）；
 * - **钉住要两边都写**：本地清单（跨会话保留）+ 板上记录（立刻变成 `pinned`，
 *   自动同步不再扫它）。只写一边会出现"重启后消失"或"这次看不见"。
 *
 * ⚠ 本地清单那一半**不在这里写**：`useCanvasPinArtifact` 是画布侧与产物侧共用的读写面
 * （产物侧边栏那枚"添加到画布"按钮写的是同一份清单），上限与去重规则也因此只有一处。
 */
export function useBoardPinSelection(input: {
  readonly items: readonly CanvasArtifactItem[];
  readonly scopeKey: string;
  readonly selection: readonly string[];
  readonly store: BoardStore;
  /** 宿主的重渲染计数：记录内容变化时用它驱动重算。 */
  readonly version: number;
}) {
  const { items, scopeKey, selection, store, version } = input;
  const { pin, unpin } = useCanvasPinArtifact(scopeKey);

  const selectionRecords = useMemo(
    () => selection.map((id) => store.get(id)).filter((record) => record !== undefined),
    // version 代表记录内容；直接用 store 读不到变化。
    // eslint-disable-next-line react-hooks/exhaustive-deps -- version 代表记录内容
    [selection, store, version],
  );

  const pendingPinIds = useMemo(() => pinCandidateIds(selectionRecords), [selectionRecords]);
  const pendingUnpinIds = useMemo(() => unpinCandidateIds(selectionRecords), [selectionRecords]);

  const pinSelectionToCanvas = useCallback((): boolean => {
    if (pendingPinIds.length === 0) return false;
    for (const id of pendingPinIds) {
      const item = items.find((entry) => entry.id === id);
      const target = canvasPinTargetFromCanvasItem({
        id,
        ...(item === undefined ? {} : { item }),
      });
      pin(target);
      pinArtifactRecord(store, target);
    }
    return true;
  }, [items, pendingPinIds, pin, store]);

  const unpinSelectionFromCanvas = useCallback((): boolean => {
    if (pendingUnpinIds.length === 0) return false;
    for (const id of pendingUnpinIds) {
      unpin(id);
      unpinArtifactRecord(store, id);
    }
    return true;
  }, [pendingUnpinIds, unpin, store]);

  return {
    canPinToCanvas: pendingPinIds.length > 0,
    canUnpinFromCanvas: pendingUnpinIds.length > 0,
    pinSelectionToCanvas,
    unpinSelectionFromCanvas,
    /** 选中记录（工具的其它部分也用得上，避免各自再算一遍）。 */
    selectionRecords: selectionRecords as readonly BoardRecord[],
  };
}
