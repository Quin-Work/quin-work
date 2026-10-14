import { useCallback, useMemo, useSyncExternalStore } from "react";
import {
  getCanvasPinnedStorage,
  pinnedArtifactsRevision,
  readPinnedArtifacts,
  subscribePinnedArtifacts,
} from "./canvasPinnedArtifacts.js";
import {
  addCanvasPin,
  removeCanvasPin,
  toggleCanvasPin,
  type CanvasPinResult,
  type CanvasPinTarget,
} from "./canvasPinArtifact.js";

/**
 * 「钉在画布上」的读写面（PRD FR-20.15），画布侧与产物侧共用。
 *
 * 清单存在 localStorage 里，**不是** React 状态，所以读要走订阅：照
 * `useBoardPinSelection` / `useCanvasArtifactItems` 的同一读法（`useSyncExternalStore` +
 * 模块级修订号）。没有订阅的话，钉完要等某个无关事件才看得见——产物侧按钮的
 * 「添加到画布 / 从画布移除」会在点下去之后停在旧状态上。
 *
 * 写只有这一条路径（`addCanvasPin` / `removeCanvasPin` / `toggleCanvasPin`）：
 * 画布侧钉选中的卡片、产物侧钉这一件，都写同一个清单、同一套上限规则。
 */
export function useCanvasPinArtifact(scopeKey: string): {
  /** 该 scopeKey 下已钉住的条目 id（按钮据此决定按钮是「添加」还是「移除」）。 */
  readonly pinnedIds: ReadonlySet<string>;
  readonly pin: (target: CanvasPinTarget) => CanvasPinResult;
  readonly unpin: (id: string) => CanvasPinResult;
  readonly toggle: (target: CanvasPinTarget) => CanvasPinResult;
} {
  const revision = useSyncExternalStore(
    subscribePinnedArtifacts,
    pinnedArtifactsRevision,
    pinnedArtifactsRevision,
  );

  const pinnedIds = useMemo(
    () =>
      new Set(
        readPinnedArtifacts(getCanvasPinnedStorage(), scopeKey).map((artifact) => artifact.id),
      ),
    // revision 代表清单内容；localStorage 的改动读不出引用变化。
    // eslint-disable-next-line react-hooks/exhaustive-deps -- revision 代表清单内容
    [revision, scopeKey],
  );

  const pin = useCallback(
    (target: CanvasPinTarget) =>
      addCanvasPin({ scopeKey, storage: getCanvasPinnedStorage(), target }),
    [scopeKey],
  );

  const unpin = useCallback(
    (id: string) => removeCanvasPin({ id, scopeKey, storage: getCanvasPinnedStorage() }),
    [scopeKey],
  );

  const toggle = useCallback(
    (target: CanvasPinTarget) =>
      toggleCanvasPin({ scopeKey, storage: getCanvasPinnedStorage(), target }),
    [scopeKey],
  );

  return { pin, pinnedIds, toggle, unpin };
}
