import { useEffect, useRef, useState } from "react";
import {
  ArrowDownToLineIcon,
  ArrowUpToLineIcon,
  AlignCenterIcon,
  AlignLeftIcon,
  AlignRightIcon,
  CheckIcon,
  ChevronRightIcon,
  CopyIcon,
  CopyPlusIcon,
  IndentDecreaseIcon,
  IndentIncreaseIcon,
  Link2Icon,
  MessageSquareIcon,
  ScissorsIcon,
  SparklesIcon,
  Trash2Icon,
} from "lucide-react";
import type { LexicalEditor } from "lexical";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { writeLibraryClipboardText } from "@/library/libraryClipboard.js";
import {
  alignBlock,
  deleteBlock,
  duplicateBlock,
  indentBlock,
  insertBlockAbove,
  insertBlockBelow,
  readBlockAlignment,
  readBlockText,
} from "@/library/preview/viewers/markdownBlockActions.js";
import {
  MARKDOWN_TOOLBAR_BLOCK_ITEMS,
  applyBlockMenuAction,
  type MarkdownBlockMenuItem,
} from "@/library/preview/viewers/markdownBlockMenuModel.js";

/** 块类型网格中的短标签；段落用 T，标题用 H1-H6，其余保留图标。 */
function blockGridLabel(item: MarkdownBlockMenuItem): string | null {
  if (item.id === "paragraph") return "T";
  if (/^h[1-6]$/u.test(item.id)) return item.id.toUpperCase();
  return null;
}

/**
 * 块左侧手柄菜单，布局参考 WorkBuddy：
 * 块类型网格 → AI 编辑 → 缩进和对齐 → 复制链接/创建副本/复制/剪切/删除 → 评论。
 */
