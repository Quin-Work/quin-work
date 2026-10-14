import { useCallback, useEffect, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import type { Node as PmNode } from "@tiptap/pm/model";
import { Selection, type Transaction } from "@tiptap/pm/state";
import {
  CopyIcon,
  EllipsisVerticalIcon,
  IndentDecreaseIcon,
  IndentIncreaseIcon,
  ListIcon,
  ListOrderedIcon,
  PlusIcon,
  QuoteIcon,
  ScissorsIcon,
  Trash2Icon,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.js";
import { useLuanIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";

/**
 * 块 hover handle（Tiptap 版）：悬停块左侧浮出「+ 插入段落 / ⋮ 块菜单」。
 * ⋮ 菜单：标题 1-4、项目符号/编号列表、引用、正文、代码块、分割线、复制块、剪切块、
 * 增加/减少缩进、删除块。
 *
 * 迁移自 Lexical 版（参考 .library-lexical-backup/LibraryEditorBlockHandle.tsx）：
 * 悬停触发、胶囊外观、菜单项顺序与分隔线、200ms 容错窗口、i18n key 逐条对齐。
 * 差异在定位方式：Lexical 用节点 key，Tiptap 只有文档位置，因此以「顶层块起点位置」
 * 作锚点，随事务按 mapping 平移，块被替换（改标题/列表）后仍指回同一块。
 */

const ICON_BUTTON =
  "inline-grid size-8 place-items-center rounded-md text-foreground-subtle hover:bg-surface-hover hover:text-foreground";

/** 编辑面板（滚动容器）：内容列限宽居中，编辑器根节点不是面板边界。 */
const PANEL_SELECTOR = ".library-editor-scroll";

/** 鼠标从块移向胶囊时会短暂离开编辑器：给 200ms 容错窗口，进入胶囊即取消清除。 */
const CLEAR_DELAY_MS = 200;

/** 胶囊放在块左缘外 70px（与 WorkBuddy 一致），再按面板左缘钳制，避免溢出到左侧列表。 */
const HANDLE_OFFSET_LEFT = 70;
const PANEL_EDGE_GAP = 8;

type BlockKind =
  | "h1"
  | "h2"
  | "h3"
  | "h4"
  | "bullet"
  | "number"
  | "quote"
  | "paragraph"
  | "code"
  | "divider";

interface Anchor {
  /** 目标块的文档位置（顶层块起点）。 */
  pos: number;
  top: number;
  left: number;
}

/** 单个顶层块的位置与节点。 */
interface BlockTarget {
  pos: number;
  node: PmNode;
}

/**
 * 文档位置归一到顶层块：菜单动作会把块包进列表/引用，
 * 锚点随事务平移后可能落在块内部，必须回到顶层块才是菜单的作用对象。
 */
function topLevelBlockAt(doc: PmNode, pos: number): BlockTarget | null {
  if (pos < 0 || pos > doc.content.size) return null;
  const $pos = doc.resolve(pos);
  if ($pos.depth >= 1) {
    return { pos: $pos.before(1), node: $pos.node(1) };
  }
  // 原子块（图片、分割线）的 DOM 反查落在块起点，此时节点在当前位置之后。
  const node = $pos.nodeAfter;
  return node ? { pos: $pos.pos, node } : null;
}

/**
 * 块内第一个文本位置：块类型转换与列表缩进命令都基于选区，
 * 而悬浮目标可能是列表、引用这类容器块，块起点本身不是文本位置。
 * 只接受落在块内的结果——findFrom 在纯原子块上会返回相邻块的文本位置。
 */
function textPosInBlock(doc: PmNode, pos: number, node: PmNode): number | null {
  const found = Selection.findFrom(doc.resolve(pos), 1, true);
  if (!found) return null;
  const inner = found.from;
  return inner > pos && inner < pos + node.nodeSize ? inner : null;
}

export function LibraryEditorBlockHandle({ editor }: { editor: Editor }) {
  const { intl } = useLuanIntl();
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  // 事件与事务回调要读锚点当前值：用 ref 镜像 state，避免在回调里读过期闭包。
  const anchorRef = useRef<Anchor | null>(null);
  const clearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Radix 菜单关闭时默认把焦点还给 ⋮ 触发器，编辑器会因此失焦、键盘输入失效；
  // 只有「点了菜单项」这条关闭路径才需要把焦点交回编辑器（点面板/侧栏时不能抢焦点），
  // 所以用标记区分关闭原因，不做延时补丁。
  const restoreEditorFocusRef = useRef(false);

  const cancelPendingClear = useCallback(() => {
    if (clearTimerRef.current !== null) {
      clearTimeout(clearTimerRef.current);
      clearTimerRef.current = null;
    }
  }, []);

  const setCurrentAnchor = useCallback((next: Anchor | null) => {
    const current = anchorRef.current;
    if (current === next) return;
    if (
      current !== null &&
      next !== null &&
      current.pos === next.pos &&
      current.top === next.top &&
      current.left === next.left
    ) {
      return;
    }
    anchorRef.current = next;
    setAnchor(next);
  }, []);

  const scheduleClear = useCallback(() => {
    cancelPendingClear();
    clearTimerRef.current = setTimeout(() => setCurrentAnchor(null), CLEAR_DELAY_MS);
  }, [cancelPendingClear, setCurrentAnchor]);

  /**
   * 测量目标块得到胶囊坐标：fixed 只能按视口坐标定位，
   * 横向钳制在编辑面板内——内容列限宽居中后 handle 紧贴内容左侧，
   * 面板过窄时贴住面板内缘，不再溢出到左侧资料库列表上。
   * 面板左缘必须用 closest 回溯到滚动容器：ProseMirror 根节点的父级是居中列，不是面板。
   */
  const measure = useCallback(
    (pos: number): Anchor | null => {
      const block = topLevelBlockAt(editor.state.doc, pos);
      if (!block) return null;
      const element = editor.view.nodeDOM(block.pos);
      if (!(element instanceof Element)) return null;
      const rect = element.getBoundingClientRect();
      const paneLeft = editor.view.dom.closest(PANEL_SELECTOR)?.getBoundingClientRect().left ?? 0;
      return {
        pos: block.pos,
        top: rect.top,
        left: Math.max(paneLeft + PANEL_EDGE_GAP, rect.left - HANDLE_OFFSET_LEFT),
      };
    },
    [editor],
  );

  /** 指针命中的 DOM 元素上溯到 ProseMirror 根的直接子元素，再解析成顶层块锚点。 */
  const resolveAnchor = useCallback(
    (element: Element): Anchor | null => {
      const root = editor.view.dom;
      let block: Element = element;
      while (block.parentElement && block.parentElement !== root) {
        block = block.parentElement;
      }
      if (block.parentElement !== root) return null;
      try {
        // posAtDOM 对块元素返回「块起点 + 1」、对原子块返回块起点本身，measure 里统一归一。
        const pos = editor.view.posAtDOM(block, 0);
        return pos >= 0 ? measure(pos) : null;
      } catch {
        // 视图与文档短暂不同步时定位会抛错，按未命中处理。
        return null;
      }
    },
    [editor, measure],
  );

  useEffect(() => {
    const root = editor.view.dom;

    const handlePointerMove = (event: PointerEvent): void => {
      // 菜单打开时不改写锚点，否则指针移向菜单的过程中胶囊会先消失。
      if (menuOpen) return;
      cancelPendingClear();
      const target = event.target instanceof Element ? event.target : null;
      const next =
        target !== null && target !== root && root.contains(target) ? resolveAnchor(target) : null;
      // 指针移到编辑器之外（例如左侧资料库列表）时立即收起，不保留悬空胶囊。
      setCurrentAnchor(next);
    };

    const handlePointerLeave = (): void => {
      if (!menuOpen) scheduleClear();
    };

    root.addEventListener("pointermove", handlePointerMove);
    root.addEventListener("pointerleave", handlePointerLeave);
    return () => {
      root.removeEventListener("pointermove", handlePointerMove);
      root.removeEventListener("pointerleave", handlePointerLeave);
      cancelPendingClear();
    };
  }, [cancelPendingClear, editor, menuOpen, resolveAnchor, scheduleClear, setCurrentAnchor]);

  useEffect(() => {
    const handleTransaction = ({ transaction }: { transaction: Transaction }): void => {
      const current = anchorRef.current;
      if (!current || !transaction.docChanged) return;
      // 按映射平移锚点：就地替换块（改标题/列表）时块起点原地不动，
      // 在块前插入新块时后移到本块起点；块被删除时 measure 返回 null，胶囊自然收起。
      setCurrentAnchor(measure(transaction.mapping.map(current.pos)));
    };
    editor.on("transaction", handleTransaction);
    return () => {
      editor.off("transaction", handleTransaction);
    };
  }, [editor, measure, setCurrentAnchor]);

  useEffect(() => {
    const pane = editor.view.dom.closest(PANEL_SELECTOR);
    // 滚动或窗口尺寸变化后 rect 失效：按锚点重新测量，避免胶囊脱离目标块悬在原地。
    const reposition = (): void => {
      const current = anchorRef.current;
      if (current) setCurrentAnchor(measure(current.pos));
    };
    pane?.addEventListener("scroll", reposition, { passive: true });
    window.addEventListener("resize", reposition);
    return () => {
      pane?.removeEventListener("scroll", reposition);
      window.removeEventListener("resize", reposition);
    };
  }, [editor, measure, setCurrentAnchor]);

  /** 锚点当前指向的顶层块；动作每次都按当前文档重算，不用过期位置误伤别的块。 */
  const targetBlock = useCallback((): BlockTarget | null => {
    const current = anchorRef.current;
    return current ? topLevelBlockAt(editor.state.doc, current.pos) : null;
  }, [editor]);

  /** 在块后插入空段落并把光标移进去（保留胶囊，便于连续插入）。 */
  const insertBelow = (): void => {
    const block = targetBlock();
    if (!block) return;
    const at = block.pos + block.node.nodeSize;
    editor
      .chain()
      .focus()
      .insertContentAt(at, { type: "paragraph" })
      .setTextSelection(at + 1)
      .run();
  };

  const convert = (kind: BlockKind): void => {
    const block = targetBlock();
    if (!block) return;

    // 分割线与参考实现一致：插在当前块之后，而不是把当前块替换成分割线。
    if (kind === "divider") {
      const at = block.pos + block.node.nodeSize;
      editor.chain().focus().insertContentAt(at, { type: "horizontalRule" }).run();
      return;
    }

    const inner = textPosInBlock(editor.state.doc, block.pos, block.node);
    // 纯原子块（图片、分割线）没有文本位置，转换类命令无处落点，保持无操作。
    if (inner === null) return;

    const chain = editor.chain().focus().setTextSelection(inner);
    switch (kind) {
      case "h1":
        chain.toggleHeading({ level: 1 }).run();
        return;
      case "h2":
        chain.toggleHeading({ level: 2 }).run();
        return;
      case "h3":
        chain.toggleHeading({ level: 3 }).run();
        return;
      case "h4":
        chain.toggleHeading({ level: 4 }).run();
        return;
      case "bullet":
        chain.toggleBulletList().run();
        return;
      case "number":
        chain.toggleOrderedList().run();
        return;
      case "quote":
        chain.toggleBlockquote().run();
        return;
      case "paragraph":
        chain.setParagraph().run();
        return;
      case "code":
        chain.setCodeBlock().run();
        return;
    }
  };

  const duplicateBlock = (): void => {
    const block = targetBlock();
    if (!block) return;
    // updateSelection: false —— 与参考实现一致，复制块不移动光标。
    editor
      .chain()
      .focus()
      .insertContentAt(block.pos + block.node.nodeSize, block.node.toJSON(), {
        updateSelection: false,
      })
      .run();
  };

  /** 增加/减少缩进：Tiptap 的块级 schema 没有 Lexical 的 indent 属性，
   *  列表内下沉/提升列表项；其余块保持与参考实现等效的无操作，
   *  不用「包一层引用」之类的降级，避免悄悄改变块的含义。 */
  const changeIndent = (direction: "in" | "out"): void => {
    const block = targetBlock();
    if (!block) return;
    const inner = textPosInBlock(editor.state.doc, block.pos, block.node);
    if (inner === null) return;
    const chain = editor.chain().focus().setTextSelection(inner);
    if (direction === "in") {
      chain.sinkListItem("listItem").run();
      return;
    }
    chain.liftListItem("listItem").run();
  };

  /** 删除目标块；文档只剩一块时清空内容，避免出现 0 块的非法文档。 */
  const removeBlock = (): void => {
    const block = targetBlock();
    if (!block) return;
    if (editor.state.doc.childCount <= 1) {
      editor.chain().clearContent().run();
    } else {
      editor
        .chain()
        .focus()
        .deleteRange({ from: block.pos, to: block.pos + block.node.nodeSize })
        .run();
    }
    setCurrentAnchor(null);
  };

  /** 剪切块：文本进系统剪贴板后删除该块。 */
  const cutBlock = (): void => {
    const block = targetBlock();
    if (!block) return;
    // 剪贴板写入失败（无权限等）不阻塞删除，只记日志，避免未处理的 Promise 拒绝。
    navigator.clipboard?.writeText(block.node.textContent).catch((error: unknown) => {
      logger.warn("[Library] 复制块到剪贴板失败", error);
    });
    removeBlock();
  };

  /** 包装菜单动作：标记本次关闭由菜单项触发，关闭回调据此把焦点交回编辑器。 */
  const menuAction = (action: () => void): (() => void) => {
    return () => {
      restoreEditorFocusRef.current = true;
      action();
    };
  };

  const handleCloseAutoFocus = (event: Event): void => {
    const shouldRestore = restoreEditorFocusRef.current;
    restoreEditorFocusRef.current = false;
    if (!shouldRestore) return;
    // 阻止 Radix 把焦点还给触发器，改由编辑器持有焦点（否则菜单动作后键盘输入无效）。
    event.preventDefault();
    editor.commands.focus();
  };

  if (!anchor || topLevelBlockAt(editor.state.doc, anchor.pos) === null) return null;

  return (
    <div
      data-library-editor-block-handle
      className="fixed z-40 flex items-center gap-0.5 rounded-lg border border-border bg-popover px-0.5 py-0.5 shadow-sm"
      style={{ top: anchor.top, left: anchor.left }}
      // 按下胶囊不能夺走编辑器选区（否则菜单动作会作用到别处）。
      onMouseDown={(event) => event.preventDefault()}
      onPointerEnter={cancelPendingClear}
      onPointerLeave={() => {
        if (!menuOpen) scheduleClear();
      }}
    >
      <button
        type="button"
        aria-label={intl.formatMessage({ id: "library.editor.insertBelow" })}
        className={ICON_BUTTON}
        onClick={insertBelow}
      >
        <PlusIcon className="size-4" aria-hidden="true" />
      </button>
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenuTrigger
          aria-label={intl.formatMessage({ id: "library.editor.blockMenu" })}
          className={ICON_BUTTON}
        >
          <EllipsisVerticalIcon className="size-4" aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-44" onCloseAutoFocus={handleCloseAutoFocus}>
          <DropdownMenuItem onSelect={menuAction(() => convert("h1"))}>H1</DropdownMenuItem>
          <DropdownMenuItem onSelect={menuAction(() => convert("h2"))}>H2</DropdownMenuItem>
          <DropdownMenuItem onSelect={menuAction(() => convert("h3"))}>H3</DropdownMenuItem>
          <DropdownMenuItem onSelect={menuAction(() => convert("h4"))}>H4</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={menuAction(() => convert("bullet"))}>
            <ListIcon className="size-4" aria-hidden="true" />
            {intl.formatMessage({ id: "library.editor.bulletList" })}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={menuAction(() => convert("number"))}>
            <ListOrderedIcon className="size-4" aria-hidden="true" />
            {intl.formatMessage({ id: "library.editor.numberList" })}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={menuAction(() => convert("quote"))}>
            <QuoteIcon className="size-4" aria-hidden="true" />
            {intl.formatMessage({ id: "library.editor.quote" })}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={menuAction(() => convert("paragraph"))}>
            {intl.formatMessage({ id: "library.editor.paragraph" })}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={menuAction(() => convert("code"))}>
            {intl.formatMessage({ id: "library.editor.codeBlock" })}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={menuAction(() => convert("divider"))}>
            {intl.formatMessage({ id: "library.editor.divider" })}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={menuAction(duplicateBlock)}>
            <CopyIcon className="size-4" aria-hidden="true" />
            {intl.formatMessage({ id: "library.editor.duplicateBlock" })}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={menuAction(cutBlock)}>
            <ScissorsIcon className="size-4" aria-hidden="true" />
            {intl.formatMessage({ id: "library.editor.cutBlock" })}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={menuAction(() => changeIndent("in"))}>
            <IndentIncreaseIcon className="size-4" aria-hidden="true" />
            {intl.formatMessage({ id: "library.editor.indent" })}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={menuAction(() => changeIndent("out"))}>
            <IndentDecreaseIcon className="size-4" aria-hidden="true" />
            {intl.formatMessage({ id: "library.editor.outdent" })}
          </DropdownMenuItem>
          <DropdownMenuItem className="text-destructive" onSelect={menuAction(removeBlock)}>
            <Trash2Icon className="size-4" aria-hidden="true" />
            {intl.formatMessage({ id: "library.editor.deleteBlock" })}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
