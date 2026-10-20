/* eslint-disable max-lines -- 编辑器的拖拽/菜单/媒体插入共享同一份 Lexical 选区与浮层状态；拆分会让每个 hook 重复订阅 editor。 */
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { LexicalComposer, type InitialConfigType } from "@lexical/react/LexicalComposer";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { LinkPlugin } from "@lexical/react/LexicalLinkPlugin";
import { ListPlugin } from "@lexical/react/LexicalListPlugin";
import { CheckListPlugin } from "@lexical/react/LexicalCheckListPlugin";
import { MarkdownShortcutPlugin } from "@lexical/react/LexicalMarkdownShortcutPlugin";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import { $convertFromMarkdownString } from "@lexical/markdown";
import { $createLinkNode } from "@lexical/link";
import {
  $createParagraphNode,
  $createTextNode,
  $getNodeByKey,
  $getRoot,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  type LexicalEditor,
} from "lexical";
import { GripVerticalIcon, PlusIcon } from "lucide-react";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { MarkdownSelectionToolbar } from "@/library/preview/viewers/MarkdownSelectionToolbar.js";
import type {
  MarkdownSelectionAnchor,
  MarkdownToolbarSize,
} from "@/library/preview/viewers/markdownSelectionAnchor.js";
import {
  MarkdownImageResolverContext,
  type MarkdownImageResolver,
} from "@/library/preview/viewers/MarkdownImageNode.js";
import { $createMarkdownImageNode } from "@/library/preview/viewers/MarkdownImageNode.js";
import { $createMarkdownVideoNode } from "@/library/preview/viewers/MarkdownVideoNode.js";
import {
  MARKDOWN_EDITOR_NODES,
  MARKDOWN_EDITOR_THEME,
  MARKDOWN_TRANSFORMERS,
  normalizeMarkdownForImport,
} from "@/library/preview/viewers/markdownEditorConfig.js";
import {
  applyBlockMenuAction,
  removeSlashTriggerText,
  type MarkdownBlockMenuActionId,
  type MarkdownBlockMenuItem,
} from "@/library/preview/viewers/markdownBlockMenuModel.js";
import {
  $createMarkdownCustomBlockNode,
} from "@/library/preview/viewers/MarkdownCustomBlockNode.js";
import {
  createDefaultCustomBlock,
  type MarkdownCustomBlockKind,
} from "@/library/preview/viewers/markdownCustomBlocks.js";
import { MarkdownEmojiPicker } from "@/library/preview/viewers/MarkdownEmojiPicker.js";
import { MarkdownBlockMenu } from "@/library/preview/viewers/MarkdownBlockMenu.js";
import { MarkdownBlockToolbar } from "@/library/preview/viewers/MarkdownBlockToolbar.js";
import { MarkdownBlockHandleMenu } from "@/library/preview/viewers/MarkdownBlockHandleMenu.js";
import { MarkdownAiEditPopover } from "@/library/preview/viewers/MarkdownAiEditPopover.js";
import { moveBlock } from "@/library/preview/viewers/markdownBlockActions.js";
import { MarkdownOutline } from "@/library/preview/viewers/MarkdownOutline.js";
import {
  MarkdownSlashMenuPlugin,
  type SlashMenuMode,
  type SlashMenuOpenPayload,
} from "@/library/preview/viewers/MarkdownSlashMenuPlugin.js";
import {
  CodeHighlightPlugin,
  ImagePastePlugin,
  MarkdownSyncPlugin,
  SaveShortcutPlugin,
  SelectionToolbarBridge,
} from "@/library/preview/viewers/MarkdownEditorPlugins.js";
import {
  useMarkdownBlockGutter,
  useMarkdownCodeLineGutters,
  useMarkdownOutline,
} from "@/library/preview/viewers/useMarkdownEditorChrome.js";

/** 斜杠菜单 / 块「+」菜单的打开状态。 */
interface BlockMenuState {
  blockKey: string;
  source: "slash" | "button";
  query: string;
  slashOffset?: number;
  /** 相对编辑器外壳的坐标。 */
  top: number;
  left: number;
}

interface BlockHandleMenuState {
  blockKey: string;
  top: number;
  left: number;
}

