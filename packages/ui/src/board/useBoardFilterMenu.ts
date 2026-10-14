import { useMemo } from "react";
import type { CanvasArtifactItem } from "@/app-shell/canvas/canvasArtifactItem.js";
import {
  boardKindOptions,
  boardSessionOptions,
  recordsOfKind,
  recordsOfSession,
  type BoardKindOption,
  type BoardSessionOption,
} from "./boardFilters.js";
import type { BoardEditor } from "./engine/editor/Editor.js";
import type { BoardStore } from "./engine/store.js";

/**
 * 顶栏那个「筛选」菜单的数据与动作（FR-20.17 / 20.25）。
 *
 * 两组做的都是同一件事：**选出某一批**（按种类、或按来源会话），而不是把别的藏起来——
 * 选中之后就能接着打标签 / 编组 / 隐藏 / 加入对话上下文，每一次筛选都变成一个可继续的动作。
 * 藏起来的做法还有个大问题：用户看不见的东西会突然消失，而他并不知道是筛选干的。
 *
 * 文案不在这里决定：调用方传 `label(id)` 进来（它才知道语言），于是这一层可以在没有 i18n 的用例里成立。
 */
export interface BoardFilterMenuState {
  readonly kindOptions: readonly BoardKindOption[];
  readonly selectKind: (kindId: string) => void;
  readonly selectSession: (sessionId: string) => void;
  readonly sessionOptions: readonly BoardSessionOption[];
}

export function useBoardFilterMenu(options: {
  readonly editor: BoardEditor | null;
  readonly items: readonly CanvasArtifactItem[];
  readonly label: (id: string) => string;
  readonly store: BoardStore;
  readonly version: number;
}): BoardFilterMenuState {
  const { editor, items, label, store, version } = options;

  const kindOptions = useMemo(
    () => boardKindOptions({ items, label, store }),
    [items, label, store, version],
  );
  const sessionOptions = useMemo(
    () => boardSessionOptions({ items, store }),
    [items, store, version],
  );

  const select = (ids: readonly string[]): void => {
    if (ids.length === 0) return;
    editor?.setSelection(ids);
  };

  return {
    kindOptions,
    selectKind: (kindId) => select(recordsOfKind({ items, kindId, store })),
    selectSession: (sessionId) => select(recordsOfSession({ items, sessionId, store })),
    sessionOptions,
  };
}
