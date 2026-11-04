import { useEffect, useRef, useState } from "react";
import {
  PET_ATLAS_CELL_HEIGHT,
  PET_ATLAS_CELL_WIDTH,
  type PetAtlasRowSpec,
} from "@quin/shared";
import {
  ATLAS_IMAGE_PATH,
  atlasBackgroundStyle,
  frameIndexAt,
} from "./petAtlas.js";

interface PetAtlasPlayerProps {
  row: PetAtlasRowSpec;
  /** 静态行（视线）使用的列；null 表示正面。 */
  lookCol: number | null;
  /** 单元格显示宽度，高度按 192:208 等比换算。 */
  displayWidth: number;
  reducedMotion: boolean;
  /** 图集加载失败回调；由舞台转成 assetError 触发本次会话停用。 */
  onAssetError: () => void;
  /** 当前图集单元变化回调（动画帧或静态视线列变化时触发）。 */
  onFrameChange?: (row: number, col: number) => void;
}

/**
 * 图集切帧播放器。
 *
 * 用 background-position 播放静态图集：相比逐帧解码 WebP，
 * 没有帧解码与 DWM 合成残影，CPU 占用也更低。
 */
export function PetAtlasPlayer({
  row,
  lookCol,
  displayWidth,
  reducedMotion,
  onAssetError,
  onFrameChange,
}: PetAtlasPlayerProps) {
  const [frame, setFrame] = useState(0);
  const startedAtRef = useRef(0);
  const frameRef = useRef(0);
  // 回调放进 ref：舞台传的是内联函数，若直接入依赖数组会让图集预加载每次渲染都重跑。
  // 用 effect 同步而非渲染期赋值，避免并发渲染下被丢弃的那次渲染污染 ref。
  const onAssetErrorRef = useRef(onAssetError);
  const onFrameChangeRef = useRef(onFrameChange);
  useEffect(() => {
    onAssetErrorRef.current = onAssetError;
    onFrameChangeRef.current = onFrameChange;
  });

  // 预加载一次图集，失败时立刻上报，避免窗口里留下一块空白。
  useEffect(() => {
    const image = new Image();
    image.onerror = () => onAssetErrorRef.current();
    image.src = ATLAS_IMAGE_PATH;
    return () => {
      image.onerror = null;
    };
  }, []);

  useEffect(() => {
    // 换行时重置计时，避免沿用上一行的 phase 造成跳帧。
    startedAtRef.current = performance.now();
    frameRef.current = 0;
    setFrame(0);
    if (reducedMotion || row.static) return;
    let handle = 0;
    const tick = (now: number) => {
      const next = frameIndexAt(row, now - startedAtRef.current);
      if (next !== frameRef.current) {
        frameRef.current = next;
        setFrame(next);
      }
      handle = requestAnimationFrame(tick);
    };
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  }, [row, reducedMotion]);

  const col = row.static ? (lookCol ?? 0) : frame;

  // 上报当前图集单元：动画帧变化、换行或静态行切换视线列时，
  // 主进程据此查该单元格热区。
  useEffect(() => {
    onFrameChangeRef.current?.(row.row, col);
  }, [row.row, col]);

  const displayHeight = Math.round(
    (displayWidth * PET_ATLAS_CELL_HEIGHT) / PET_ATLAS_CELL_WIDTH,
  );

  return (
    <div
      aria-hidden="true"
      style={{
        width: displayWidth,
        height: displayHeight,
        backgroundImage: `url(${ATLAS_IMAGE_PATH})`,
        backgroundRepeat: "no-repeat",
        pointerEvents: "none",
        ...atlasBackgroundStyle(row.row, col, displayWidth),
      }}
    />
  );
}
