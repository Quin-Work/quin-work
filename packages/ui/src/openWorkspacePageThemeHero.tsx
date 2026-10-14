import type { ReactNode } from "react";
import { cn } from "@/components/lib/utils.js";

/**
 * 欢迎页 / 引导页的主视觉（Quin Work 版）。
 *
 * 这一版**不再写死任何一家的品牌蓝**：底色与光晕全部取自主题 token
 * （`--color-background` / `--color-brand`，见 `styles.css` 的 `.quin-hero-panel` /
 * `.quin-hero-aurora`）。两条收益：
 *
 * 1. **跟随主题**：用户换主题包（FR-19/N5）或切明暗时，主视觉跟着换——不会出现
 *    "主题换了、欢迎页还是原来那套蓝"；
 * 2. **对比度由 token 保证**：文字颜色用 `text-foreground` / `text-foreground-subtle`，
 *    不必为每种底色各写一套十六进制（旧实现四套调色板正是在做这件事）。
 *
 * 动效只有一条极慢的漂移（36s、位移 3%），`prefers-reduced-motion: reduce` 下不动。
 */

interface ThemeHeroPalette {
  /** 主视觉容器（底色梯度）。 */
  panel: string;
  /** 光晕层（跟随主题色的三点径向渐变 + 漂移）。 */
  aurora: string;
  heading: string;
  description: string;
  /** 引导页用的两个底色（网格背景的深浅两色）。 */
  meshBase: string;
  meshLight: string;
  /** 引导页用的两个光斑。 */
  glowPrimary: string;
  glowSecondary: string;
}

/**
 * 一份实现覆盖所有主题：token 会自己随主题变。
 *
 * 保留这个 hook（而不是让调用方直接用类名）是因为引导页还需要**颜色值**去画网格，
 * 而那些值同样必须是 token 表达式而不是十六进制。
 */
export function useResolvedThemeHeroPalette(): ThemeHeroPalette {
  return {
    aurora: "quin-hero-aurora",
    description: "text-foreground-subtle",
    glowPrimary: "bg-[color-mix(in_oklab,var(--color-brand)_22%,transparent)] blur-3xl",
    glowSecondary: "bg-[color-mix(in_oklab,var(--color-brand)_14%,transparent)] blur-3xl",
    heading: "text-foreground",
    meshBase: "color-mix(in oklab, var(--color-brand) 8%, var(--color-background))",
    meshLight: "color-mix(in oklab, var(--color-brand) 26%, var(--color-background))",
    panel: "quin-hero-panel",
  };
}

/**
 * 把任意 CSS 颜色（含 `var(...)` 与 `color-mix(...)`）解析成 0–1 的 RGB 三元组。
 *
 * 引导页的网格背景是 canvas 画的，需要数值颜色；而主题 token 是 CSS 表达式、不是十六进制。
 * 之前那边直接按十六进制切片（`slice(1, 3)`），换成 token 会算出 NaN——所以这里用一次性元素
 * 让浏览器自己算：设 `color` 后读回 `getComputedStyle().color`（必定是 `rgb(...)` / `rgba(...)`）。
 * 解析不出来时返回白色（网格背景是装饰，宁可素一点也不能是 NaN 画出一片黑）。
 */
export function resolveThemeColorToRgb01(cssColor: string): [number, number, number] {
  const fallback: [number, number, number] = [1, 1, 1];
  if (typeof document === "undefined") return fallback;
  const probe = document.createElement("span");
  probe.style.color = cssColor;
  probe.style.display = "none";
  document.body.appendChild(probe);
  const computed = getComputedStyle(probe).color;
  probe.remove();
  const match = /rgba?\(([^)]+)\)/u.exec(computed);
  if (!match) return fallback;
  const parts = (match[1] ?? "").split(/[,\s/]+/u).filter((part) => part.length > 0);
  const [r, g, b] = parts.slice(0, 3).map((part) => Number.parseFloat(part) / 255);
  if (r === undefined || g === undefined || b === undefined) return fallback;
  if (![r, g, b].every((value) => Number.isFinite(value))) return fallback;
  return [r, g, b];
}

export function ThemeHeroVisual(props: {
  className?: string;
  contentClassName?: string;
  children?: ReactNode;
}) {
  const palette = useResolvedThemeHeroPalette();

  return (
    <div className={cn("relative overflow-hidden", palette.panel, props.className)}>
      {/* 光晕层：主题色驱动的慢漂移，减少动态偏好时由 CSS 关掉动画。 */}
      <div className={palette.aurora} />
      <div
        className={cn(
          "pointer-events-none absolute start-[-12%] top-[18%] h-[42rem] w-[42rem] rounded-full",
          palette.glowPrimary,
        )}
      />
      <div
        className={cn(
          "pointer-events-none absolute end-[-18%] bottom-[-14%] h-[36rem] w-[36rem] rounded-full",
          palette.glowSecondary,
        )}
      />
      {props.children ? (
        <div className={cn("relative z-10", props.contentClassName)}>{props.children}</div>
      ) : null}
    </div>
  );
}
