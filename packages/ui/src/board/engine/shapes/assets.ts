import type { BoardStore } from "../store.js";
import type { BoardAssetRecord } from "./types.js";

/**
 * 图片资产的解码缓存（需求 N4 移植：Quickdraw `shapes.js` 的 assetImage）。
 *
 * 同一个 assetId 只解码一次；未就绪时返回 `null` 并通过 `onReady` 通知重绘——
 * 这正是"图片从磁盘进来"的异步边界，渲染层据此安排下一帧。
 */

interface CachedImage {
  img: HTMLImageElement;
  ready: boolean;
}

const imageCache = new Map<string, CachedImage>();

export function assetImage(
  store: Pick<BoardStore, "asset">,
  assetId: string,
  onReady?: (() => void) | undefined,
): HTMLImageElement | null {
  const cached = imageCache.get(assetId);
  if (cached) return cached.ready ? cached.img : null;
  const asset = store.asset(assetId) as BoardAssetRecord | null | undefined;
  if (!asset) return null;
  const img = new Image();
  const entry: CachedImage = { img, ready: false };
  imageCache.set(assetId, entry);
  img.onload = () => {
    entry.ready = true;
    onReady?.();
  };
  img.src = asset.src;
  return null;
}

/** 测试与换文档时清缓存（asset 记录被替换后旧图不该再被复用）。 */
export function resetBoardImageCache(): void {
  imageCache.clear();
}
