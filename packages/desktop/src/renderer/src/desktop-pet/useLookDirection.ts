import { useEffect, useState } from "react";

/** 主进程下发的视线格：row 为视线图集行（9/10），col 为该行内的角度列。 */
export interface LookCell {
  row: number;
  col: number;
}

/**
 * 订阅主进程下发的视线格。
 *
 * active 为 false（动作行播放中）时返回 null，回落到当前动作的第一帧，
 * 避免视线格与动作帧叠加造成错位。
 *
 * 返回完整格子而不是单列号：视线分在 9/10 两行，渲染层需要行号才能选对图集行。
 */
export function useLookDirection(active: boolean): LookCell | null {
  const [cell, setCell] = useState<LookCell | null>(null);

  useEffect(() => {
    // preload 会缓存最近一次档位，订阅时立即补投；取消订阅返回给 React 清理。
    return window.desktopPet.onLookDirection((next: LookCell | null) => {
      setCell(next);
    });
  }, []);

  return active ? cell : null;
}
