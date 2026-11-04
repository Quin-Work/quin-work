import {
  PET_ATLAS_CELL_HEIGHT,
  PET_ATLAS_CELL_WIDTH,
  PET_ATLAS_HEIGHT,
  PET_ATLAS_WIDTH,
  type PetAtlasRowSpec,
} from "@quin/shared";

/** 图集在渲染页中的资源路径（public/desktop-pet/atlas 下）。 */
export const ATLAS_IMAGE_PATH = "./desktop-pet/atlas/spritesheet.png";

/**
 * 按逐帧时长累加求当前帧。
 * 循环行对总时长取模；非循环行封顶在末帧；静态行恒为 0。
 */
export function frameIndexAt(row: PetAtlasRowSpec, elapsedMs: number): number {
  if (row.static || row.frames <= 0) return 0;
  const total = row.durationsMs.reduce((sum, value) => sum + value, 0);
  if (total <= 0) return 0;
  const time = row.loop ? Math.max(0, elapsedMs) % total : Math.min(Math.max(0, elapsedMs), total);
  let acc = 0;
  for (let index = 0; index < row.frames; index += 1) {
    acc += row.durationsMs[index] ?? 0;
    if (time < acc) return index;
  }
  return row.frames - 1;
}

/**
 * 生成切帧用的 background 样式。
 *
 * displayWidth 是单元格在屏幕上的显示宽度；图集整体按同一比例缩放，
 * 因此背景尺寸与偏移都要乘以该比例，避免 1px 累积错位。
 */
export function atlasBackgroundStyle(
  row: number,
  col: number,
  displayWidth: number,
): { backgroundSize: string; backgroundPosition: string } {
  const ratio = displayWidth / PET_ATLAS_CELL_WIDTH;
  return {
    backgroundSize: `${PET_ATLAS_WIDTH * ratio}px ${PET_ATLAS_HEIGHT * ratio}px`,
    backgroundPosition: `-${col * PET_ATLAS_CELL_WIDTH * ratio}px -${row * PET_ATLAS_CELL_HEIGHT * ratio}px`,
  };
}
