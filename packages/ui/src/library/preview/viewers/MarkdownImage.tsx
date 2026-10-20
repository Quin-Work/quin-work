import { useEffect, useState } from "react";

/** 已是可直接加载的地址，不需要经过附件解析。 */
export const PASSTHROUGH_IMAGE_SRC_PATTERN = /^(?:https?:|data:|blob:)/iu;

export interface MarkdownImageProps {
  src?: string;
  alt?: string;
  title?: string;
  resolveImageSrc?: (src: string) => Promise<string>;
}

/**
 * Markdown 图片：相对路径（`assets/<name>`）通过预览上下文解析为 data URL，
 * `http(s)` / `data` / `blob` 原样使用。
 */
export function MarkdownImage({ src, alt, title, resolveImageSrc }: MarkdownImageProps) {
  const [resolvedSrc, setResolvedSrc] = useState<string | undefined>(() => {
    if (!src) return undefined;
    if (!resolveImageSrc || PASSTHROUGH_IMAGE_SRC_PATTERN.test(src)) return src;
    return undefined;
  });

  useEffect(() => {
    // 先同步切到当前地址：src 变化时立即清掉上一张图的解析结果，避免旧图残留。
    setResolvedSrc(src);
    if (!src) return;
    if (!resolveImageSrc || PASSTHROUGH_IMAGE_SRC_PATTERN.test(src)) return;
    let cancelled = false;
    resolveImageSrc(src)
      .then((next) => {
        if (!cancelled) setResolvedSrc(next);
      })
      .catch(() => {
        // 解析失败时保留原始相对路径，交由浏览器尝试，不整块吞掉图片。
      });
    return () => {
      cancelled = true;
    };
  }, [resolveImageSrc, src]);

  return <img src={resolvedSrc} alt={alt} title={title} />;
}