interface AiEditState {
  text: string;
  top: number;
  left: number;
}

interface DropIndicator {
  top: number;
}

interface EmojiPickerState {
  blockKey: string;
  slashOffset?: number;
  top: number;
  left: number;
}

/** 斜杠/块菜单动作 → 自定义块类型。 */
const CUSTOM_BLOCK_ACTIONS: Partial<Record<MarkdownBlockMenuActionId, MarkdownCustomBlockKind>> = {
  table: "table",
  equation: "equation",
  callout: "callout",
  toggle: "toggle",
  columns: "columns",
};

/** 可从宿主选择的资源类型。 */
export type MarkdownAssetKind = "image" | "video" | "file";
export interface MarkdownPickedAsset {
  readonly base64: string;
  readonly name: string;
}

/**
 * 资料库 Markdown 的块级 WYSIWYG 编辑器（Lexical）。
 *
 * - 挂载时用 `$convertFromMarkdownString` 导入，之后每次变更转回 Markdown 上抛；
 * - 排版、列表、引用、代码块全部由节点/命令完成，源码前缀不再出现在正文里；
 * - 悬浮工具栏只在非空 DOM 选区存在时显示；
 * - 右侧目录、块左侧 hover 控件、块工具条、手柄菜单与斜杠菜单在编辑器内完成；
 * - 图片粘贴 / 文件选择 / 视频插入共用条目附件，Markdown 以标准图片或 HTML video 持久化。
 */
