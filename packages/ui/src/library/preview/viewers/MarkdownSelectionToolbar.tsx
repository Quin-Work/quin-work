import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import type { LexicalEditor } from "lexical";
import {
  BoldIcon,
  ChevronDownIcon,
  CodeXmlIcon,
  ItalicIcon,
  Link2Icon,
  MessageSquareIcon,
  SparklesIcon,
  StrikethroughIcon,
  UnderlineIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import type { MarkdownSelectionAnchor } from "@/library/preview/viewers/markdownSelectionAnchor.js";
import {
  applySelectionBlockType,
  applySelectionLink,
  readSelectionLinkUrl,
  readSelectionText,
  removeSelectionLink,
  setSelectionTextColor,
  toggleSelectionFormat,
  type MarkdownSelectionBlockType,
} from "@/library/preview/viewers/markdownSelectionActions.js";
import { MARKDOWN_TOOLBAR_BLOCK_ITEMS } from "@/library/preview/viewers/markdownBlockMenuModel.js";

export type { MarkdownSelectionAnchor } from "@/library/preview/viewers/markdownSelectionAnchor.js";

export interface MarkdownSelectionToolbarProps {
  editor: LexicalEditor | null;
  anchor: MarkdownSelectionAnchor | null;
  toolbarRef?: RefObject<HTMLDivElement | null>;
  onPointerEnter?(): void;
  onPointerLeave?(): void;
  onAiEdit(text: string): void;
  onComment(): void;
}

/** WorkBuddy 工具栏的文字颜色色板（紧凑的字母 A 色块）。 */
const TOOLBAR_COLORS: ReadonlyArray<{ id: string; value: string | null; color: string }> = [
  { id: "default", value: null, color: "var(--color-foreground)" },
  { id: "green", value: "var(--color-terminal-bright-green)", color: "#34C759" },
  { id: "orange", value: "var(--color-terminal-bright-yellow)", color: "#FF9500" },
  { id: "red", value: "var(--color-terminal-bright-red)", color: "#FF3B30" },
  { id: "blue", value: "var(--color-terminal-bright-blue)", color: "#0A84FF" },
];

type ToolbarMenu = "block" | "link" | "color" | null;

function ToolbarButton({
  label,
  onClick,
  expanded,
  children,
  className,
}: {
  label: string;
  onClick(): void;
  expanded?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      aria-label={label}
      title={label}
      aria-haspopup={expanded === undefined ? undefined : "menu"}
      aria-expanded={expanded}
      className={className}
      onMouseDown={(event) => event.preventDefault()}
      onPointerDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

function ToolbarSeparator() {
  return <span className="library-markdown-toolbar-separator" aria-hidden="true" />;
}

/**
 * Markdown 选区悬浮工具栏，按 WorkBuddy 截图对齐：
 * AI 编辑 | T | B I U S 链接 行内代码 | A | 评论。
 * 仅在非空选区旁出现；所有按钮保持编辑器焦点与选区。
 */
export function MarkdownSelectionToolbar({
  editor,
  anchor,
  toolbarRef,
  onPointerEnter,
  onPointerLeave,
  onAiEdit,
  onComment,
}: MarkdownSelectionToolbarProps) {
  const { intl } = useQuinIntl();
  const [openMenu, setOpenMenu] = useState<ToolbarMenu>(null);
  const [linkValue, setLinkValue] = useState("");
  const [linkError, setLinkError] = useState<string | null>(null);
  const linkInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setOpenMenu(null);
    setLinkError(null);
  }, [anchor]);

  useEffect(() => {
    if (openMenu === null) return;
    const closeOnOutside = (event: MouseEvent) => {
      const target = event.target;
      if (target instanceof Node && toolbarRef?.current?.contains(target)) return;
      setOpenMenu(null);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("mousedown", closeOnOutside, true);
    window.addEventListener("keydown", closeOnEscape, true);
    return () => {
      document.removeEventListener("mousedown", closeOnOutside, true);
      window.removeEventListener("keydown", closeOnEscape, true);
    };
  }, [openMenu, toolbarRef]);

  useEffect(() => {
    if (openMenu === "link") linkInputRef.current?.focus();
  }, [openMenu]);

  if (!editor || !anchor) return null;

  const message = (id: string) => intl.formatMessage({ id });
  const run = (action: (target: LexicalEditor) => void) => () => {
    action(editor);
    editor.focus();
  };

  const chooseBlock = (id: MarkdownSelectionBlockType) => {
    applySelectionBlockType(editor, id);
    setOpenMenu(null);
    editor.focus();
  };

  const openLinkMenu = () => {
    setLinkValue(readSelectionLinkUrl(editor));
    setLinkError(null);
    setOpenMenu(openMenu === "link" ? null : "link");
  };

  const commitLink = () => {
    if (!applySelectionLink(editor, linkValue)) {
      setLinkError(message("library.editor.linkInvalid"));
      return;
    }
    setLinkError(null);
    setOpenMenu(null);
    editor.focus();
  };

  const removeLink = () => {
    removeSelectionLink(editor);
    setLinkValue("");
    setOpenMenu(null);
    editor.focus();
  };

  const chooseColor = (color: string | null) => {
    setSelectionTextColor(editor, color);
    setOpenMenu(null);
    editor.focus();
  };

  return (
    <div
      ref={toolbarRef}
      role="toolbar"
      aria-label={message("library.editor.toolbar")}
      data-top={anchor.top}
      data-left={anchor.left}
      style={{
        top: anchor.top,
        left: anchor.left,
        transform:
          anchor.placement === "below" ? "translate(-50%, 0)" : "translate(-50%, -100%)",
      }}
      className="library-markdown-floating-toolbar"
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
    >
      <ToolbarButton
        label={message("library.editor.aiEdit")}
        className="library-markdown-floating-toolbar-label"
        onClick={() => onAiEdit(readSelectionText(editor))}
      >
        <SparklesIcon className="size-3.5" />
        <span>{message("library.editor.aiEdit")}</span>
      </ToolbarButton>
      <ToolbarSeparator />

      <div className="relative">
        <ToolbarButton
          label={message("library.editor.blockType")}
          className="library-markdown-floating-toolbar-label"
          expanded={openMenu === "block"}
          onClick={() => setOpenMenu(openMenu === "block" ? null : "block")}
        >
          <span className="text-ui-base font-semibold">T</span>
          <ChevronDownIcon className="size-3" />
        </ToolbarButton>
        {openMenu === "block" ? (
          <div role="menu" className="library-markdown-toolbar-menu">
            {MARKDOWN_TOOLBAR_BLOCK_ITEMS.map((item) => {
              const Icon = item.icon;
              const label = item.label ?? message(item.labelKey ?? "");
              return (
                <button
                  key={item.id}
                  type="button"
                  role="menuitem"
                  className="library-markdown-toolbar-menu-item"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => chooseBlock(item.id as MarkdownSelectionBlockType)}
                >
                  <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
      <ToolbarSeparator />

      <ToolbarButton
        label={message("library.editor.bold")}
        onClick={run((target) => toggleSelectionFormat(target, "bold"))}
      >
        <BoldIcon className="size-4" />
      </ToolbarButton>
      <ToolbarButton
        label={message("library.editor.italic")}
        onClick={run((target) => toggleSelectionFormat(target, "italic"))}
      >
        <ItalicIcon className="size-4" />
      </ToolbarButton>
      <ToolbarButton
        label={message("library.editor.underline")}
        onClick={run((target) => toggleSelectionFormat(target, "underline"))}
      >
        <UnderlineIcon className="size-4" />
      </ToolbarButton>
      <ToolbarButton
        label={message("library.editor.strikethrough")}
        onClick={run((target) => toggleSelectionFormat(target, "strikethrough"))}
      >
        <StrikethroughIcon className="size-4" />
      </ToolbarButton>

      <div className="relative">
        <ToolbarButton
          label={message("library.editor.link")}
          expanded={openMenu === "link"}
          onClick={openLinkMenu}
        >
          <Link2Icon className="size-4" />
        </ToolbarButton>
        {openMenu === "link" ? (
          <div className="library-markdown-toolbar-popover">
            <input
              ref={linkInputRef}
              type="url"
              value={linkValue}
              placeholder={message("library.editor.linkPlaceholder")}
              aria-label={message("library.editor.link")}
              aria-invalid={linkError ? true : undefined}
              className="h-7 w-full rounded-md border border-input-border bg-input px-2 text-ui-sm text-foreground outline-none placeholder:text-foreground-subtlest"
              onChange={(event) => {
                setLinkValue(event.target.value);
                setLinkError(null);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  commitLink();
                } else if (event.key === "Escape") {
                  event.preventDefault();
                  setOpenMenu(null);
                }
              }}
            />
            {linkError ? (
              <p className="text-ui-xs text-destructive" role="alert">
                {linkError}
              </p>
            ) : null}
            <div className="flex items-center justify-end gap-1">
              {readSelectionLinkUrl(editor) ? (
                <Button type="button" variant="ghost" size="sm" onClick={removeLink}>
                  {message("library.editor.linkRemove")}
                </Button>
              ) : null}
              <Button type="button" size="sm" onClick={commitLink}>
                {message("library.editor.linkApply")}
              </Button>
            </div>
          </div>
        ) : null}
      </div>
      <ToolbarButton
        label={message("library.editor.code")}
        onClick={run((target) => toggleSelectionFormat(target, "code"))}
      >
        <CodeXmlIcon className="size-4" />
      </ToolbarButton>
      <ToolbarSeparator />

      <div className="relative">
        <ToolbarButton
          label={message("library.editor.textColor")}
          className="library-markdown-floating-toolbar-label"
          expanded={openMenu === "color"}
          onClick={() => setOpenMenu(openMenu === "color" ? null : "color")}
        >
          <span className="flex items-center gap-0.5 text-ui-base font-semibold">
            A
            <span className="library-markdown-color-indicator" />
          </span>
          <ChevronDownIcon className="size-3" />
        </ToolbarButton>
        {openMenu === "color" ? (
          <div
            role="menu"
            aria-label={message("library.editor.textColor")}
            className="library-markdown-color-row"
          >
            {TOOLBAR_COLORS.map((color) => (
              <button
                key={color.id}
                type="button"
                role="menuitem"
                aria-label={message(`library.editor.color.${color.id}`)}
                title={message(`library.editor.color.${color.id}`)}
                className="library-markdown-color-row-swatch"
                style={{ backgroundColor: color.color }}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => chooseColor(color.value)}
              >
                A
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <ToolbarSeparator />
      <ToolbarButton
        label={message("library.editor.comment")}
        className="library-markdown-floating-toolbar-label"
        onClick={onComment}
      >
        <MessageSquareIcon className="size-4" />
        <span>{message("library.editor.comment")}</span>
      </ToolbarButton>
    </div>
  );
}
