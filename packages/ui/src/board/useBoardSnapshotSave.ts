import { useEffect } from "react";
import type { BoardStore } from "./engine/store.js";
import { snapshotForDocument, type BoardCanvasPersistence } from "./useBoardCanvasPersistence.js";

/**
 * 画板快照的持久化（防抖 600ms）与本地存储适配。
 *
 * **首选写进 Host 画布文档**（`persistence`，与产物节点同生共死）；宿主没有文档存储时
 * （Web / 远端）才回落到 localStorage——按 `scopeKey` 隔离、重启后还在，但它只在本机、不进分享。
 * 这段从画板宿主里搬出来，一是宿主顶着 400 行上限，二是"存哪、怎么存"本来就该自成一块。
 */

/** 本地偏好与本地快照共用的 storage：拿不到就没有（无 window 的环境），一切按默认走。 */
export function boardStorage(): Storage | undefined {
  return typeof window === "undefined" ? undefined : window.localStorage;
}

/** 本地快照的键：按 `scopeKey`（会话/工作区）隔离，重启后仍能对上是哪张画布。 */
export function boardStorageKey(scopeKey: string): string {
  return `quin:board:${scopeKey}`;
}

export function useBoardSnapshotSave(options: {
  readonly persistence?: BoardCanvasPersistence | undefined;
  readonly scopeKey: string;
  readonly store: BoardStore;
}): void {
  const { persistence, scopeKey, store } = options;
  useEffect(() => {
    let saveTimer = 0;
    const unsubscribe = store.listen(() => {
      window.clearTimeout(saveTimer);
      const useHostDocument = persistence?.available === true;
      saveTimer = window.setTimeout(() => {
        if (useHostDocument) {
          void persistence.save(snapshotForDocument(store)).catch((error: unknown) => {
            console.warn("[board] 保存画板快照到画布文档失败", error);
          });
          return;
        }
        try {
          window.localStorage.setItem(
            boardStorageKey(scopeKey),
            JSON.stringify(store.getSnapshot()),
          );
        } catch (error) {
          console.warn("[board] 保存本地快照失败", error);
        }
      }, 600);
    });
    return () => {
      window.clearTimeout(saveTimer);
      unsubscribe();
    };
  }, [persistence, scopeKey, store]);
}
