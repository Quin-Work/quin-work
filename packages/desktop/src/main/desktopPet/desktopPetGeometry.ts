export const PET_SOURCE_SIZE = 128;
export const PET_VISIBLE_ENVELOPE = { left: 13, top: 11, right: 119, bottom: 126 } as const;
export const PET_DEFAULT_PADDING = 8;
/** 透明窗口与宠物图片的比例：宠物图片占窗口 62.5%，四周留透明边距。 */
export const PET_WINDOW_RATIO = 1.6;

export interface WorkArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Envelope {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface WindowRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PetLayout {
  petScale: number;
  petSize: number;
  padding: number;
  windowSize: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * 按工作区高度解析宠物布局：
 * 1080p 下缩放约 0.9（宠物 115px），1440p 及以上封顶 1.0（128px），绝不放大。
 */
export function resolvePetLayout(workAreaHeight: number): PetLayout {
  const petScale = clamp((0.9 * workAreaHeight) / 1040, 0.8, 1.0);
  const petSize = Math.round(PET_SOURCE_SIZE * petScale);
  const windowSize = Math.round(petSize * PET_WINDOW_RATIO);
  return {
    petScale,
    petSize,
    padding: Math.round((windowSize - petSize) / 2),
    windowSize,
  };
}

export function resolveDisplayScale(workAreaHeight: number): number {
  return resolvePetLayout(workAreaHeight).petScale;
}

/** 透明窗口为正方形；宠物在窗口内居中，占 62.5%。 */
export function resolveWindowSize(workAreaHeight: number): { width: number; height: number } {
  const size = resolvePetLayout(workAreaHeight).windowSize;
  return { width: size, height: size };
}

/** 可见包络在屏幕上的矩形：窗口原点 + 透明边距 + 包络坐标 × 缩放。 */
export function resolveVisibleRect(
  win: WindowRect,
  layout: PetLayout,
  envelope: Envelope = PET_VISIBLE_ENVELOPE,
): WindowRect {
  return {
    x: win.x + layout.padding + Math.round(envelope.left * layout.petScale),
    y: win.y + layout.padding + Math.round(envelope.top * layout.petScale),
    width: Math.round((envelope.right - envelope.left) * layout.petScale),
    height: Math.round((envelope.bottom - envelope.top) * layout.petScale),
  };
}

/**
 * 窗口形状：只保留宠物可见包络对应的矩形区域。
 *
 * 透明窗口的大块 padding 在 DWM 合成下可能残留上一帧的低 alpha 像素，
 * 表现为宠物周围的小暗块。Windows/Linux 用原生窗口 region 直接裁掉
 * 包络外的区域，从系统层面消除这类残影；macOS 不调用 setShape。
 */
export function resolveWindowShape(
  layout: PetLayout,
  envelope: Envelope = PET_VISIBLE_ENVELOPE,
): Array<{ x: number; y: number; width: number; height: number }> {
  return [
    {
      x: layout.padding + Math.round(envelope.left * layout.petScale),
      y: layout.padding + Math.round(envelope.top * layout.petScale),
      width: Math.round((envelope.right - envelope.left) * layout.petScale),
      height: Math.round((envelope.bottom - envelope.top) * layout.petScale),
    },
  ];
}

/**
 * 可见包络相对窗口原点的四条边偏移。
 *
 * 右/下边由「左边 + 单独取整后的包络宽高」推导，与 `resolveVisibleRect`
 * 的取整方式保持一致；否则包络两端各自取整可能比整体取整多出 1px，
 * 钳制后贴边时会让可见区域溢出工作区 1px。
 */
function resolveEnvelopeOffsets(
  layout: PetLayout,
  envelope: Envelope,
): { left: number; top: number; right: number; bottom: number } {
  const left = layout.padding + Math.round(envelope.left * layout.petScale);
  const top = layout.padding + Math.round(envelope.top * layout.petScale);
  return {
    left,
    top,
    right: left + Math.round((envelope.right - envelope.left) * layout.petScale),
    bottom: top + Math.round((envelope.bottom - envelope.top) * layout.petScale),
  };
}

export function resolveDefaultWindowPosition(
  workArea: WorkArea,
  layout: PetLayout,
  envelope: Envelope = PET_VISIBLE_ENVELOPE,
): { x: number; y: number } {
  const offsets = resolveEnvelopeOffsets(layout, envelope);
  return {
    x: workArea.x + workArea.width - offsets.right - PET_DEFAULT_PADDING,
    y: workArea.y + workArea.height - offsets.bottom - PET_DEFAULT_PADDING,
  };
}

export function clampWindowPosition(
  win: WindowRect,
  workArea: WorkArea,
  layout: PetLayout,
  envelope: Envelope = PET_VISIBLE_ENVELOPE,
): { x: number; y: number } {
  const offsets = resolveEnvelopeOffsets(layout, envelope);
  return {
    x: Math.round(
      clamp(win.x, workArea.x - offsets.left, workArea.x + workArea.width - offsets.right),
    ),
    y: Math.round(
      clamp(win.y, workArea.y - offsets.top, workArea.y + workArea.height - offsets.bottom),
    ),
  };
}

/**
 * 计算锚定面板（如右键菜单）的位置：
 * 优先放在锚点右侧；右侧放不下改放左侧；两侧都放不下时贴工作区右缘。
 * 垂直方向与锚点居中，并钳制在工作区内。
 */
export function resolveAnchoredPanelPosition(
  anchor: WindowRect,
  panel: { width: number; height: number },
  workArea: WorkArea,
  gap = 8,
): { x: number; y: number } {
  let x = anchor.x + anchor.width + gap;
  if (x + panel.width > workArea.x + workArea.width) {
    x = anchor.x - panel.width - gap;
  }
  if (x < workArea.x) {
    x = workArea.x + workArea.width - panel.width;
  }
  const y = Math.min(
    Math.max(workArea.y, anchor.y + Math.round(anchor.height / 2) - Math.round(panel.height / 2)),
    workArea.y + workArea.height - panel.height,
  );
  return { x: Math.round(x), y: Math.round(y) };
}
