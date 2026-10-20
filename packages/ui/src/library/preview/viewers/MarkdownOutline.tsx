import { useEffect, useId, useRef, useState } from "react";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import type { MarkdownOutlineItem } from "@/library/preview/viewers/markdownOutlineModel.js";

/** 迷你地图横线宽度：层级越深越短，与 WorkBuddy 16/12/8/6/6/6 对齐。 */
const TICK_WIDTHS: Record<number, number> = { 1: 16, 2: 12, 3: 8, 4: 6, 5: 6, 6: 6 };
const TICK_GAP = 18;

/**
 * 编辑器右侧的目录（WorkBuddy TOC 对齐）。
 *
 * 触发器是一张“每标题一根横线”的迷你地图；hover 100ms 展开 200px 面板，
 * 离开后保留 150ms 供鼠标移入面板。当前阅读位置对应横线高亮，点击标题跳转并闪烁定位。
 */
export function MarkdownOutline({
  items,
  activeIndex,
  onSelect,
}: {
  items: ReadonlyArray<MarkdownOutlineItem>;
  activeIndex: number | null;
  onSelect(item: MarkdownOutlineItem): void;
}) {
  const { intl } = useQuinIntl();
  const [open, setOpen] = useState(false);
  const openTimer = useRef<number | null>(null);
  const closeTimer = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const panelId = useId();

  useEffect(
    () => () => {
      if (openTimer.current !== null) window.clearTimeout(openTimer.current);
      if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Node && containerRef.current?.contains(target)) return;
      setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside, true);
    window.addEventListener("keydown", closeOnEscape, true);
    return () => {
      document.removeEventListener("pointerdown", closeOutside, true);
      window.removeEventListener("keydown", closeOnEscape, true);
    };
  }, [open]);

  if (items.length === 0) return null;

  const height = (items.length - 1) * TICK_GAP + 2;

  const handleMouseEnter = () => {
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    if (open) return;
    openTimer.current = window.setTimeout(() => setOpen(true), 100);
  };

  const handleMouseLeave = () => {
    if (openTimer.current !== null) window.clearTimeout(openTimer.current);
    if (!open) return;
    closeTimer.current = window.setTimeout(() => setOpen(false), 150);
  };

  return (
    <aside
      ref={containerRef}
      className="library-markdown-outline"
      aria-label={intl.formatMessage({ id: "library.editor.outline" })}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <button
        type="button"
        className="library-markdown-outline-trigger"
        aria-label={intl.formatMessage({ id: "library.editor.outline" })}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((current) => !current)}
      >
        <svg
          viewBox={`0 0 16 ${height}`}
          width={16}
          height={height}
          aria-hidden="true"
          focusable="false"
        >
          {items.map((item, index) => {
            const width = TICK_WIDTHS[item.level] ?? 6;
            return (
              <rect
                key={`${item.index}:${item.level}`}
                x={16 - width}
                y={index * TICK_GAP}
                width={width}
                height={2}
                rx={1}
                className={
                  index === activeIndex ? "library-markdown-outline-tick-active" : undefined
                }
              />
            );
          })}
        </svg>
      </button>

      {open ? (
        <div
          id={panelId}
          role="dialog"
          aria-label={intl.formatMessage({ id: "library.editor.outline" })}
          className="library-markdown-outline-panel"
        >
          <p className="library-markdown-outline-title">
            {intl.formatMessage({ id: "library.editor.outline" })}
          </p>
          <div className="library-markdown-outline-body">
            {items.map((item) => (
              <button
                key={`${item.index}:${item.level}`}
                type="button"
                className="library-markdown-outline-item"
                data-level={item.level}
                data-active={item.index === activeIndex || undefined}
                title={item.text}
                onClick={() => onSelect(item)}
              >
                {item.text || (
                  <span className="library-markdown-outline-empty">
                    {intl.formatMessage({ id: "library.editor.emptyHeading" })}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </aside>
  );
}
