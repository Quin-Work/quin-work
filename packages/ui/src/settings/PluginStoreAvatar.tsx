import type { ReactNode } from "react";
import { PluginIcon } from "@/components/PluginIcon.js";
import { resolvePluginIconSource } from "@/lib/pluginIconSource.js";
import type { StorePluginItem } from "@/settings/pluginStoreListing.js";

/** 没有品牌图时按插件 id 生成稳定的字母色块（OpenAI 等市场清单不带图标）。 */
const MONOGRAM_COLORS = [
  "bg-[#e2564d]",
  "bg-[#e6963c]",
  "bg-[#5a9e6f]",
  "bg-[#4f83cc]",
  "bg-[#8a6fd1]",
  "bg-[#3aa6b9]",
  "bg-[#c2709b]",
] as const;

function monogramColorClass(seed: string): string {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) >>> 0;
  }
  return MONOGRAM_COLORS[hash % MONOGRAM_COLORS.length]!;
}

function monogramLetter(item: Pick<StorePluginItem, "name" | "id">): string {
  const source = item.name.trim() || item.id.trim();
  return (source[0] ?? "?").toUpperCase();
}

/**
 * 商店条目头像：listing.icon（仅 https）优先，加载失败或缺失时降级为
 * `bg-surface` 圆角方形容器中的中性 Blocks 图标，避免无图插件产生过多装饰色，
 * 并与真实图标的外层形态保持一致，防止图片加载失败时发生圆形/方形视觉跳变。
 * 设计稿的图标资源只是图形本身，外层语义化容器负责主题背景；对整张图片
 * dark:invert 会把 Android 绿色等品牌色反相，因此这里保留资源原始颜色。
 *
 * 有 pluginId 但没有品牌图时（例如 OpenAI 市场清单不带 icon），用插件名首字母 +
 * 按 id 哈希的稳定色块，让条目仍有可辨认的图标，而不是一片相同的灰方块。
 */
export function PluginStoreAvatar({
  item,
  className,
  iconClassName,
  fallbackIcon,
}: {
  item: Pick<StorePluginItem, "name" | "listing"> & Partial<Pick<StorePluginItem, "id">>;
  className?: string;
  iconClassName?: string;
  fallbackIcon?: ReactNode;
}) {
  const hasImage = Boolean(resolvePluginIconSource(item.id, item.listing?.icon));
  if (!hasImage && item.id) {
    return (
      <span
        aria-hidden="true"
        className={[
          "flex shrink-0 select-none items-center justify-center rounded-xl font-semibold text-white",
          monogramColorClass(item.id),
          className ?? "size-10",
        ].join(" ")}
      >
        {monogramLetter(item as Pick<StorePluginItem, "name" | "id">)}
      </span>
    );
  }
  return (
    <PluginIcon
      src={item.listing?.icon}
      pluginId={item.id}
      className={className}
      iconClassName={iconClassName}
      fallbackIcon={fallbackIcon}
    />
  );
}
