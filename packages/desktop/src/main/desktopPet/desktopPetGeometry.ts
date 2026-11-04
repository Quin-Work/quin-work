/** 图集单元格尺寸（源像素），与 @quin/shared 的 PET_ATLAS_CELL_* 一致。 */
export const PET_CELL_WIDTH = 192;
export const PET_CELL_HEIGHT = 208;
/** 角色在单元格内的可触达包络。 */
export const PET_VISIBLE_ENVELOPE = { left: 16, top: 8, right: 176, bottom: 194 } as const;
export const PET_DEFAULT_PADDING = 8;
/** 透明窗口与宠物图片的比例：宠物图片占窗口 62.5%，四周留透明边距。 */
export const PET_WINDOW_RATIO = 1.6;
/** 用户可调的大小倍率范围；1 = 当前基准大小（默认），2/3~4/3 对称可调。 */
export const PET_SIZE_FACTOR_MIN = 2 / 3;
export const PET_SIZE_FACTOR_MAX = 4 / 3;
export const PET_SIZE_FACTOR_DEFAULT = 1;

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

/** 源像素热区：[左, 上, 右, 下]，与 atlas-hitboxes.json 的单元格矩形一致。 */
export type SourceHitRect = readonly [number, number, number, number];

/**
 * 热区表的最小结构。
 *
 * 只声明几何计算需要的字段，避免本模块反向依赖热区控制器
 * （后者会引入 electron，纯函数测试将无法直接加载）。
 */
export interface RowHitboxTable {
  cellWidth: number;
  cellHeight: number;
  cells: Record<string, SourceHitRect>;
}

export interface PetLayout {
  petScale: number;
  /** 单元格高度在屏幕上的显示尺寸（以此为准计算窗口）。 */
  petSize: number;
  /** 单元格宽度在屏幕上的显示尺寸。 */
  cellWidth: number;
  /** 单元格在 petSize 方形区域内的水平偏移（窗口是正方形，单元格偏高）。 */
  cellOffsetX: number;
  padding: number;
  windowSize: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * 归一用户倍率：非有限数字（NaN/Infinity）回到默认 1，越界值钳制到 2/3~4/3。
 * 外部输入（设置文件/手改 IPC）不可信，布局计算前必须先收敛。
 */
export function normalizePetSizeFactor(value: number | undefined): number {
  if (value === undefined || !Number.isFinite(value)) return PET_SIZE_FACTOR_DEFAULT;
  return clamp(value, PET_SIZE_FACTOR_MIN, PET_SIZE_FACTOR_MAX);
}

/**
 * 按工作区高度与用户倍率解析宠物布局。
 * 1080p（工作区约 1040）默认倍率下单元格约 100×108、窗口 173；
 * 上界 1.2 只兜住 4K 等超大屏在 4/3 倍率下的极端放大，绝不无限放大。
 */
export function resolvePetLayout(
  workAreaHeight: number,
  sizeFactor: number = PET_SIZE_FACTOR_DEFAULT,
): PetLayout {
  const factor = normalizePetSizeFactor(sizeFactor);
  // 下界随倍率缩放，保证小屏 + 小倍率时仍能看清；上界不能压到 0.95，
  // 否则 1440p 上把滑块拉到 100%（4/3 倍）会被悄悄截断（0.72 × 4/3 ≈ 0.96）。
  const petScale = clamp(((0.62 * workAreaHeight) / 1240) * factor, 0.42 * factor, 1.2);
  const petSize = Math.round(PET_CELL_HEIGHT * petScale);
  const cellWidth = Math.round(PET_CELL_WIDTH * petScale);
  const windowSize = Math.round(petSize * PET_WINDOW_RATIO);
  return {
    petScale,
    petSize,
    cellWidth,
    cellOffsetX: Math.round((petSize - cellWidth) / 2),
    padding: Math.round((windowSize - petSize) / 2),
    windowSize,
  };
}

export function resolveDisplayScale(
  workAreaHeight: number,
  sizeFactor?: number,
): number {
  return resolvePetLayout(workAreaHeight, sizeFactor).petScale;
}

/** 透明窗口为正方形；宠物在窗口内居中，占 62.5%。 */
export function resolveWindowSize(
  workAreaHeight: number,
  sizeFactor?: number,
): { width: number; height: number } {
  const size = resolvePetLayout(workAreaHeight, sizeFactor).windowSize;
  return { width: size, height: size };
}

/** 可见包络在屏幕上的矩形：窗口原点 + 透明边距 + 包络坐标 × 缩放。 */
export function resolveVisibleRect(
  win: WindowRect,
  layout: PetLayout,
  envelope: Envelope = PET_VISIBLE_ENVELOPE,
): WindowRect {
  return {
    x: win.x + layout.padding + layout.cellOffsetX + Math.round(envelope.left * layout.petScale),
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
      x: layout.padding + layout.cellOffsetX + Math.round(envelope.left * layout.petScale),
      y: layout.padding + Math.round(envelope.top * layout.petScale),
      width: Math.round((envelope.right - envelope.left) * layout.petScale),
      height: Math.round((envelope.bottom - envelope.top) * layout.petScale),
    },
  ];
}

