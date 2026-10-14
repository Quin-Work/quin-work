import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Editor } from "@tiptap/react";
import {
  FileText,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Minus,
  Quote,
  Type,
} from "lucide-react";
import { useQuinIntl } from "@/i18n/IntlProvider.js";

/**
 * 「/」插入菜单（对齐 WorkBuddy 基础块列表）：
 * 段落内输入 `/` 触发，图标 + 名称 + 快捷键后缀；↑↓ 选择、Enter 应用、Esc 关闭。
 * 迁移自 Lexical 版（参考 .library-lexical-backup/LibrarySlashMenuPlugin.tsx）：
 * 触发正则、查询过滤、分组标题与键盘行为逐条对齐；定位改用
 * `editor.view.coordsAtPos` + 面板右缘钳制（Lexical 由 typeahead 插件内部接管定位）。
 * 触发条件是「`/` 位于段落开头或空白/`(` 之后」——段落里已有文字时同样会弹出（与参考实现一致）。
 */

type SlashKind =
  | "paragraph"
  | "h1"
  | "h2"
  | "h3"
  | "bullet"
  | "number"
  | "quote"
  | "code"
  | "divider";

interface SlashOption {
  kind: SlashKind;
  label: string;
  icon: typeof Type;
  shortcut: string;
}

interface SlashTrigger {
  /** `/query` 在文档中的区间（应用时删除）。 */
  from: number;
  to: number;
  /** 触发字符 `/` 的位置：`coordsAtPos` 定位用。 */
  anchor: number;
  query: string;
}

interface SlashMenu extends SlashTrigger {
  top: number;
  left: number;
}

/**
 * 与 Lexical `useBasicTypeaheadTriggerMatch("/", { minLength: 0, maxLength: 12 })` 同源：
 * `/` 前必须是行首、空白或 `(`，查询串最多 12 个字符且不含标点、空白与 `/`。
 * 逐字保留 Lexical 的构造方式与字符类写法（带 `u` 标志时会因 `\,` 这类转义报 Invalid escape）。
 */
const TRIGGER_PUNCTUATION = "\\.,\\+\\*\\?\\$\\@\\|#{}\\(\\)\\^\\-\\[\\]\\\\/!%'\"~=<>_:;";
const TRIGGER_VALID_CHARS = `[^/${TRIGGER_PUNCTUATION}\\s]`;
const SLASH_TRIGGER = new RegExp(`(^|\\s|\\()([/]((?:${TRIGGER_VALID_CHARS}){0,12}))$`);

const MENU_WIDTH = 256; // w-64
const MENU_MAX_HEIGHT = 320; // max-h-80
/** 菜单与面板边缘的最小间距。 */
const PANEL_MARGIN = 8;
/** 触发点滚出面板可视区的容差（对齐 Lexical useDynamicPositioning 的 6px）。 */
const ANCHOR_MARGIN = 6;
/** 菜单与光标所在行的间距。 */
const ANCHOR_GAP = 4;

