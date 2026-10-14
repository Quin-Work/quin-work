import { useEffect, useState } from "react";

/**
 * 手机 / 窄窗口判定（PRD FR-8.6「移动布局接通」、DESIGN.md「移动远控保持单列 + 抽屉」）。
 *
 * 为什么要有它：此前 `isMobileViewport` 在四个调用点**硬编码 false**——于是 PWA 能装到手机上，
 * 装上去却仍然是桌面布局（输入框自动聚焦会弹键盘挡住正文、斜杠命令该收不收）。
 * 判定只做一件事，但必须是**一份**：多个地方各写一个断点，会出现"输入框当手机、侧栏当桌面"的错配。
 *
 * 三条取舍：
 * - **断点取 767px**：与 Tailwind 的 `md`（768）边界对齐，样式与行为用同一个分界，不会差 1px 打架；
 * - **首帧就判**：`useState` 初始化时读一次 `matchMedia`，否则手机上第一帧按桌面渲染再跳变；
 * - **没有 `window` 时判 false**（SSR / 测试环境）：桌面布局是"更完整"的那一版，降级到它不会少功能。
 */

/** 与 Tailwind `md` 对齐：≤767px 视为手机/窄窗口。 */
export const MOBILE_VIEWPORT_MAX_WIDTH = 767;

export const MOBILE_VIEWPORT_QUERY = `(max-width: ${MOBILE_VIEWPORT_MAX_WIDTH}px)`;

/** 纯判定：给宽度（含边界），返回是否单列 + 抽屉形态。 */
export function isMobileViewportWidth(width: number): boolean {
  return Number.isFinite(width) && width >= 0 && width <= MOBILE_VIEWPORT_MAX_WIDTH;
}

function readMatchMedia(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  try {
    return window.matchMedia(MOBILE_VIEWPORT_QUERY).matches;
  } catch {
    // 某些 WebView 会给 matchMedia 但查询语法受限；拿不到就当桌面，不阻断渲染。
    return false;
  }
}

export function useIsMobileViewport(): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(readMatchMedia);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    let query: MediaQueryList;
    try {
      query = window.matchMedia(MOBILE_VIEWPORT_QUERY);
    } catch {
      return;
    }
    const update = (): void => {
      setIsMobile(query.matches);
    };
    // 挂载后再对一次账：首次渲染与 effect 之间窗口可能已经被拖动（桌面端就是这样缩窄的）。
    update();
    query.addEventListener("change", update);
    return () => {
      query.removeEventListener("change", update);
    };
  }, []);

  return isMobile;
}
