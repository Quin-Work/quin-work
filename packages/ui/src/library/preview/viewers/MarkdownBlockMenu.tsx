import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import {
  MARKDOWN_BLOCK_MENU_GROUPS,
  MARKDOWN_BLOCK_MENU_ITEMS,
  filterBlockMenuItems,
  type MarkdownBlockMenuActionId,
  type MarkdownBlockMenuItem,
} from "@/library/preview/viewers/markdownBlockMenuModel.js";

/** 顶部快捷宫格展示的块类型（对齐 WorkBuddy 的块选择器）。 */
const BLOCK_PICKER_IDS: ReadonlyArray<MarkdownBlockMenuActionId> = [
  "paragraph",
  "image",
  "video",
  "file",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "bullet",
  "number",
  "check",
  "quote",
  "code",
  "table",
  "equation",
  "callout",
  "toggle",
  "columns",
];

const BLOCK_PICKER_ITEMS = BLOCK_PICKER_IDS.flatMap((id) => {
  const item = MARKDOWN_BLOCK_MENU_ITEMS.find((candidate) => candidate.id === id);
  return item ? [item] : [];
});

/** 宫格中段落/标题用短标签，其余用图标。 */
function pickerLabel(item: MarkdownBlockMenuItem): string | null {
  if (item.id === "paragraph") return "T";
  if (/^h[1-6]$/u.test(item.id)) return item.id.toUpperCase();
  return null;
}

export interface MarkdownBlockMenuProps {
  /** 斜杠后的过滤词；「+」菜单传空串。 */
  query: string;
  /** 相对编辑器外壳的定位；由调用方按块/光标位置计算。 */
  position: { top: number; left: number };
  onSelect(item: MarkdownBlockMenuItem): void;
  onClose(): void;
  menuRef?: RefObject<HTMLDivElement | null>;
}

/**
 * 斜杠菜单与块左侧「+」共用的块菜单。
 *
 * 键盘事件挂在 window 捕获阶段：斜杠场景下焦点仍在 contenteditable，
 * 只有这样才能在 Enter 时阻止 Lexical 插入换行；「+」场景同样适用。
 */
export function MarkdownBlockMenu({
  query,
  position,
  onSelect,
  onClose,
  menuRef,
}: MarkdownBlockMenuProps) {
  const { intl } = useQuinIntl();
  const items = useMemo(() => filterBlockMenuItems(query), [query]);
  // 按分组重排后再做键盘索引，避免“基础块里的文本绘图”排到媒体组之后。
  const orderedItems = useMemo(
    () =>
      MARKDOWN_BLOCK_MENU_GROUPS.flatMap((group) =>
        items.filter((item) => item.group === group.id),
      ),
    [items],
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const localRef = useRef<HTMLDivElement | null>(null);
  const resolvedRef = menuRef ?? localRef;

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing) return;
      switch (event.key) {
        case "ArrowDown":
          event.preventDefault();
          event.stopPropagation();
          setActiveIndex((current) =>
            orderedItems.length === 0 ? 0 : (current + 1) % orderedItems.length,
          );
          break;
        case "ArrowUp":
          event.preventDefault();
          event.stopPropagation();
          setActiveIndex((current) =>
            orderedItems.length === 0
              ? 0
              : (current - 1 + orderedItems.length) % orderedItems.length,
          );
          break;
        case "Enter": {
          const item = orderedItems[activeIndex];
          if (!item) return;
          event.preventDefault();
          event.stopPropagation();
          onSelect(item);
          break;
        }
        case "Escape":
          event.preventDefault();
          event.stopPropagation();
          onClose();
          break;
        default:
          break;
      }
    };

    const handleMouseDown = (event: MouseEvent) => {
      const target = event.target;
      if (target instanceof Node && resolvedRef.current?.contains(target)) return;
      onClose();
    };

    window.addEventListener("keydown", handleKeyDown, true);
    document.addEventListener("mousedown", handleMouseDown, true);
    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
      document.removeEventListener("mousedown", handleMouseDown, true);
    };
  }, [activeIndex, onClose, onSelect, orderedItems, resolvedRef]);

  const style: CSSProperties = { top: position.top, left: position.left };

  return (
    <div
      ref={resolvedRef}
      role="menu"
      aria-label={intl.formatMessage({ id: "library.editor.menuTitle" })}
      className="library-markdown-block-menu"
      style={style}
      onMouseDown={(event) => event.preventDefault()}
    >
      {query.trim().length === 0 ? (
        <>
          <div className="library-markdown-block-picker">
            {BLOCK_PICKER_ITEMS.map((item) => {
              const Icon = item.icon;
              const label = pickerLabel(item);
              const text = item.label ?? intl.formatMessage({ id: item.labelKey ?? "" });
              return (
                <button
                  key={item.id}
                  type="button"
                  role="menuitem"
                  aria-label={text}
                  title={text}
                  className="library-markdown-block-picker-item"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => onSelect(item)}
                >
                  {label ? (
                    <span className="library-markdown-block-picker-label">{label}</span>
                  ) : (
                    <Icon className="size-4" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
          <div className="library-markdown-block-handle-separator" role="separator" />
        </>
      ) : null}
      {items.length === 0 ? (
        <p className="library-markdown-block-menu-empty">
          {intl.formatMessage({ id: "library.editor.menuEmpty" })}
        </p>
      ) : (
        MARKDOWN_BLOCK_MENU_GROUPS.map((group) => {
          const groupItems = items.filter((item) => item.group === group.id);
          if (groupItems.length === 0) return null;
          return (
            <div key={group.id} role="group" aria-label={intl.formatMessage({ id: group.labelKey })}>
              <p className="library-markdown-block-menu-group">
                {intl.formatMessage({ id: group.labelKey })}
              </p>
              {groupItems.map((item) => {
                const index = orderedItems.indexOf(item);
                const Icon = item.icon;
                const label = item.label ?? intl.formatMessage({ id: item.labelKey ?? "" });
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    data-active={index === activeIndex || undefined}
                    className="library-markdown-block-menu-item"
                    onMouseEnter={() => setActiveIndex(index)}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => onSelect(item)}
                  >
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate">{label}</span>
                    {item.shortcut ? (
                      <span className="library-markdown-block-menu-shortcut">
                        {item.shortcut}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          );
        })
      )}
    </div>
  );
}
