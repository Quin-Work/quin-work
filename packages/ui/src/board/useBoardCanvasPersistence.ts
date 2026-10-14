import { useCallback, useMemo } from "react";
import type { CanvasDocument } from "@quin/services";
import { fromBoardSnapshot, toBoardSnapshot, type BoardSnapshot } from "@quin/shared";
import { useServices } from "@/hooks/useServices.js";
import type { BoardStore } from "./engine/store.js";

/**
 * 画板快照的**Host 文档持久化**（SPEC 第四节）。
 *
 * 画板与旧画布引擎共用同一份画布文档：白板层的笔画与产物节点写进 `ui.board`，
 * 于是"产物在、笔画丢"这种半张画布不可能出现（详见 services/canvas/SPEC.md）。
 *
 * 三条纪律：
 * - **读改写在一个回合内完成**：`writeCanvas` 是整份覆盖，先读回当前文档再合并 `ui.board`，
 *   否则会把同时打开的其它界面写入的节点/分组覆盖掉；
 * - **文档不存在 ≠ 空画板**：`readCanvas` 返回 `null` 说明这张画布还没落盘，
 *   此时返回 `null` 快照（引擎按空画板起），而不是伪造一份空文档去写；
 * - **坏文档明确抛**：`CanvasDocumentError` 不吞——"这张画布坏了"和"这张画布是空的"必须分开。
 */

export interface BoardCanvasPersistence {
  /** 读回快照；没有落盘过（或没有文档存储）时为 `null`。 */
  readonly load: () => Promise<BoardSnapshot | null>;
  /** 写回快照（整份覆盖 `ui.board`）。 */
  readonly save: (snapshot: BoardSnapshot) => Promise<void>;
  readonly available: boolean;
}

export function useBoardCanvasPersistence(input: {
  readonly canvasId: string | undefined;
  readonly workspaceLabel: string | undefined;
}): BoardCanvasPersistence {
  const { canvasService } = useServices();
  const { canvasId, workspaceLabel } = input;

  const available = canvasService !== undefined && canvasId !== undefined && workspaceLabel !== undefined;

  const load = useCallback(async (): Promise<BoardSnapshot | null> => {
    if (!available || canvasService === undefined || canvasId === undefined || workspaceLabel === undefined) {
      return null;
    }
    const document = await canvasService.readCanvas({ canvasId, workspaceId: workspaceLabel });
    if (document === null) return null;
    return document.ui?.board ?? null;
  }, [available, canvasId, canvasService, workspaceLabel]);

  const save = useCallback(
    async (snapshot: BoardSnapshot): Promise<void> => {
      if (!available || canvasService === undefined || canvasId === undefined || workspaceLabel === undefined) {
        return;
      }
      const document = await canvasService.readCanvas({ canvasId, workspaceId: workspaceLabel });
      if (document === null) {
        // 还没落盘：交给画布文档的既有创建路径（第一次保存时建一个空文档再写）。
        // 名字必须是人能读的：曾经用 canvasId 当名字，下拉里就会出现
        // "C__Users_...-u7ob5d-0" 这种原始标识。
        await canvasService.createCanvas({
          id: canvasId,
          name: "默认画布",
          workspaceId: workspaceLabel,
        });
        const created = await canvasService.readCanvas({ canvasId, workspaceId: workspaceLabel });
        if (created === null) throw new Error(`建画布文档失败：${canvasId}`);
        await canvasService.writeCanvas({
          document: { ...created, ui: withBoardSection(created.ui, snapshot) },
        });
        return;
      }
      await canvasService.writeCanvas({
        document: { ...document, ui: withBoardSection(document.ui, snapshot) },
      });
    },
    [available, canvasId, canvasService, workspaceLabel],
  );

  return useMemo(() => ({ available, load, save }), [available, load, save]);
}

/** `ui` 一节的三个必填字段由文档模型保证；这里只覆盖 board，其余原样保留。 */
/** `ui` 一节的类型由文档模型给出；这里只覆盖 board，其余原样保留。 */
type CanvasUiSection = NonNullable<CanvasDocument["ui"]>;

function withBoardSection(
  ui: CanvasUiSection | undefined,
  snapshot: BoardSnapshot,
): CanvasUiSection {
  return {
    copies: ui?.copies ?? {},
    hidden: [...(ui?.hidden ?? [])],
    ...(ui?.groups === undefined ? {} : { groups: ui.groups }),
    board: snapshot,
  };
}

/** 引擎快照（宽形状）→ 文档一节；供宿主在保存时调用。 */
export function snapshotForDocument(store: BoardStore): BoardSnapshot {
  return toBoardSnapshot(store.getSnapshot() as Parameters<typeof toBoardSnapshot>[0]);
}

/** 文档一节 → 引擎快照（宽形状）；供宿主在加载时调用。 */
export function snapshotForStore(snapshot: BoardSnapshot): Parameters<BoardStore["loadSnapshot"]>[0] {
  return fromBoardSnapshot(snapshot) as Parameters<BoardStore["loadSnapshot"]>[0];
}
