import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { NodeSelection } from "@tiptap/pm/state";
import type { Editor } from "@tiptap/react";
import type { LucideIcon } from "lucide-react";
import {
  BoldIcon,
  CodeIcon,
  ItalicIcon,
  LinkIcon,
  ListIcon,
  ListOrderedIcon,
  QuoteIcon,
  RemoveFormattingIcon,
  StrikethroughIcon,
  TypeIcon,
  UnderlineIcon,
  UnlinkIcon,
} from "lucide-react";
import { cn } from "@/components/lib/utils.js";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.js";
import { useLuanIntl } from "@/i18n/IntlProvider.js";
import { LibraryAddLinkDialog } from "@/library/LibraryAddLinkDialog.js";

/**
 * 选区浮动工具条（Tiptap 3）：
 * T ▾（块类型）｜ B I U S 🔗 取消链接 </> 清除格式 ｜ A ▾（文字颜色）。
 * 迁移自 Lexical 版（.library-lexical-backup/LibraryEditorToolbar.tsx），按钮顺序、显隐规则、文案与视觉与其一致，
 * 少数有意偏离之处（钳制、翻转、取消链接、清除格式范围）在各自位置有说明。
 *
 * 宿主把本组件挂在滚动容器的兄弟节点上，浮条只能靠视口坐标自己定位：
 * 面板左缘要钳制，否则居中在短行选区上的浮条会越过边界压到左侧资料库列表。
 */

type MarkKind = "bold" | "italic" | "underline" | "strike" | "code";
type BlockKind = "paragraph" | "h1" | "h2" | "h3" | "bullet" | "ordered" | "quote";

const HEADING_LEVELS: Record<"h1" | "h2" | "h3", 1 | 2 | 3> = { h1: 1, h2: 2, h3: 3 };

const TEXT_COLORS: Array<{ id: string; value: string | null }> = [
  { id: "default", value: null },
  { id: "red", value: "#ef5350" },
  { id: "orange", value: "#ffa726" },
  { id: "green", value: "#66bb6a" },
  { id: "blue", value: "#4ba3f5" },
  { id: "purple", value: "#ab47bc" },
  { id: "yellow", value: "#fdd835" },
];

const MARK_BUTTONS: Array<{ kind: MarkKind; labelId: string; Icon: LucideIcon }> = [
  { kind: "bold", labelId: "library.editor.bold", Icon: BoldIcon },
  { kind: "italic", labelId: "library.editor.italic", Icon: ItalicIcon },
  { kind: "underline", labelId: "library.editor.underline", Icon: UnderlineIcon },
  { kind: "strike", labelId: "library.editor.strikethrough", Icon: StrikethroughIcon },
];

const TOOLBAR_BUTTON = "inline-grid size-9 place-items-center rounded-md transition-colors";
const TOOLBAR_BUTTON_IDLE = "text-foreground-subtle hover:bg-surface-hover hover:text-foreground";
/** 选中态沿用全仓统一的 surface-hover + 前景色高亮（与侧栏选中行同款）。 */
const TOOLBAR_BUTTON_ACTIVE = "bg-surface-hover text-foreground";
const BLOCK_TRIGGER =
  "inline-flex h-9 items-center gap-1.5 rounded-md px-2 text-ui-base text-foreground-subtle hover:bg-surface-hover hover:text-foreground";
const COLOR_TRIGGER =
  "inline-flex h-8 items-center gap-0.5 rounded-md px-1.5 text-ui-base font-medium text-foreground-subtle hover:bg-surface-hover hover:text-foreground";

/** 浮条高度（py-1.5 × 2 + 内容行 36px）；停在选区上方 4px 处，与参考实现的 52px 一致。 */
const TOOLBAR_HEIGHT = 48;
const TOOLBAR_OFFSET = TOOLBAR_HEIGHT + 4;
/** 与面板左右边缘的最小间距。 */
const PANEL_INSET = 8;

interface ToolbarAnchor {
  top: number;
  bottom: number;
  centerX: number;
  paneTop: number;
  paneLeft: number;
  paneRight: number;
  viewportWidth: number;
}

/**
 * 读取当前选区在视口中的位置。选区不可用时返回 null（浮条收起）。
 * 只排除节点选区（图片等），与参考实现一致；Ctrl+A 的 AllSelection 要保留，
 * 否则全选后浮条消失，没法再对全文应用格式。
 */