export function MarkdownEditor({
  initialValue,
  onChange,
  onSave,
  onAiEdit,
  writeAsset,
  onPasteImageFailed,
  resolveImageSrc,
  onPickAsset,
  updatedAt,
  onToast,
}: {
  initialValue: string;
  onChange(value: string): void;
  onSave(): void;
  /** 打开 AI 编辑弹层后，提交选区文本 + 指令。 */
  onAiEdit(text: string, instruction: string): void;
  /** 条目最近更新时间，用于块菜单底部信息。 */
  updatedAt?: number;
  /** 把剪贴板图片写入条目附件并返回 `assets/<name>`；失败时返回 null 或抛错。 */
  writeAsset?: (base64: string, name: string) => Promise<string | null>;
  /** 粘贴图片写入失败时提示调用方；不影响浏览器默认粘贴之外的任何行为。 */
  onPasteImageFailed?: () => void;
  /** 把 `assets/<name>` 解析为可直接展示的地址；未提供时保留相对路径。 */
  resolveImageSrc?: MarkdownImageResolver;
  /** 从宿主选择图片/视频/文件；未提供时插入菜单不可用。 */
  onPickAsset?: (kind: MarkdownAssetKind) => Promise<MarkdownPickedAsset | null>;
  /** 轻量提示通道（插入失败、复制结果等）。 */
  onToast?: (message: string) => void;
}) {
  const { intl } = useQuinIntl();
  const hostRef = useRef<HTMLDivElement | null>(null);
  const toolbarRef = useRef<HTMLDivElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);
  const blockToolbarRef = useRef<HTMLDivElement | null>(null);
  const initialValueRef = useRef(initialValue);
  const dragRef = useRef<{
    key: string;
    startX: number;
    startY: number;
    moved: boolean;
    targetKey: string | null;
    position: "before" | "after" | null;
  } | null>(null);
  /** 拖拽结束后紧跟的 click 不应再打开菜单。 */
  const skipGripClickRef = useRef(false);
  const [editor, setEditor] = useState<LexicalEditor | null>(null);
  const [anchor, setAnchor] = useState<MarkdownSelectionAnchor | null>(null);
  const anchorClearTimerRef = useRef<number | null>(null);
  const toolbarHoveredRef = useRef(false);
  const lostAnchorWhileHoveredRef = useRef(false);
  const [toolbarSize, setToolbarSize] = useState<MarkdownToolbarSize | null>(null);
  const [blockMenu, setBlockMenu] = useState<BlockMenuState | null>(null);
  const [blockHandleMenu, setBlockHandleMenu] = useState<BlockHandleMenuState | null>(null);
  const [aiEdit, setAiEdit] = useState<AiEditState | null>(null);
  const [emojiPicker, setEmojiPicker] = useState<EmojiPickerState | null>(null);
  const [dropIndicator, setDropIndicator] = useState<DropIndicator | null>(null);
  const [draggingKey, setDraggingKey] = useState<string | null>(null);
  const { outline, activeIndex, scrollToOutlineItem } = useMarkdownOutline(editor);
  const codeLineGutters = useMarkdownCodeLineGutters(editor);
  const { hoveredBlock, focusedEmptyBlock } = useMarkdownBlockGutter(
    editor,
    hostRef,
    gutterRef,
    blockToolbarRef,
  );

  const initialConfig = useMemo<InitialConfigType>(
    () => ({
      namespace: "LibraryMarkdownEditor",
      theme: MARKDOWN_EDITOR_THEME,
      nodes: [...MARKDOWN_EDITOR_NODES],
      editorState: () => {
        if (initialValueRef.current.trim().length > 0) {
          // 先归一化 2/3 空格列表缩进并裁掉围栏 info string 元信息，
          // 否则 Lexical 会把它们拍平或写进代码正文。
          $convertFromMarkdownString(
            normalizeMarkdownForImport(initialValueRef.current),
            MARKDOWN_TRANSFORMERS,
          );
        } else {
          const root = $getRoot();
          root.clear();
          root.append($createParagraphNode());
        }
      },
      onError: (error: Error) => {
        throw error;
      },
    }),
    [],
  );

  /**
   * 选区工具栏锚点带 300ms 宽限：从选区移到工具栏的途中选区可能短暂失效，
   * 立即清空会让工具条在指针到达前消失。鼠标进入工具条后暂停清理。
   */
  const handleAnchorChange = useCallback((next: MarkdownSelectionAnchor | null) => {
    if (anchorClearTimerRef.current !== null) {
      window.clearTimeout(anchorClearTimerRef.current);
      anchorClearTimerRef.current = null;
    }
    if (next) {
      lostAnchorWhileHoveredRef.current = false;
      setAnchor(next);
      return;
    }
    if (toolbarHoveredRef.current) {
      lostAnchorWhileHoveredRef.current = true;
      return;
    }
    anchorClearTimerRef.current = window.setTimeout(() => {
      if (!toolbarHoveredRef.current) setAnchor(null);
    }, 300);
  }, []);

  const handleToolbarPointerEnter = useCallback(() => {
    toolbarHoveredRef.current = true;
    if (anchorClearTimerRef.current !== null) {
      window.clearTimeout(anchorClearTimerRef.current);
      anchorClearTimerRef.current = null;
    }
  }, []);

  const handleToolbarPointerLeave = useCallback(() => {
    toolbarHoveredRef.current = false;
    if (!lostAnchorWhileHoveredRef.current) return;
    lostAnchorWhileHoveredRef.current = false;
    anchorClearTimerRef.current = window.setTimeout(() => {
      if (!toolbarHoveredRef.current) setAnchor(null);
    }, 150);
  }, []);

  useEffect(
    () => () => {
      if (anchorClearTimerRef.current !== null) {
        window.clearTimeout(anchorClearTimerRef.current);
      }
    },
    [],
  );

  const toolbarVisible = editor !== null && anchor !== null;

  // 工具栏换行后宽高会变化；实测尺寸用于锚点钳位，避免贴边时越界。
  useEffect(() => {
    if (!toolbarVisible) return;
    const element = toolbarRef.current;
    if (!element) return;
    const updateSize = () => {
      setToolbarSize({ width: element.offsetWidth, height: element.offsetHeight });
    };
    updateSize();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(updateSize);
    observer.observe(element);
    return () => observer.disconnect();
  }, [toolbarVisible]);

  // 菜单打开时一旦滚动就关闭，避免菜单停在旧坐标上。
  useEffect(() => {
    if (!editor || !blockMenu) return;
    const scroller = editor.getRootElement()?.closest(".library-markdown");
    if (!(scroller instanceof HTMLElement)) return;
    const close = () => setBlockMenu(null);
    scroller.addEventListener("scroll", close, { passive: true });
    return () => scroller.removeEventListener("scroll", close);
  }, [blockMenu, editor]);

  const handleSlashOpen = useCallback((payload: SlashMenuOpenPayload) => {
    setBlockMenu({ ...payload, source: "slash" });
  }, []);

  const handleSlashQuery = useCallback((query: string) => {
    setBlockMenu((current) =>
      current && current.source === "slash" ? { ...current, query } : current,
    );
  }, []);

  const handleMenuClose = useCallback(() => setBlockMenu(null), []);

  /** 把浮层限制在编辑器可视区域内，靠近底部/右侧时不会跑到窗口外。 */
  const clampPopup = useCallback(
    (position: { top: number; left: number }, width: number, height: number) => {
      const host = hostRef.current;
      if (!host) return position;
      const hostRect = host.getBoundingClientRect();
      return {
        top: Math.max(8, Math.min(position.top, hostRect.height - height - 8)),
        left: Math.max(8, Math.min(position.left, hostRect.width - width - 8)),
      };
    },
    [],
  );

  const openBlockMenuAt = (blockKey: string) => {
    const host = hostRef.current;
    const element = editor?.getElementByKey(blockKey);
    if (!host || !(element instanceof HTMLElement)) return;
    const hostRect = host.getBoundingClientRect();
    const rect = element.getBoundingClientRect();
    const below = rect.bottom - hostRect.top + 4;
    const top = below + 520 <= hostRect.height ? below : rect.top - hostRect.top - 524;
    setBlockMenu({
      blockKey,
      source: "button",
      query: "",
      ...clampPopup({ top, left: rect.left - hostRect.left }, 208, 520),
    });
  };

  /** 把选中的图片/视频/文件写入附件并替换斜杠触发块。 */
  const insertAsset = async (
    kind: MarkdownAssetKind,
    blockKey: string,
    slashOffset: number | undefined,
  ) => {
    if (!onPickAsset || !writeAsset) {
      onToast?.(intl.formatMessage({ id: "library.editor.assetUnavailable" }));
      return;
    }
    let picked: MarkdownPickedAsset | null = null;
    try {
      picked = await onPickAsset(kind);
    } catch {
      onToast?.(intl.formatMessage({ id: "library.editor.assetPickFailed" }));
      return;
    }
    if (!picked) return;

    let relativePath: string | null = null;
    try {
      relativePath = await writeAsset(picked.base64, picked.name);
    } catch {
      relativePath = null;
    }
    if (!relativePath) {
      onToast?.(intl.formatMessage({ id: "library.editor.assetWriteFailed" }));
      return;
    }

    const path = relativePath;
    const assetName = picked.name;
    editor?.update(
      () => {
        const block = $getNodeByKey(blockKey);
        if (!$isElementNode(block)) return;
        const text = block.getTextContent();
        const prefix =
          typeof slashOffset === "number" && slashOffset > 0
            ? text.slice(0, slashOffset)
            : "";
        let cursor = block;
        if (prefix.length > 0) {
          const prefixParagraph = $createParagraphNode();
          prefixParagraph.append($createTextNode(prefix));
          block.insertBefore(prefixParagraph);
          cursor = prefixParagraph;
        }

        if (kind === "video") {
          const video = $createMarkdownVideoNode(path);
          cursor.insertAfter(video);
          const trailing = $createParagraphNode();
          video.insertAfter(trailing);
          trailing.selectStart();
        } else if (kind === "image") {
          const paragraph = $createParagraphNode();
          paragraph.append($createMarkdownImageNode(path, assetName));
          cursor.insertAfter(paragraph);
          const trailing = $createParagraphNode();
          paragraph.insertAfter(trailing);
          trailing.selectStart();
        } else {
          const paragraph = $createParagraphNode();
          const link = $createLinkNode(path);
          link.append($createTextNode(assetName));
          paragraph.append(link);
          cursor.insertAfter(paragraph);
          const trailing = $createParagraphNode();
          paragraph.insertAfter(trailing);
          trailing.selectStart();
        }

        // 斜杠触发块被替换掉；「+」菜单场景保留原块。
        if (typeof slashOffset === "number") block.remove();
      },
      { discrete: true },
    );
    editor?.focus();
  };

  /** 插入自定义块（表格/公式/Callout/折叠/分栏），保留斜杠前缀。 */
  const insertCustomBlock = (kind: MarkdownCustomBlockKind) => {
    if (!editor || !blockMenu) return;
    const { blockKey, slashOffset } = blockMenu;
    editor.update(
      () => {
        const block = $getNodeByKey(blockKey);
        if (!$isElementNode(block)) return;
        const prefix =
          typeof slashOffset === "number" && slashOffset > 0
            ? block.getTextContent().slice(0, slashOffset)
            : "";
        let cursor = block;
        if (prefix.length > 0) {
          const prefixParagraph = $createParagraphNode();
          prefixParagraph.append($createTextNode(prefix));
          block.insertBefore(prefixParagraph);
          cursor = prefixParagraph;
        }
        const node = $createMarkdownCustomBlockNode(createDefaultCustomBlock(kind));
        cursor.insertAfter(node);
        const trailing = $createParagraphNode();
        node.insertAfter(trailing);
        trailing.selectStart();
        if (typeof slashOffset === "number") block.remove();
      },
      { discrete: true },
    );
    setBlockMenu(null);
    editor.focus();
  };

  /** 表情选择器选中后写回文本；斜杠场景先移除 `/query`。 */
  const insertEmoji = (emoji: string) => {
    if (!editor || !emojiPicker) return;
    const { blockKey, slashOffset } = emojiPicker;
    editor.update(
      () => {
        const block = $getNodeByKey(blockKey);
        if (!$isElementNode(block)) return;
        if (typeof slashOffset === "number") removeSlashTriggerText(block, slashOffset);
        block.selectEnd();
        const selection = $getSelection();
        if ($isRangeSelection(selection)) selection.insertText(emoji);
      },
      { discrete: true },
    );
    setEmojiPicker(null);
    editor.focus();
  };

  const handleMenuSelect = (item: MarkdownBlockMenuItem) => {
    if (!editor || !blockMenu) return;
    if (item.id === "image" || item.id === "video" || item.id === "file") {
      const target = blockMenu;
      setBlockMenu(null);
      void insertAsset(item.id, target.blockKey, target.slashOffset);
      return;
    }
    const customKind = CUSTOM_BLOCK_ACTIONS[item.id];
    if (customKind) {
      insertCustomBlock(customKind);
      return;
    }
    if (item.id === "emoji") {
      setEmojiPicker({
        blockKey: blockMenu.blockKey,
        ...(blockMenu.slashOffset !== undefined ? { slashOffset: blockMenu.slashOffset } : {}),
        ...clampPopup({ top: blockMenu.top, left: blockMenu.left }, 264, 320),
      });
      setBlockMenu(null);
      return;
    }
    applyBlockMenuAction(
      editor,
      blockMenu.blockKey,
      item.id,
      blockMenu.source === "slash",
      blockMenu.slashOffset,
    );
    setBlockMenu(null);
    editor.focus();
  };

  /** 打开块左侧手柄菜单；位置贴着块左上角。 */
  const openHandleMenu = (blockKey: string) => {
    const element = editor?.getElementByKey(blockKey);
    if (!(element instanceof HTMLElement)) return;
    setBlockHandleMenu({
      blockKey,
      ...clampPopup({ top: element.offsetTop, left: 8 }, 228, 520),
    });
  };

  /**
   * 手柄拖动排序：
   * - 位移小于 4px 视为点击，打开手柄菜单；
   * - 越过阈值后按鼠标下的块计算 before/after，并绘制插入指示线；
   * - 松开后调用 moveBlock，整个拖拽只写一次 Lexical 模型。
   */
  const beginBlockDrag = (
    event: ReactPointerEvent<HTMLButtonElement>,
    blockKey: string,
    onTap: () => void,
  ) => {
    if (!editor || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const startX = event.clientX;
    const startY = event.clientY;
    const root = editor.getRootElement();
    const content = root?.parentElement;
    const sourceElement = editor.getElementByKey(blockKey);
    if (!root || !content || !(sourceElement instanceof HTMLElement)) return;

    const session = {
      key: blockKey,
      startX,
      startY,
      moved: false,
      targetKey: null as string | null,
      position: null as "before" | "after" | null,
    };
    dragRef.current = session;
    let ghost: HTMLElement | null = null;

    /**
     * 用块矩形而不是 `elementFromPoint` 判定落点。
     *
     * 拖拽时鼠标下方可能是手柄、工具条或拖拽预览，`elementFromPoint` 会命中这些
     * 覆盖层导致找不到目标块；矩形命中始终基于正文块本身，稳定且可预测。
     */
    const resolveTarget = (clientY: number) => {
      const blocks = Array.from(root.children).filter(
        (element): element is HTMLElement => element instanceof HTMLElement,
      );
      let hit: HTMLElement | null = null;
      let nearest: { element: HTMLElement; distance: number } | null = null;
      for (const element of blocks) {
        const rect = element.getBoundingClientRect();
        if (rect.height <= 0) continue;
        if (clientY >= rect.top && clientY <= rect.bottom) {
          hit = element;
          break;
        }
        const distance = clientY < rect.top ? rect.top - clientY : clientY - rect.bottom;
        if (!nearest || distance < nearest.distance) nearest = { element, distance };
      }
      const targetElement = hit ?? nearest?.element ?? null;
      if (!targetElement || targetElement === sourceElement) return null;
      const index = blocks.indexOf(targetElement);
      if (index < 0) return null;
      const key = editor.getEditorState().read(
        () => $getRoot().getChildren()[index]?.getKey() ?? null,
      );
      if (!key) return null;
      const rect = targetElement.getBoundingClientRect();
      const containerRect = content.getBoundingClientRect();
      const position: "before" | "after" =
        clientY < rect.top + rect.height / 2 ? "before" : "after";
      return {
        key,
        position,
        top:
          rect.top -
          containerRect.top +
          (position === "after" ? rect.height : 0),
      };
    };

    /** 拖拽预览：克隆当前块并固定在指针旁，只做视觉反馈，不参与命中判定。 */
    const createGhost = () => {
      const clone = sourceElement.cloneNode(true) as HTMLElement;
      clone.removeAttribute("id");
      clone.removeAttribute("contenteditable");
      clone.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
      clone.querySelectorAll("[contenteditable]").forEach((node) => {
        node.removeAttribute("contenteditable");
      });
      clone.className = "library-markdown-block-drag-ghost";
      clone.style.width = `${sourceElement.getBoundingClientRect().width}px`;
      document.body.appendChild(clone);
      return clone;
    };

    const scroller = root.closest<HTMLElement>(".library-markdown");

    const handleMove = (moveEvent: PointerEvent) => {
      moveEvent.preventDefault();
      if (!session.moved) {
        if (Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY) < 4) return;
        session.moved = true;
        setDraggingKey(blockKey);
        sourceElement.classList.add("library-markdown-block-dragging");
        root.classList.add("library-markdown-block-dragging-active");
        document.body.classList.add("library-markdown-block-drag-cursor");
        ghost = createGhost();
      }
      if (ghost) {
        ghost.style.left = `${moveEvent.clientX}px`;
        ghost.style.top = `${moveEvent.clientY}px`;
      }
      if (scroller) {
        const scrollRect = scroller.getBoundingClientRect();
        if (moveEvent.clientY < scrollRect.top + 48) scroller.scrollTop -= 18;
        else if (moveEvent.clientY > scrollRect.bottom - 48) scroller.scrollTop += 18;
      }
      const target = resolveTarget(moveEvent.clientY);
      if (!target) {
        session.targetKey = null;
        session.position = null;
        setDropIndicator(null);
        return;
      }
      session.targetKey = target.key;
      session.position = target.position;
      setDropIndicator({ top: target.top });
    };

    const finish = (cancelled: boolean) => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerCancel);
      window.removeEventListener("blur", handleBlur);
      sourceElement.classList.remove("library-markdown-block-dragging");
      root.classList.remove("library-markdown-block-dragging-active");
      document.body.classList.remove("library-markdown-block-drag-cursor");
      ghost?.remove();
      setDraggingKey(null);
      setDropIndicator(null);
      dragRef.current = null;
      // pointerup 已经处理了本次交互，紧随其后的 click 不应再次打开菜单。
      skipGripClickRef.current = true;
      if (cancelled) return;
      if (session.moved && session.targetKey && session.position) {
        moveBlock(editor, blockKey, session.targetKey, session.position);
        editor.focus();
      } else if (!session.moved) {
        onTap();
      }
    };

    const handlePointerUp = () => finish(false);
    const handlePointerCancel = () => finish(true);
    const handleBlur = () => finish(true);

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerCancel);
    window.addEventListener("blur", handleBlur);
  };

  const slashMode: SlashMenuMode =
    blockMenu === null ? "idle" : blockMenu.source === "slash" ? "slash" : "button";
  // 拖拽期间手柄固定在源块上，避免 hover 目标变化导致控件卸载、指针捕获丢失。
  const draggedBlockElement =
    draggingKey !== null ? editor?.getElementByKey(draggingKey) : null;
  const gutterState =
    draggingKey !== null && draggedBlockElement instanceof HTMLElement
      ? {
          key: draggingKey,
          top: draggedBlockElement.offsetTop,
          kind: "full" as const,
        }
      : hoveredBlock ?? focusedEmptyBlock;

  const openAiEdit = (
    text: string,
    position: Omit<AiEditState, "text">,
  ) => {
    if (!text.trim()) {
      onToast?.(intl.formatMessage({ id: "library.editor.aiSelectText" }));
      return;
    }
    setAiEdit({ ...clampPopup(position, 320, 240), text });
  };

  return (
    <div ref={hostRef} className="relative flex min-h-0 flex-1 flex-col">
      <div
        className="library-markdown library-markdown-editor-surface min-h-0 flex-1 overflow-auto bg-background text-ui-base"
        onClick={() => editor?.focus()}
      >
        <LexicalComposer initialConfig={initialConfig}>
          <MarkdownImageResolverContext.Provider value={resolveImageSrc}>
            <div className="library-markdown-editor-content relative min-h-full">
              <RichTextPlugin
                contentEditable={
                  <ContentEditable className="library-markdown-editor min-h-full outline-none" />
                }
                placeholder={
                  <div className="library-markdown-editor-placeholder">
                    {intl.formatMessage({ id: "library.editor.placeholder" })}
                  </div>
                }
                ErrorBoundary={LexicalErrorBoundary}
              />
              <HistoryPlugin />
              <ListPlugin />
              <CheckListPlugin />
              <LinkPlugin />
              <CodeHighlightPlugin />
              <MarkdownShortcutPlugin transformers={MARKDOWN_TRANSFORMERS} />
              <MarkdownSyncPlugin
                onChange={onChange}
                transformers={MARKDOWN_TRANSFORMERS}
              />
              <SaveShortcutPlugin onSave={onSave} />
              <ImagePastePlugin
                {...(writeAsset ? { writeAsset } : {})}
                {...(onPasteImageFailed ? { onPasteImageFailed } : {})}
              />
              <MarkdownSlashMenuPlugin
                hostRef={hostRef}
                mode={slashMode}
                onOpen={handleSlashOpen}
                onQueryChange={handleSlashQuery}
                onClose={handleMenuClose}
              />
              <SelectionToolbarBridge
                hostRef={hostRef}
                toolbarSize={toolbarSize}
                onEditorChange={setEditor}
                onAnchorChange={handleAnchorChange}
              />
              {gutterState ? (
                <div
                  ref={gutterRef}
                  className="library-markdown-block-gutter"
                  style={{ top: gutterState.top }}
                >
                  {gutterState.kind === "full" ? (
                    <button
                      type="button"
                      className="library-markdown-block-gutter-button"
                      aria-label={intl.formatMessage({ id: "library.editor.blockMenu" })}
                      title={intl.formatMessage({ id: "library.editor.blockMenu" })}
                      onPointerDown={(event) =>
                        beginBlockDrag(event, gutterState.key, () =>
                          openHandleMenu(gutterState.key),
                        )
                      }
                      onClick={() => {
                        // 兼容只派发鼠标事件的环境：pointerup 已处理时这里只重复打开同一菜单，
                        // 拖拽后的 click 则必须忽略。
                        if (skipGripClickRef.current) {
                          skipGripClickRef.current = false;
                          return;
                        }
                        openHandleMenu(gutterState.key);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          openHandleMenu(gutterState.key);
                        }
                      }}
                    >
                      <GripVerticalIcon className="size-3.5" />
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="library-markdown-block-gutter-button"
                    aria-label={intl.formatMessage({ id: "library.editor.addBlock" })}
                    title={intl.formatMessage({ id: "library.editor.addBlock" })}
                    onPointerDown={(event) =>
                      beginBlockDrag(event, gutterState.key, () =>
                        openBlockMenuAt(gutterState.key),
                      )
                    }
                    onClick={() => {
                      if (skipGripClickRef.current) {
                        skipGripClickRef.current = false;
                        return;
                      }
                      openBlockMenuAt(gutterState.key);
                    }}
                  >
                    <PlusIcon className="size-3.5" />
                  </button>
                </div>
              ) : null}

              {hoveredBlock && hoveredBlock.top >= 64 && editor ? (
                <MarkdownBlockToolbar
                  editor={editor}
                  blockKey={hoveredBlock.key}
                  top={hoveredBlock.top + 4}
                  toolbarRef={blockToolbarRef}
                  onAiEdit={(text) =>
                    openAiEdit(text, { top: hoveredBlock.top + 36, left: 56 })
                  }
                  onToast={(message) => onToast?.(message)}
                />
              ) : null}

              {codeLineGutters.map((gutter) => (
                <div
                  key={gutter.key}
                  className="library-markdown-code-line-gutter"
                  style={{ top: gutter.top, left: gutter.left }}
                  aria-hidden="true"
                >
                  {Array.from({ length: gutter.lines }, (_, index) => index + 1).join("\n")}
                </div>
              ))}

              {dropIndicator ? (
                <div
                  className="library-markdown-drop-indicator"
                  style={{ top: dropIndicator.top }}
                  aria-hidden="true"
                />
              ) : null}

              {draggingKey ? (
                <div className="sr-only" role="status">
                  {intl.formatMessage({ id: "library.editor.draggingBlock" })}
                </div>
              ) : null}
            </div>
          </MarkdownImageResolverContext.Provider>
        </LexicalComposer>
      </div>

      <MarkdownOutline items={outline} activeIndex={activeIndex} onSelect={scrollToOutlineItem} />

      {blockMenu ? (
        <MarkdownBlockMenu
          key={`${blockMenu.source}:${blockMenu.blockKey}`}
          query={blockMenu.query}
          position={{ top: blockMenu.top, left: blockMenu.left }}
          onSelect={handleMenuSelect}
          onClose={handleMenuClose}
        />
      ) : null}

      {emojiPicker ? (
        <MarkdownEmojiPicker
          position={{ top: emojiPicker.top, left: emojiPicker.left }}
          onSelect={insertEmoji}
          onClose={() => setEmojiPicker(null)}
        />
      ) : null}

      {editor && blockHandleMenu ? (
        <MarkdownBlockHandleMenu
          editor={editor}
          blockKey={blockHandleMenu.blockKey}
          position={{ top: blockHandleMenu.top, left: blockHandleMenu.left }}
          {...(updatedAt !== undefined ? { updatedAt } : {})}
          onClose={() => setBlockHandleMenu(null)}
          onComment={() =>
            onToast?.(intl.formatMessage({ id: "library.editor.commentUnavailable" }))
          }
          onAiEdit={(text) =>
            openAiEdit(text, {
              top: blockHandleMenu.top + 28,
              left: blockHandleMenu.left + 32,
            })
          }
          onToast={(message) => onToast?.(message)}
        />
      ) : null}

      {aiEdit ? (
        <MarkdownAiEditPopover
          text={aiEdit.text}
          position={{ top: aiEdit.top, left: aiEdit.left }}
          onClose={() => setAiEdit(null)}
          onSubmit={(instruction) => {
            onAiEdit(aiEdit.text, instruction);
            setAiEdit(null);
          }}
        />
      ) : null}

      <MarkdownSelectionToolbar
        editor={editor}
        anchor={anchor}
        toolbarRef={toolbarRef}
        onPointerEnter={handleToolbarPointerEnter}
        onPointerLeave={handleToolbarPointerLeave}
        onComment={() =>
          onToast?.(intl.formatMessage({ id: "library.editor.commentUnavailable" }))
        }
        onAiEdit={(text) =>
          openAiEdit(text, {
            top: (anchor?.top ?? 0) + 8,
            left: anchor?.left ?? 0,
          })
        }
      />
    </div>
  );
}
