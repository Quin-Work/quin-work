import { useCallback, useEffect, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import type { Transaction } from "@tiptap/pm/state";
import { ChevronDown, Copy, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { toast } from "@/components/ui/toast.js";
import { logger } from "@/logger.js";

/**
 * 代码块浮动工具条（Tiptap 版，对齐 Lexical 版 WorkBuddy m3 样式）：
 * 悬停代码块、或光标落在代码块内时，在代码块顶部浮出「语言 ▾ | 复制 | 删除」。
 * 语言即时切换（setNodeMarkup，Markdown 围栏语言随之改变），复制走系统剪贴板，
 * 删除移除整个代码块。
 *
 * 迁移自 Lexical 版（参考 .library-lexical-backup/LibraryCodeBlockToolbar.tsx）：
 * Lexical 用节点 key 定位且只在选区变化时重算，Tiptap 只有文档位置，因此这里
 * 每次事务都重算光标锚点、按 transaction.mapping 平移悬停锚点，位置漂移和被删除
 * 的块都会自然失效。
 */

const CODE_BLOCK = "codeBlock";
const PLAINTEXT = "plaintext";
/** 语言候选与 Lexical 版逐项一致；都落在 lowlight common 语言集内（html 是 xml 的别名）。 */
const LANGUAGES = [
  "java",
  "typescript",
  "javascript",
  "python",
  "sql",
  "json",
  "html",
  "css",
  "shell",
  "markdown",
] as const;
/** 与 Lexical 版一致：固定宽度，同时作为按面板右缘钳制时的自身宽度。 */
const TOOLBAR_WIDTH = 240;
/** h-9(36px) + 4px 间隙：Lexical 版把浮条压在代码块上缘外侧。 */
const TOOLBAR_TOP_OFFSET = 40;
/** 鼠标从代码块移向浮条的容错窗口：进入浮条会取消清除，立即清除会导致按钮点不到。 */
const HIDE_DELAY_MS = 200;
/** 编辑面板（滚动容器）：内容列限宽居中，编辑器根节点不是面板边界。 */
const PANEL_SELECTOR = ".library-editor-scroll";
const ICON_BUTTON =
  "inline-grid size-7 place-items-center rounded-md text-foreground-subtle hover:bg-surface-hover";

interface Anchor {
  pos: number;
  top: number;
  left: number;
}

export function LibraryCodeBlockToolbar({ editor }: { editor: Editor }) {
  const { intl } = useQuinIntl();
  const [hoverAnchor, setHoverAnchor] = useState<Anchor | null>(null);
  const [caretAnchor, setCaretAnchor] = useState<Anchor | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const clearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // 事务回调与滚动回调需要读取锚点当前值：用 ref 镜像 state，避免在 setState 更新函数里读 DOM。
  // 锚点每次测量都是新对象，事务回调据此触发重渲染，语言标签才能跟着节点 attrs 刷新。
  const hoverAnchorRef = useRef<Anchor | null>(null);
  const caretAnchorRef = useRef<Anchor | null>(null);

  const cancelPendingClear = useCallback(() => {
    if (clearTimerRef.current !== null) {
      clearTimeout(clearTimerRef.current);
      clearTimerRef.current = null;
    }
  }, []);

  const setHover = useCallback((next: Anchor | null): void => {
    hoverAnchorRef.current = next;
    setHoverAnchor(next);
  }, []);

  const setCaret = useCallback((next: Anchor | null): void => {
    caretAnchorRef.current = next;
    setCaretAnchor(next);
  }, []);

  const scheduleClearHover = useCallback(() => {
    cancelPendingClear();
    clearTimerRef.current = setTimeout(() => setHover(null), HIDE_DELAY_MS);
  }, [cancelPendingClear, setHover]);

  /** 测量代码块 DOM 得到浮条位置：fixed 定位只能按视口坐标，横向必须钳在面板内，否则会压到导航栏。 */
  const measure = useCallback(
    (pos: number): Anchor | null => {
      const element = editor.view.nodeDOM(pos);
      if (!(element instanceof HTMLElement) || element.tagName !== "PRE") return null;
      const rect = element.getBoundingClientRect();
      const panel = editor.view.dom.closest(PANEL_SELECTOR)?.getBoundingClientRect() ?? null;
      let left = rect.left;
      if (panel) {
        // 上界再取 max 一次：面板本身窄于浮条时不产生反转区间。
        const maxLeft = Math.max(panel.left, panel.right - TOOLBAR_WIDTH);
        left = Math.min(Math.max(rect.left, panel.left), maxLeft);
      }
      return { pos, top: rect.top - TOOLBAR_TOP_OFFSET, left };
    },
    [editor],
  );

  /** 由 <pre> 反查代码块：posAtDOM(pre, 0) 落在块内容起点（块起点 +1），需向上回溯到 codeBlock 节点。 */
  const resolveCodeBlock = useCallback(
    (pre: HTMLElement): { pos: number; node: ProseMirrorNode } | null => {
      const $at = editor.state.doc.resolve(editor.view.posAtDOM(pre, 0));
      for (let depth = $at.depth; depth > 0; depth -= 1) {
        const node = $at.node(depth);
        if (node.type.name === CODE_BLOCK) return { pos: $at.before(depth), node };
      }
      // 空块或块边界上 posAtDOM 可能返回节点外侧的位置，此时节点在当前位置之后。
      const after = $at.nodeAfter;
      return after?.type.name === CODE_BLOCK ? { pos: $at.pos, node: after } : null;
    },
    [editor],
  );

  /** 光标在代码块内时的锚点：Lexical 版的触发方式（选区进入代码块即浮出）。 */
  const caretAnchorFromSelection = useCallback((): Anchor | null => {
    const { $head } = editor.state.selection;
    for (let depth = $head.depth; depth > 0; depth -= 1) {
      if ($head.node(depth).type.name === CODE_BLOCK) return measure($head.before(depth));
    }
    return null;
  }, [editor, measure]);

  useEffect(() => {
    const handleTransaction = ({ transaction }: { transaction: Transaction }): void => {
      // 光标锚点每次事务重算：节点被删除、位置漂移（前后文本增删）都能自愈；
      // 重测得到的新对象同时驱动重渲染，语言标签随之刷新。
      setCaret(caretAnchorFromSelection());
      if (!transaction.docChanged) return;
      const hovered = hoverAnchorRef.current;
      // 悬停锚点按映射平移后重新测量；块被删除时 measure 返回 null 即隐藏。
      if (hovered) setHover(measure(transaction.mapping.map(hovered.pos)));
    };
    editor.on("transaction", handleTransaction);
    return () => {
      editor.off("transaction", handleTransaction);
    };
  }, [caretAnchorFromSelection, editor, measure, setCaret, setHover]);

  useEffect(() => {
    const root = editor.view.dom;
    const handlePointerMove = (event: PointerEvent): void => {
      // 菜单打开时不改写锚点，否则菜单会跟着鼠标一起消失。
      if (menuOpen) return;
      cancelPendingClear();
      const target = event.target instanceof Element ? event.target.closest("pre") : null;
      const found =
        target instanceof HTMLElement && root.contains(target) ? resolveCodeBlock(target) : null;
      const anchor = found ? measure(found.pos) : null;
      if (anchor === null) {
        scheduleClearHover();
        return;
      }
      setHover(anchor);
    };
    const handlePointerLeave = (): void => {
      if (!menuOpen) scheduleClearHover();
    };
    root.addEventListener("pointermove", handlePointerMove);
    root.addEventListener("pointerleave", handlePointerLeave);
    return () => {
      root.removeEventListener("pointermove", handlePointerMove);
      root.removeEventListener("pointerleave", handlePointerLeave);
      cancelPendingClear();
    };
  }, [
    cancelPendingClear,
    editor,
    measure,
    menuOpen,
    resolveCodeBlock,
    scheduleClearHover,
    setHover,
  ]);

  useEffect(() => {
    const panel = editor.view.dom.closest(PANEL_SELECTOR);
    // 滚动/尺寸变化后 rect 失效：按原位置重新测量，避免浮条停在旧位置或溢出面板。
    const reposition = (): void => {
      const hovered = hoverAnchorRef.current;
      if (hovered) setHover(measure(hovered.pos));
      const caret = caretAnchorRef.current;
      if (caret) setCaret(measure(caret.pos));
    };
    panel?.addEventListener("scroll", reposition, { passive: true });
    window.addEventListener("resize", reposition);
    return () => {
      panel?.removeEventListener("scroll", reposition);
      window.removeEventListener("resize", reposition);
    };
  }, [editor, measure, setCaret, setHover]);

  const current = hoverAnchor ?? caretAnchor;
  const node = current ? editor.state.doc.nodeAt(current.pos) : null;
  if (!current || !node || node.type.name !== CODE_BLOCK) return null;

  const language = (node.attrs.language as string | null) || PLAINTEXT;

  const changeLanguage = (next: string): void => {
    setMenuOpen(false);
    const pos = current.pos;
    editor
      .chain()
      .command(({ tr }) => {
        const target = tr.doc.nodeAt(pos);
        if (target?.type.name !== CODE_BLOCK) return false;
        // setNodeMarkup 生成 ReplaceAroundStep（覆盖整个块），lowlight 插件据此重建装饰，
        // 高亮 class 会随语言刷新，不需要额外重算。
        tr.setNodeMarkup(pos, undefined, { ...target.attrs, language: next });
        return true;
      })
      .run();
  };

  const copyCode = (): void => {
    setMenuOpen(false);
    navigator.clipboard
      .writeText(node.textContent)
      .then(() => toast(intl.formatMessage({ id: "library.codeBlock.copied" })))
      .catch((error: unknown) => logger.warn("[Library] 复制代码块失败", error));
  };

  const removeBlock = (): void => {
    setMenuOpen(false);
    setHover(null);
    setCaret(null);
    const pos = current.pos;
    editor
      .chain()
      .command(({ tr }) => {
        const target = tr.doc.nodeAt(pos);
        if (target?.type.name !== CODE_BLOCK) return false;
        tr.deleteRange(pos, pos + target.nodeSize);
        return true;
      })
      .run();
  };

  return (
    <div
      data-library-code-toolbar
      className="fixed z-40 flex h-9 items-center gap-1 rounded-t-lg border border-b-0 border-border bg-surface px-2"
      style={{ top: current.top, left: current.left, width: TOOLBAR_WIDTH }}
      onPointerEnter={cancelPendingClear}
      onPointerLeave={() => {
        if (!menuOpen) scheduleClearHover();
      }}
    >
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenuTrigger
          className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-ui-sm font-medium text-foreground hover:bg-surface-hover"
          aria-label={intl.formatMessage({ id: "library.codeBlock.language" })}
        >
          {language}
          <ChevronDown className="size-3" aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="max-h-64 w-40 overflow-y-auto">
          {LANGUAGES.map((lang) => (
            <DropdownMenuItem
              key={lang}
              data-highlighted={lang === language || undefined}
              onSelect={() => changeLanguage(lang)}
              className={lang === language ? "bg-selected" : ""}
            >
              {lang}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />
      <button
        type="button"
        aria-label={intl.formatMessage({ id: "library.codeBlock.copy" })}
        title={intl.formatMessage({ id: "library.codeBlock.copy" })}
        className={`${ICON_BUTTON} hover:text-foreground`}
        onClick={copyCode}
      >
        <Copy className="size-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label={intl.formatMessage({ id: "library.editor.deleteBlock" })}
        title={intl.formatMessage({ id: "library.editor.deleteBlock" })}
        className={`${ICON_BUTTON} hover:text-destructive`}
        onClick={removeBlock}
      >
        <Trash2 className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