export function MarkdownBlockHandleMenu({
  editor,
  blockKey,
  position,
  updatedAt,
  onClose,
  onAiEdit,
  onComment,
  onToast,
}: {
  editor: LexicalEditor;
  blockKey: string;
  position: { top: number; left: number };
  updatedAt?: number;
  onClose(): void;
  onAiEdit(text: string): void;
  onComment(): void;
  onToast(message: string): void;
}) {
  const { intl, locale } = useQuinIntl();
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [alignOpen, setAlignOpen] = useState(false);

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target;
      if (target instanceof Node && menuRef.current?.contains(target)) return;
      onClose();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", handlePointerDown, true);
    window.addEventListener("keydown", handleKeyDown, true);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown, true);
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [onClose]);

  const run = (action: () => void) => {
    action();
    onClose();
    editor.focus();
  };

  const copyBlockText = () => {
    void writeLibraryClipboardText(readBlockText(editor, blockKey)).then((ok) => {
      onToast(
        intl.formatMessage({ id: ok ? "library.editor.blockCopied" : "library.code.copyFailed" }),
      );
    });
  };

  const copyBlockLink = () => {
    const base = typeof window === "undefined" ? "" : window.location.href.split("#")[0];
    void writeLibraryClipboardText(`${base}#${blockKey}`).then((ok) => {
      onToast(
        intl.formatMessage({ id: ok ? "library.copiedLink" : "library.code.copyFailed" }),
      );
    });
  };

  const cutBlock = () => {
    void writeLibraryClipboardText(readBlockText(editor, blockKey)).then((ok) => {
      if (!ok) {
        onToast(intl.formatMessage({ id: "library.code.copyFailed" }));
        return;
      }
      deleteBlock(editor, blockKey);
      onClose();
    });
  };

  const alignment = readBlockAlignment(editor, blockKey);
  const updatedLabel =
    updatedAt !== undefined
      ? new Intl.DateTimeFormat(locale, {
          month: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }).format(new Date(updatedAt))
      : null;

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label={intl.formatMessage({ id: "library.editor.blockMenu" })}
      className="library-markdown-block-handle-menu"
      style={{ top: position.top, left: position.left }}
      onMouseDown={(event) => event.preventDefault()}
    >
      <div className="library-markdown-block-type-grid" role="group">
        {MARKDOWN_TOOLBAR_BLOCK_ITEMS.map((item) => {
          const Icon = item.icon;
          const label = blockGridLabel(item);
          const aria = item.label ?? intl.formatMessage({ id: item.labelKey ?? "" });
          return (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              title={aria}
              aria-label={aria}
              className="library-markdown-block-type-button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => run(() => applyBlockMenuAction(editor, blockKey, item.id, false))}
            >
              {label ? (
                <span className="library-markdown-block-type-label">{label}</span>
              ) : (
                <Icon className="size-4" />
              )}
            </button>
          );
        })}
      </div>

      <div className="library-markdown-block-handle-separator" role="separator" />
      <button
        type="button"
        role="menuitem"
        className="library-markdown-block-handle-item"
        onClick={() => run(() => onAiEdit(readBlockText(editor, blockKey)))}
      >
        <SparklesIcon className="size-3.5" />
        {intl.formatMessage({ id: "library.editor.aiEdit" })}
      </button>

      <button
        type="button"
        role="menuitem"
        className="library-markdown-block-handle-item"
        onClick={() => run(() => insertBlockAbove(editor, blockKey))}
      >
        <ArrowUpToLineIcon className="size-3.5" />
        {intl.formatMessage({ id: "library.editor.insertAbove" })}
      </button>
      <button
        type="button"
        role="menuitem"
        className="library-markdown-block-handle-item"
        onClick={() => run(() => insertBlockBelow(editor, blockKey))}
      >
        <ArrowDownToLineIcon className="size-3.5" />
        {intl.formatMessage({ id: "library.editor.insertBelow" })}
      </button>

      <div
        className="library-markdown-block-handle-flyout-anchor"
        onMouseEnter={() => setAlignOpen(true)}
        onMouseLeave={() => setAlignOpen(false)}
      >
        <button
          type="button"
          role="menuitem"
          className="library-markdown-block-handle-item"
          aria-haspopup="menu"
          aria-expanded={alignOpen}
          onClick={() => setAlignOpen(true)}
        >
          <IndentIncreaseIcon className="size-3.5" />
          {intl.formatMessage({ id: "library.editor.indentAlign" })}
          <ChevronRightIcon className="ms-auto size-3.5" />
        </button>
        {alignOpen ? (
          <div
            role="menu"
            aria-label={intl.formatMessage({ id: "library.editor.indentAlign" })}
            className="library-markdown-block-handle-flyout"
          >
            <button type="button" onClick={() => run(() => indentBlock(editor, 1))}>
              <IndentIncreaseIcon className="size-3.5" />
              {intl.formatMessage({ id: "library.editor.indent" })}
            </button>
            <button type="button" onClick={() => run(() => indentBlock(editor, -1))}>
              <IndentDecreaseIcon className="size-3.5" />
              {intl.formatMessage({ id: "library.editor.outdent" })}
            </button>
            <button type="button" onClick={() => run(() => alignBlock(editor, "left"))}>
              <AlignLeftIcon className="size-3.5" />
              {intl.formatMessage({ id: "library.editor.alignLeft" })}
              {alignment === "left" ? (
                <CheckIcon className="library-markdown-block-handle-flyout-check size-3.5" />
              ) : null}
            </button>
            <button type="button" onClick={() => run(() => alignBlock(editor, "center"))}>
              <AlignCenterIcon className="size-3.5" />
              {intl.formatMessage({ id: "library.editor.alignCenter" })}
              {alignment === "center" ? (
                <CheckIcon className="library-markdown-block-handle-flyout-check size-3.5" />
              ) : null}
            </button>
            <button type="button" onClick={() => run(() => alignBlock(editor, "right"))}>
              <AlignRightIcon className="size-3.5" />
              {intl.formatMessage({ id: "library.editor.alignRight" })}
              {alignment === "right" ? (
                <CheckIcon className="library-markdown-block-handle-flyout-check size-3.5" />
              ) : null}
            </button>
          </div>
        ) : null}
      </div>

      <button
        type="button"
        role="menuitem"
        className="library-markdown-block-handle-item"
        onClick={() => run(copyBlockLink)}
      >
        <Link2Icon className="size-3.5" />
        {intl.formatMessage({ id: "library.preview.copyLink" })}
      </button>
      <button
        type="button"
        role="menuitem"
        className="library-markdown-block-handle-item"
        onClick={() => run(() => duplicateBlock(editor, blockKey))}
      >
        <CopyPlusIcon className="size-3.5" />
        {intl.formatMessage({ id: "library.editor.duplicateBlock" })}
      </button>
      <button
        type="button"
        role="menuitem"
        className="library-markdown-block-handle-item"
        onClick={() => run(copyBlockText)}
      >
        <CopyIcon className="size-3.5" />
        {intl.formatMessage({ id: "library.editor.copy" })}
      </button>
      <button
        type="button"
        role="menuitem"
        className="library-markdown-block-handle-item"
        onClick={cutBlock}
      >
        <ScissorsIcon className="size-3.5" />
        {intl.formatMessage({ id: "library.editor.cut" })}
      </button>
      <button
        type="button"
        role="menuitem"
        className="library-markdown-block-handle-item is-danger"
        onClick={() => run(() => deleteBlock(editor, blockKey))}
      >
        <Trash2Icon className="size-3.5" />
        {intl.formatMessage({ id: "library.menu.delete" })}
      </button>

      <div className="library-markdown-block-handle-separator" role="separator" />
      <button
        type="button"
        role="menuitem"
        className="library-markdown-block-handle-item"
        onClick={() => {
          onComment();
          onClose();
        }}
      >
        <MessageSquareIcon className="size-3.5" />
        {intl.formatMessage({ id: "library.editor.comment" })}
      </button>

      {updatedLabel ? (
        <div className="library-markdown-block-handle-footer">
          <span>
            {intl.formatMessage({ id: "library.editor.recentEditor" })}:{" "}
            {intl.formatMessage({ id: "library.author.local" })}
          </span>
          <span>{updatedLabel}</span>
        </div>
      ) : null}
    </div>
  );
}
