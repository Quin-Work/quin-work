import type { DesktopPetPopupTail } from "@quin/shared";
import type { WindowRect } from "./desktopPetGeometry.js";

/** 尾巴尖端中心距卡片上下边缘的最小留白（px），避开 16px 圆角。 */
export const POPUP_TAIL_MIN_INSET = 16;

/** 无尾巴时的占位值；与气泡状态里的缺省语义一致。 */
export const NO_POPUP_TAIL: DesktopPetPopupTail = { side: "none", offset: 0 };

/**
 * 计算气泡指向宠物的尾巴几何。
 *
 * 方向：
 * - 气泡整体位于宠物可见区域右侧 → 尾巴在卡片左侧（side = "left"，朝左指）；
 * - 气泡整体位于左侧 → 尾巴在卡片右侧（side = "right"，朝右指）；
 * - 两侧都放不下被钳到工作区边缘（或与宠物水平重叠）→ 不显示尾巴。
 *
 * 纵向：
 * - 对齐宠物可见区域中心，换算成「相对气泡窗口顶部」的偏移；
 * - 钳制到卡片上下至少 minInset 的位置（shadowMargin 是窗口四周的透明槽），
 *   卡片过矮导致区间退化时取窗口高度中点。
 *
 * @param anchor 宠物可见区域（屏幕坐标）
 * @param panel 气泡窗口矩形（屏幕坐标）
 * @param gap 气泡与宠物之间的间距
 * @param shadowMargin 气泡窗口四周的透明阴影槽宽度
 * @param minInset 尾巴距卡片上下边缘的最小留白
 */
export function resolvePopupTailPlacement(
  anchor: WindowRect,
  panel: WindowRect,
  gap: number,
  shadowMargin: number,
  minInset: number = POPUP_TAIL_MIN_INSET,
): DesktopPetPopupTail {
  let side: DesktopPetPopupTail["side"];
  if (panel.x >= anchor.x + anchor.width + gap) {
    side = "left";
  } else if (panel.x + panel.width <= anchor.x - gap) {
    side = "right";
  } else {
    return { side: "none", offset: 0 };
  }

  const center = anchor.y + Math.round(anchor.height / 2) - panel.y;
  const min = shadowMargin + minInset;
  const max = panel.height - shadowMargin - minInset;
  const offset =
    max < min ? Math.round(panel.height / 2) : Math.min(Math.max(min, center), max);
  return { side, offset };
}

/** 比较两份尾巴几何是否等价；用于抑制拖拽期间的无意义广播。 */
export function isSamePopupTail(
  left: DesktopPetPopupTail | undefined,
  right: DesktopPetPopupTail | undefined,
): boolean {
  const a = left ?? NO_POPUP_TAIL;
  const b = right ?? NO_POPUP_TAIL;
  return a.side === b.side && a.offset === b.offset;
}