/**
 * 热区外扩并钳制在单元格范围内。
 *
 * alpha 包络紧贴身体，用户点在耳朵/手臂旁的边缘像素上会被判成穿透，
 * 外扩几像素换取命中容错。窗口形状与点击判定必须共用本函数，
 * 否则两者边界不一致会出现「看得到却点不到」或「点得到却被系统裁掉」。
 */
export function expandHitRect(
  rect: SourceHitRect,
  cellWidth: number,
  cellHeight: number,
  expandPx: number,
): [number, number, number, number] {
  return [
    Math.max(0, rect[0] - expandPx),
    Math.max(0, rect[1] - expandPx),
    Math.min(cellWidth, rect[2] + expandPx),
    Math.min(cellHeight, rect[3] + expandPx),
  ];
}

/**
 * 某一图集行所有帧热区（已外扩）的并集包围盒。
 *
 * 每帧角色的 alpha 包络不同（jumping 更高、sleeping 更矮、review 带平板更宽），
 * 行内取并集可保证播放任意帧时点击区域都在裁剪区域内。无数据时返回 null。
 */
export function unionRowHitRect(
  table: RowHitboxTable,
  row: number,
  expandPx: number,
): readonly [number, number, number, number] | null {
  if (!Number.isInteger(row) || row < 0) return null;
  const prefix = `${row}-`;
  let left = Number.POSITIVE_INFINITY;
  let top = Number.POSITIVE_INFINITY;
  let right = Number.NEGATIVE_INFINITY;
  let bottom = Number.NEGATIVE_INFINITY;
  for (const [key, rect] of Object.entries(table.cells)) {
    if (!key.startsWith(prefix)) continue;
    const expanded = expandHitRect(rect, table.cellWidth, table.cellHeight, expandPx);
    left = Math.min(left, expanded[0]);
    top = Math.min(top, expanded[1]);
    right = Math.max(right, expanded[2]);
    bottom = Math.max(bottom, expanded[3]);
  }
  if (!Number.isFinite(left) || !Number.isFinite(top)) return null;
  return [left, top, right, bottom];
}

/**
 * 按当前图集行裁剪窗口：该行所有帧热区并集的包围盒。
 *
 * 源像素边界用 floor/ceil 映射到屏幕像素，保证裁剪区域严格包含可点击区域；
 * 若用 round，边界可能各向内收 0.5px，形成 1px 的「JS 判定可点、系统先裁掉」窄带。
 * 热区表缺失、该行无数据或参数非法时回退静态包络，不抛错。
 */
export function resolveRowWindowShape(
  table: RowHitboxTable | null,
  row: number,
  layout: PetLayout,
  expandPx: number,
  fallbackEnvelope: Envelope = PET_VISIBLE_ENVELOPE,
): WindowRect[] {
  const union = table ? unionRowHitRect(table, row, expandPx) : null;
  if (!union) return resolveWindowShape(layout, fallbackEnvelope);
  const scale = layout.petScale;
  const x = layout.padding + layout.cellOffsetX + Math.floor(union[0] * scale);
  const y = layout.padding + Math.floor(union[1] * scale);
  const right = layout.padding + layout.cellOffsetX + Math.ceil(union[2] * scale);
  const bottom = layout.padding + Math.ceil(union[3] * scale);
  return [{ x, y, width: right - x, height: bottom - y }];
}

/**
 * 可见包络相对窗口原点的四条边偏移。
 *
 * 右/下边由「左边 + 单独取整后的包络宽高」推导，与 `resolveVisibleRect`
 * 的取整方式保持一致；否则包络两端各自取整可能比整体取整多出 1px，
 * 钳制后贴边时会让可见区域溢出工作区 1px。
 */
export function resolveEnvelopeOffsets(
  layout: PetLayout,
  envelope: Envelope,
): { left: number; top: number; right: number; bottom: number } {
  const left = layout.padding + layout.cellOffsetX + Math.round(envelope.left * layout.petScale);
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