export function LibrarySlashMenuPlugin({ editor }: { editor: Editor }) {
  const { intl } = useQuinIntl();
  const [menu, setMenu] = useState<SlashMenu | null>(null);
  const [highlighted, setHighlighted] = useState(0);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const allOptions = useMemo<SlashOption[]>(() => {
    const message = (id: string): string => intl.formatMessage({ id });
    return [
      {
        kind: "paragraph",
        label: message("library.editor.paragraph"),
        icon: Type,
        shortcut: "/wb",
      },
      { kind: "h1", label: message("library.editor.heading.h1"), icon: Heading1, shortcut: "/bt1" },
      { kind: "h2", label: message("library.editor.heading.h2"), icon: Heading2, shortcut: "/bt2" },
      { kind: "h3", label: message("library.editor.heading.h3"), icon: Heading3, shortcut: "/bt3" },
      {
        kind: "bullet",
        label: message("library.editor.bulletList"),
        icon: List,
        shortcut: "/wxlb",
      },
      {
        kind: "number",
        label: message("library.editor.numberList"),
        icon: ListOrdered,
        shortcut: "/yxlb",
      },
      { kind: "quote", label: message("library.editor.quote"), icon: Quote, shortcut: "/yy" },
      {
        kind: "code",
        label: message("library.editor.codeBlock"),
        icon: FileText,
        shortcut: "/dmbt",
      },
      { kind: "divider", label: message("library.editor.divider"), icon: Minus, shortcut: "/fgx" },
    ];
  }, [intl]);

  const options = useMemo<SlashOption[]>(() => {
    const query = menu?.query.trim().toLowerCase() ?? "";
    if (query === "") return allOptions;
    return allOptions.filter(
      (option) =>
        option.label.toLowerCase().includes(query) || option.shortcut.includes(`/${query}`),
    );
  }, [allOptions, menu?.query]);

  /** 读取光标前的 `/query`：不满足触发条件时返回 null（菜单收起）。 */
  const readTrigger = useCallback((): SlashTrigger | null => {
    if (!editor.isEditable || editor.view.composing) return null;
    const { selection } = editor.state;
    if (!selection.empty) return null;
    const { $from } = selection;
    const parent = $from.parent;
    if (!parent.isTextblock || parent.type.spec.code) return null;
    // 列表项内容模型要求段落打头：标题/引用在这里要么静默失败、要么抛 TransformError，
    // 因此列表项内不弹菜单（Lexical 版会直接替换掉整个列表）。
    for (let depth = $from.depth - 1; depth > 0; depth -= 1) {
      const name = $from.node(depth).type.name;
      if (name === "listItem" || name === "taskItem") return null;
    }
    const text = parent.textBetween(0, $from.parentOffset, undefined, "\uFFFC");
    const match = SLASH_TRIGGER.exec(text);
    if (!match) return null;
    const query = match[3] ?? "";
    const to = selection.from;
    const from = to - query.length - 1;
    return { from, to, anchor: from, query };
  }, [editor]);

  /** 锚点视口坐标 → 菜单位置；触发点滚出面板可视区时返回 null。 */
  const resolvePosition = useCallback(
    (anchor: number, menuHeight: number): { top: number; left: number } | null => {
      const { view } = editor;
      if (!view.dom.isConnected) return null;
      // 菜单是 fixed 浮层，只能按视口坐标钳制：内容列限宽居中后，必须先回溯到
      // 真正的滚动面板 .library-editor-scroll，否则菜单会越过面板右缘被裁切。
      const pane = view.dom.closest<HTMLElement>(".library-editor-scroll");
      const paneRect = pane?.getBoundingClientRect() ?? null;
      const coords = view.coordsAtPos(anchor);
      if (
        paneRect &&
        (coords.bottom < paneRect.top - ANCHOR_MARGIN ||
          coords.top > paneRect.bottom + ANCHOR_MARGIN)
      ) {
        return null;
      }
      const minLeft = (paneRect?.left ?? 0) + PANEL_MARGIN;
      const maxLeft = Math.max(
        minLeft,
        (paneRect?.right ?? window.innerWidth) - MENU_WIDTH - PANEL_MARGIN,
      );
      const left = Math.max(minLeft, Math.min(coords.left, maxLeft));
      const height = menuHeight > 0 ? Math.min(menuHeight, MENU_MAX_HEIGHT) : MENU_MAX_HEIGHT;
      const topEdge = (paneRect?.top ?? 0) + PANEL_MARGIN;
      const bottomEdge = (paneRect?.bottom ?? window.innerHeight) - PANEL_MARGIN;
      const belowTop = coords.bottom + ANCHOR_GAP;
      // 下方放不下且上方放得下时上翻（对齐 Lexical 的翻转策略），最后钳制回面板内。
      const flipped = belowTop + height > bottomEdge && coords.top - height - ANCHOR_GAP >= topEdge;
      const top = Math.max(
        topEdge,
        Math.min(
          flipped ? coords.top - height - ANCHOR_GAP : belowTop,
          Math.max(topEdge, bottomEdge - height),
        ),
      );
      return { top, left };
    },
    [editor],
  );

  const sync = useCallback((): void => {
    const trigger = readTrigger();
    if (!trigger) {
      setMenu(null);
      return;
    }
    const position = resolvePosition(trigger.anchor, menuRef.current?.offsetHeight ?? 0);
    setMenu(position ? { ...trigger, ...position } : null);
  }, [readTrigger, resolvePosition]);

  const closeMenu = useCallback((): void => {
    setMenu(null);
  }, []);

  const applyOption = useCallback(
    (option: SlashOption): void => {
      const live = readTrigger();
      // 菜单打开后文档可能被其他来源改动：区间失效时只收起菜单，不按旧坐标删除文本。
      if (!live || live.from !== menu?.from || live.to !== menu?.to) {
        setMenu(null);
        return;
      }
      // 先删 `/query` 再做块转换，选区落在原处，与 Lexical 版顺序一致。
      const chain = editor.chain().focus().deleteRange({ from: live.from, to: live.to });
      switch (option.kind) {
        case "paragraph":
          chain.setParagraph().run();
          break;
        case "h1":
          chain.toggleHeading({ level: 1 }).run();
          break;
        case "h2":
          chain.toggleHeading({ level: 2 }).run();
          break;
        case "h3":
          chain.toggleHeading({ level: 3 }).run();
          break;
        case "bullet":
          chain.toggleBulletList().run();
          break;
        case "number":
          chain.toggleOrderedList().run();
          break;
        case "quote":
          chain.toggleBlockquote().run();
          break;
        case "code":
          chain.setCodeBlock().run();
          break;
        case "divider":
          // 空段落会被 setHorizontalRule 换成分割线；后面没有块时再补一个空段落承接光标。
          chain.setHorizontalRule().run();
          break;
        default:
          break;
      }
      setMenu(null);
    },
    [editor, menu, readTrigger],
  );

  // 文档或选区任一变化都重算触发判定；失焦即收起。
  useEffect(() => {
    const handleChange = (): void => sync();
    editor.on("update", handleChange);
    editor.on("selectionUpdate", handleChange);
    editor.on("blur", closeMenu);
    return () => {
      editor.off("update", handleChange);
      editor.off("selectionUpdate", handleChange);
      editor.off("blur", closeMenu);
    };
  }, [closeMenu, editor, sync]);

  // 点击编辑器之外收起菜单（编辑器失焦不一定触发，如点击不可聚焦的空白）。
  useEffect(() => {
    const handleMouseDown = (event: MouseEvent): void => {
      // menuRef 只在浮层挂载时存在，可直接当「菜单是否打开」用，避免无谓的状态写入。
      if (!menuRef.current) return;
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (editor.view.dom.contains(target) || menuRef.current.contains(target)) return;
      setMenu(null);
    };
    document.addEventListener("mousedown", handleMouseDown, true);
    return () => document.removeEventListener("mousedown", handleMouseDown, true);
  }, [editor]);

  // 滚动 / 缩放时跟随锚点重算：触发点滚出可视区即收起（对齐 useDynamicPositioning）。
  useEffect(() => {
    let scheduled = false;
    const handleViewportChange = (): void => {
      if (scheduled) return;
      scheduled = true;
      window.requestAnimationFrame(() => {
        scheduled = false;
        sync();
      });
    };
    window.addEventListener("resize", handleViewportChange);
    document.addEventListener("scroll", handleViewportChange, true);
    return () => {
      window.removeEventListener("resize", handleViewportChange);
      document.removeEventListener("scroll", handleViewportChange, true);
    };
  }, [sync]);

  const selectedIndex = options.length === 0 ? -1 : Math.min(options.length - 1, highlighted);

  const stepHighlight = useCallback(
    (direction: 1 | -1): void => {
      const count = options.length;
      if (count === 0) return;
      setHighlighted((previous) => {
        const current = Math.min(count - 1, previous);
        return direction === 1 ? (current + 1) % count : (current - 1 + count) % count;
      });
    },
    [options.length],
  );

  // 查询串变化后高亮回到首项（对齐 Lexical 的 matchingString 变化重置）。
  useEffect(() => {
    setHighlighted(0);
  }, [menu?.query]);

  // 菜单开着时 ↑↓/Enter/Esc/Tab 的默认行为会移动光标或换行，需在捕获阶段拦下。
  useEffect(() => {
    if (!menu) return;
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.isComposing || event.keyCode === 229) return;
      const target = event.target;
      if (!(target instanceof Node) || !editor.view.dom.contains(target)) return;
      const selected = options[selectedIndex];
      const consume = (): void => {
        event.preventDefault();
        event.stopPropagation();
      };
      switch (event.key) {
        case "ArrowDown":
          consume();
          stepHighlight(1);
          break;
        case "ArrowUp":
          consume();
          stepHighlight(-1);
          break;
        case "Enter":
          if (!selected) return;
          consume();
          applyOption(selected);
          break;
        case "Tab":
          if (!selected) return;
          consume();
          applyOption(selected);
          break;
        case "Escape":
          consume();
          setMenu(null);
          break;
        default:
          break;
      }
    };
    document.addEventListener("keydown", handleKeyDown, true);
    return () => document.removeEventListener("keydown", handleKeyDown, true);
  }, [applyOption, editor, menu, options, selectedIndex, stepHighlight]);

  // 键盘移动高亮时把选项滚进浮层可视区（不触达浮层之外的滚动容器）。
  useEffect(() => {
    const item = itemRefs.current[selectedIndex];
    const container = menuRef.current;
    if (!item || !container) return;
    const itemRect = item.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    if (itemRect.top < containerRect.top) {
      container.scrollTop -= containerRect.top - itemRect.top;
    } else if (itemRect.bottom > containerRect.bottom) {
      container.scrollTop += itemRect.bottom - containerRect.bottom;
    }
  }, [options, selectedIndex]);

  if (!menu) return null;

  return createPortal(
    <div
      ref={menuRef}
      data-library-slash-menu
      role="listbox"
      aria-label={intl.formatMessage({ id: "library.slash.basicBlocks" })}
      className="fixed z-50 max-h-80 w-64 overflow-y-auto rounded-xl border border-border bg-popover p-1.5 shadow-xl"
      style={{ top: menu.top, left: menu.left }}
      // 浮层里的 mousedown 会先夺走编辑器焦点并触发 blur 收起菜单，点不到选项。
      onMouseDown={(event) => event.preventDefault()}
    >
      <p className="px-2 pb-1 pt-1.5 text-ui-xs font-medium text-foreground-subtle">
        {intl.formatMessage({ id: "library.slash.basicBlocks" })}
      </p>
      {options.map((option, index) => {
        const Icon = option.icon;
        return (
          <button
            key={option.kind}
            ref={(element) => {
              itemRefs.current[index] = element;
            }}
            type="button"
            role="option"
            aria-selected={index === selectedIndex}
            data-highlighted={index === selectedIndex || undefined}
            className={`flex h-9 w-full min-w-0 items-center gap-2.5 rounded-lg px-2 text-left text-ui-base text-foreground ${
              index === selectedIndex ? "bg-selected" : "hover:bg-surface-hover"
            }`}
            onMouseEnter={() => setHighlighted(index)}
            onClick={() => applyOption(option)}
          >
            <Icon className="size-4 shrink-0 text-foreground-subtle" aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate">{option.label}</span>
            <span className="shrink-0 text-ui-xs text-foreground-subtlest">{option.shortcut}</span>
          </button>
        );
      })}
    </div>,
    document.body,
  );
}
