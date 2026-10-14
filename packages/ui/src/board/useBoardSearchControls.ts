import { useState } from "react";
import { findBoardMatches, nextMatchIndex } from "@/board/boardSearch.js";
import { centeredCameraFor } from "@/board/engine/editor/camera.js";
import { recordBounds } from "@/board/engine/editor/snap.js";
import type { BoardEditor } from "@/board/engine/editor/Editor.js";
import type { BoardStore } from "@/board/engine/store.js";

/**
 * 画板内搜索（FR-20.25）的状态与动作：查询词、命中游标、定位与翻页。
 * 官方布局没有长驻搜索条——搜索框由 dock ⋮ 菜单呼出，状态归这个 hook。
 */
export function useBoardSearchControls(input: {
  readonly editor: BoardEditor | null;
  readonly store: BoardStore;
}): {
  readonly changeQuery: (next: string) => void;
  readonly matchIndex: number;
  readonly matches: readonly string[];
  readonly nextMatch: () => void;
  readonly query: string;
  readonly searchOpen: boolean;
  readonly toggleSearch: () => void;
} {
  const { editor, store } = input;
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [matchIndex, setMatchIndex] = useState(0);

  /**
   * 搜索定位：把某个命中居中到视口**并选中它**——只居中不选中，用户还得自己找是哪一个。
   * 缩放不动：搜索是"带我去看看"，不是"帮我改视野"。
   */
  const locateMatch = (index: number, ids: readonly string[]): void => {
    if (editor === null || ids.length === 0) return;
    const id = ids[((index % ids.length) + ids.length) % ids.length];
    if (id === undefined) return;
    const record = store.get(id);
    if (record === undefined) return;
    const bounds = recordBounds(record);
    if (bounds !== null) {
      editor.setCamera(centeredCameraFor(bounds, editor.viewSize(), editor.camera.z));
    }
    editor.setSelection([id]);
    editor.requestRender();
  };

  const changeQuery = (next: string): void => {
    setQuery(next);
    setMatchIndex(0);
    // 输入即定位到第一个命中：旁边写着"命中 n 项"，但用户第一件想做的事是看到它在哪。
    if (next.trim() !== "") locateMatch(0, findBoardMatches(store, next));
  };

  const matches = query.trim() === "" ? [] : findBoardMatches(store, query);

  const nextMatch = (): void => {
    if (matches.length === 0) return;
    const index = nextMatchIndex(matchIndex, matches.length);
    setMatchIndex(index);
    locateMatch(index, matches);
  };

  return {
    changeQuery,
    matchIndex,
    matches,
    nextMatch,
    query,
    searchOpen,
    toggleSearch: () => setSearchOpen((open) => !open),
  };
}