function readAnchor(editor: Editor): ToolbarAnchor | null {
  const { selection } = editor.state;
  const dom = editor.view.dom;
  if (
    selection.empty ||
    selection instanceof NodeSelection ||
    !dom.isConnected ||
    !dom.parentNode
  ) {
    return null;
  }
  // 焦点可能落在浮层里的输入框上（链接弹窗），此时 DOM 选区已不在编辑器内，
  // 但编辑器里的选区仍然有效，不能因此收起；只有用户真的在编辑器外另选了内容才收起。
  const domSelection = window.getSelection();
  if (domSelection && domSelection.rangeCount > 0 && !domSelection.isCollapsed) {
    const anchorNode = domSelection.anchorNode;
    if (!anchorNode || !dom.contains(anchorNode)) return null;
  }
  const start = editor.view.coordsAtPos(selection.from);
  const end = editor.view.coordsAtPos(selection.to, -1);
  const top = Math.min(start.top, end.top);
  const bottom = Math.max(start.bottom, end.bottom);
  const left = Math.min(start.left, end.left);
  const right = Math.max(start.right, end.right);
  // 内容列限宽居中，ContentEditable 的父级不是滚动容器，必须 closest 回溯到真正的面板边界。
  const paneRect = dom.closest(".library-editor-scroll")?.getBoundingClientRect() ?? null;
  const paneTop = paneRect?.top ?? 0;
  const paneBottom = paneRect?.bottom ?? window.innerHeight;
  // 选区随滚动移出面板可视区后不再跟手，否则浮条会被钳在面板边缘空挂着。
  if (bottom < paneTop || top > paneBottom) return null;
  return {
    top,
    bottom,
    centerX: (left + right) / 2,
    paneTop,
    paneLeft: paneRect?.left ?? 0,
    paneRight: paneRect?.right ?? window.innerWidth,
    viewportWidth: window.innerWidth,
  };
}

