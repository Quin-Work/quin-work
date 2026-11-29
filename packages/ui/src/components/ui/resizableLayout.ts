import type { Layout } from "react-resizable-panels";

/**
 * 布局百分比之和应为 100。组宽极窄的某一帧，多个 collapsible 面板可能被一起折叠成全 0；
 * 这种布局一旦持久化，库每次挂载都会原样恢复且无法自愈（文件面板黑屏），读写时都要丢弃。
 */
export function isUsableLayout(layout: Layout | undefined): layout is Layout {
  if (!layout) return false;
  const sizes = Object.values(layout);
  if (sizes.length === 0 || !sizes.every(Number.isFinite)) return false;
  const total = sizes.reduce((sum, size) => sum + size, 0);
  return total > 99 && total < 101;
}
