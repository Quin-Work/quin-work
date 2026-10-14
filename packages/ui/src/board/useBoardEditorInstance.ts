import { useEffect, useMemo, useState, type RefObject } from "react";
import { syncArtifactRecords } from "@/board/boardArtifactSync.js";
import type { CanvasArtifactItem } from "@/app-shell/canvas/canvasArtifactItem.js";
import { BoardEditor } from "@/board/engine/editor/Editor.js";
import { BoardStore } from "@/board/engine/store.js";
import { boardStorageKey } from "@/board/useBoardSnapshotSave.js";
import { snapshotForStore, type BoardCanvasPersistence } from "@/board/useBoardCanvasPersistence.js";

/**
 * 画板实例的所有权：store 的创建与载入（localStorage 回落 / Host 文档快照）、
 * 引擎的创建与销毁、产物条目 → artifact 记录的同步，都收在这个 hook 里。
 * 宿主只拿 `editor` / `store` 两个句柄与 `bumpVersion`。
 */
export function useBoardEditorInstance(input: {
  readonly appearance: { readonly background: import("@/board/engine/index.js").BoardGridId; readonly theme: "light" | "dark" };
  readonly containerRef: RefObject<HTMLDivElement | null>;
  readonly items: readonly CanvasArtifactItem[];
  readonly overlayRef: RefObject<HTMLDivElement | null>;
  readonly persistence: BoardCanvasPersistence | undefined;
  readonly scopeKey: string;
  readonly background: import("@/board/engine/index.js").BoardGridId;
  readonly snap: boolean;
  readonly theme: "light" | "dark";
  readonly setSelection: (ids: readonly string[]) => void;
  readonly setTool: (tool: string) => void;
  readonly setZoom: (zoom: number) => void;
  readonly bumpVersion: () => void;
}): {
  readonly editor: BoardEditor | null;
  readonly store: BoardStore;
} {
  const {
    appearance,
    background,
    bumpVersion,
    containerRef,
    items,
    overlayRef,
    persistence,
    scopeKey,
    setSelection,
    setTool,
    setZoom,
    snap,
    theme,
  } =
    input;
  const [editor, setEditor] = useState<BoardEditor | null>(null);
  const store = useMemo(() => {
    const loaded = new BoardStore();
    const useHostDocument = persistence?.available === true;
    if (!useHostDocument) {
      try {
        const raw = window.localStorage.getItem(boardStorageKey(scopeKey));
        if (raw !== null) {
          loaded.loadSnapshot(JSON.parse(raw) as Parameters<BoardStore["loadSnapshot"]>[0]);
        }
      } catch (error) {
        console.warn("[board] 读取本地快照失败，按空画板继续", error);
      }
    }
    return loaded;
  }, [persistence, scopeKey]);

  // Host 文档里的快照（异步）：读回来之后整份换进 store（换文档会清空历史，这是对的）。
  useEffect(() => {
    if (persistence?.available !== true) return;
    let disposed = false;
    void persistence
      .load()
      .then((snapshot) => {
        if (disposed || snapshot === null) return;
        store.loadSnapshot(snapshotForStore(snapshot));
        bumpVersion();
      })
      .catch((error: unknown) => {
        console.warn("[board] 读取画布文档里的画板快照失败", error);
      });
    return () => {
      disposed = true;
    };
  }, [bumpVersion, persistence, store]);

  // 产物条目 → artifact 记录（条目清单变化时同步；位置沿用已存记录）。
  useEffect(() => {
    syncArtifactRecords(store, items);
    bumpVersion();
  }, [bumpVersion, items, store]);

  // 外观走增量同步（引擎有 setTheme / setGrid / setSnap），不重建引擎。
  useEffect(() => {
    editor?.setTheme(theme);
  }, [editor, theme]);

  useEffect(() => {
    editor?.setGrid(background);
  }, [background, editor]);

  useEffect(() => {
    editor?.setSnap(snap);
  }, [editor, snap]);

  useEffect(() => {
    const container = containerRef.current;
    if (container === null) return;
    const instance = new BoardEditor({
      container,
      store,
      theme: appearance.theme,
      grid: appearance.background,
      onArtifactLayout: (layout) => {
        const overlay = overlayRef.current;
        if (overlay === null) return;
        for (const item of layout) {
          const node = overlay.querySelector<HTMLElement>(`[data-board-artifact="${item.id}"]`);
          if (node === null) continue;
          node.style.transform = `translate(${item.x}px, ${item.y}px)`;
          node.style.zIndex = String(Math.round(item.z) + 1);
        }
      },
    });
    setEditor(instance);
    setZoom(instance.camera.z);
    setTool(instance.tool);
    setSelection([...instance.selection]);
    // 缩放指示、当前工具、选中集合都由引擎事件驱动：这三样是引擎的事实，界面只镜像。
    const unsubscribes = [
      instance.on("camera", () => setZoom(instance.camera.z)),
      instance.on("tool", () => setTool(instance.tool)),
      instance.on("selection", () => setSelection([...instance.selection])),
    ];
    return () => {
      for (const unsubscribe of unsubscribes) unsubscribe();
      instance.destroy();
      setEditor(null);
    };
  }, [appearance, bumpVersion, containerRef, overlayRef, setSelection, setTool, setZoom, store]);

  return { editor, store };
}