function ToolbarButton({
  label,
  onClick,
  active = false,
  children,
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cn(TOOLBAR_BUTTON, active ? TOOLBAR_BUTTON_ACTIVE : TOOLBAR_BUTTON_IDLE)}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export function LibraryEditorFloatingToolbar({ editor }: { editor: Editor }) {
  const { intl } = useLuanIntl();
  const [anchor, setAnchor] = useState<ToolbarAnchor | null>(null);
  const [toolbarWidth, setToolbarWidth] = useState(0);
  const [linkOpen, setLinkOpen] = useState(false);
  const toolbarRef = useRef<HTMLDivElement>(null);

  // Radix 的菜单 / 弹窗关闭时会把焦点收回触发器并覆盖同步 focus，
  // 延到下一帧再聚焦编辑器，否则选完块类型、颜色或链接后无法继续输入。
  const focusEditor = useCallback((): void => {
    requestAnimationFrame(() => {
      if (!editor.isDestroyed) editor.commands.focus();
    });
  }, [editor]);

  useEffect(() => {
    const handle = (): void => setAnchor(readAnchor(editor));
    // 选区与文档变化都会派发 transaction（update 只在文档变化时发），
    // 两者都要重算：选区决定位置，文档决定选中态。
    editor.on("transaction", handle);
    handle();
    // 浮层用视口坐标，滚动 / 缩放后必须重算才能贴住选区。
    document.addEventListener("scroll", handle, { capture: true, passive: true });
    window.addEventListener("resize", handle);
    return () => {
      editor.off("transaction", handle);
      document.removeEventListener("scroll", handle, { capture: true });
      window.removeEventListener("resize", handle);
    };
  }, [editor]);

  // 钳制需要浮条自身宽度：先渲染再在布局阶段量宽，第二次渲染发生在绘制前，看不到溢出的一帧。
  useLayoutEffect(() => {
    const element = toolbarRef.current;
    if (!element) return;
    const width = element.getBoundingClientRect().width;
    setToolbarWidth((previous) => (Math.abs(previous - width) < 0.5 ? previous : width));
  }, [anchor]);

  // 列表项内部的段落本身就是 paragraph，setParagraph/setBlockType 不会拆掉列表外层；
  // 参考实现的 $setBlocksType 是整体替换块（列表也会被换掉），所以先 toggle 掉所在列表类型再改块类型。
  const exitList = useCallback((): void => {
    // isActive 走 editor.xxx 调用（原型方法不能解构，会丢 this）。
    if (editor.isActive("bulletList")) editor.commands.toggleBulletList();
    else if (editor.isActive("orderedList")) editor.commands.toggleOrderedList();
    else if (editor.isActive("taskList")) editor.commands.toggleTaskList();
  }, [editor]);

  const applyBlockType = useCallback(
    (kind: BlockKind): void => {
      const { commands } = editor;
      if (kind === "paragraph") {
        exitList();
        commands.setParagraph();
      } else if (kind === "bullet") {
        commands.toggleBulletList();
      } else if (kind === "ordered") {
        commands.toggleOrderedList();
      } else if (kind === "quote") {
        exitList();
        commands.toggleBlockquote();
      } else {
        exitList();
        commands.toggleHeading({ level: HEADING_LEVELS[kind] });
      }
      focusEditor();
    },
    [editor, exitList, focusEditor],
  );

  const applyMark = useCallback(
    (kind: MarkKind): void => {
      const { commands } = editor;
      if (kind === "bold") commands.toggleBold();
      else if (kind === "italic") commands.toggleItalic();
      else if (kind === "underline") commands.toggleUnderline();
      else if (kind === "strike") commands.toggleStrike();
      else commands.toggleCode();
      focusEditor();
    },
    [editor, focusEditor],
  );

  const clearFormatting = useCallback((): void => {
    // unsetAllMarks 清掉全部 mark（含链接），clearNodes 把块归一成段落，
    // 与参考实现「只清内联格式」不同，这里按 Tiptap 官方工具条的做法回到无格式状态。
    editor.chain().unsetAllMarks().unsetColor().clearNodes().run();
    focusEditor();
  }, [editor, focusEditor]);

  const applyTextColor = useCallback(
    (value: string | null): void => {
      if (value === null) editor.commands.unsetColor();
      else editor.commands.setColor(value);
      focusEditor();
    },
    [editor, focusEditor],
  );

  // 块类型下拉的当前类型文案。标题/列表按块取对应文案，引用与任务列表用最接近的既有 key
  // （参考实现在这两种块上会退回「正文」，显示与实际块类型不符）。
  // 注意不能解构 editor.isActive / getAttributes：Tiptap 里它们是原型方法，解构后调用会丢
  // this（内部 this.state 变成 undefined，直接抛 TypeError）。
  const currentBlockLabel = ((): string => {
    if (editor.isActive("heading")) {
      const level = Number(editor.getAttributes("heading").level) || 1;
      return intl.formatMessage({ id: `library.editor.heading.h${level}` });
    }
    if (editor.isActive("bulletList") || editor.isActive("taskList")) {
      return intl.formatMessage({ id: "library.editor.bulletList" });
    }
    if (editor.isActive("orderedList")) {
      return intl.formatMessage({ id: "library.editor.numberList" });
    }
    if (editor.isActive("blockquote")) return intl.formatMessage({ id: "library.editor.quote" });
    return intl.formatMessage({ id: "library.editor.paragraph" });
  })();

  const half = toolbarWidth / 2;
  const minCenter = anchor ? Math.max(anchor.paneLeft, 0) + PANEL_INSET + half : 0;
  const maxCenter = anchor
    ? Math.min(anchor.paneRight, anchor.viewportWidth) - PANEL_INSET - half
    : 0;
  const centerX = anchor
    ? Math.min(Math.max(anchor.centerX, minCenter), Math.max(minCenter, maxCenter))
    : 0;
  // 默认停在选区上方；面板顶部放不下时翻到下方，避免压住面板顶栏。
  const top = anchor
    ? anchor.top - TOOLBAR_OFFSET >= anchor.paneTop + 6
      ? anchor.top - TOOLBAR_OFFSET
      : anchor.bottom + PANEL_INSET
    : 0;

  return (
    <>
      {anchor ? (
        <div
          ref={toolbarRef}
          data-library-editor-toolbar
          className="fixed z-50 flex -translate-x-1/2 items-center gap-0.5 rounded-xl border border-border bg-popover px-1.5 py-1.5 shadow-lg"
          style={{ top, left: centerX }}
          onMouseDown={(event) => event.preventDefault()}
        >
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label={intl.formatMessage({ id: "library.editor.blockType" })}
              className={BLOCK_TRIGGER}
            >
              <TypeIcon className="size-4" aria-hidden="true" />
              <span className="min-w-0 truncate">{currentBlockLabel}</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-44">
              <DropdownMenuItem onSelect={() => applyBlockType("paragraph")}>
                {intl.formatMessage({ id: "library.editor.paragraph" })}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => applyBlockType("h1")}>
                {intl.formatMessage({ id: "library.editor.h1" })}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => applyBlockType("h2")}>
                {intl.formatMessage({ id: "library.editor.h2" })}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => applyBlockType("h3")}>
                {intl.formatMessage({ id: "library.editor.h3" })}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="gap-2" onSelect={() => applyBlockType("bullet")}>
                <ListIcon className="size-4" aria-hidden="true" />
                {intl.formatMessage({ id: "library.editor.bulletList" })}
              </DropdownMenuItem>
              <DropdownMenuItem className="gap-2" onSelect={() => applyBlockType("ordered")}>
                <ListOrderedIcon className="size-4" aria-hidden="true" />
                {intl.formatMessage({ id: "library.editor.numberList" })}
              </DropdownMenuItem>
              <DropdownMenuItem className="gap-2" onSelect={() => applyBlockType("quote")}>
                <QuoteIcon className="size-4" aria-hidden="true" />
                {intl.formatMessage({ id: "library.editor.quote" })}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <span className="mx-1 h-5 w-px bg-border" aria-hidden="true" />
          {MARK_BUTTONS.map(({ kind, labelId, Icon }) => (
            <ToolbarButton
              key={kind}
              label={intl.formatMessage({ id: labelId })}
              active={editor.isActive(kind)}
              onClick={() => applyMark(kind)}
            >
              <Icon className="size-4" aria-hidden="true" />
            </ToolbarButton>
          ))}
          <ToolbarButton
            label={intl.formatMessage({ id: "library.editor.link" })}
            active={editor.isActive("link")}
            onClick={() => setLinkOpen(true)}
          >
            <LinkIcon className="size-4" aria-hidden="true" />
          </ToolbarButton>
          {/* 参考实现把「移除链接」放在链接输入浮层里；这里链接改走弹窗，取消链接独立成按钮，
              只在选区落在链接上时出现，避免常驻按钮在无链接时误导。 */}
          {editor.isActive("link") ? (
            <ToolbarButton
              label={intl.formatMessage({ id: "library.editor.unlink" })}
              onClick={() => {
                editor.commands.unsetLink();
                focusEditor();
              }}
            >
              <UnlinkIcon className="size-4" aria-hidden="true" />
            </ToolbarButton>
          ) : null}
          <ToolbarButton
            label={intl.formatMessage({ id: "library.editor.code" })}
            active={editor.isActive("code")}
            onClick={() => applyMark("code")}
          >
            <CodeIcon className="size-4" aria-hidden="true" />
          </ToolbarButton>
          <ToolbarButton
            label={intl.formatMessage({ id: "library.editor.clearFormat" })}
            onClick={clearFormatting}
          >
            <RemoveFormattingIcon className="size-4" aria-hidden="true" />
          </ToolbarButton>
          <span className="mx-1 h-5 w-px bg-border" aria-hidden="true" />
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label={intl.formatMessage({ id: "library.editor.textColor" })}
              className={COLOR_TRIGGER}
            >
              A
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-36">
              {TEXT_COLORS.map((color) => (
                <DropdownMenuItem
                  key={color.id}
                  className="gap-2"
                  onSelect={() => applyTextColor(color.value)}
                >
                  <span
                    className="inline-block size-3 rounded-full border border-border"
                    style={{ background: color.value ?? "transparent" }}
                    aria-hidden="true"
                  />
                  {intl.formatMessage({ id: `library.editor.color.${color.id}` })}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ) : null}
      {/* 弹窗挂成浮条的兄弟节点：浮条容器 onMouseDown preventDefault，
          弹窗走 portal 后 React 事件仍会冒泡到浮条，会拦掉弹窗内输入框的点击定位。 */}
      <LibraryAddLinkDialog
        open={linkOpen}
        onClose={() => {
          setLinkOpen(false);
          focusEditor();
        }}
        onConfirm={(input) => {
          // 弹窗的标题字段属于「新建链接条目」场景，内联链接只需要 URL。
          editor.commands.setLink({ href: input.url });
          setLinkOpen(false);
          focusEditor();
        }}
      />
    </>
  );
}
