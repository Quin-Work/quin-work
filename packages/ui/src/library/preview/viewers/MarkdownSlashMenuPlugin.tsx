import { useEffect, useRef, type RefObject } from "react";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  $isTextNode,
  type LexicalEditor,
} from "lexical";
import { $isCodeNode } from "@lexical/code";
import { $isHeadingNode, $isQuoteNode } from "@lexical/rich-text";
import { detectSlashMenuText } from "@/library/preview/viewers/markdownBlockMenuModel.js";

export type SlashMenuMode = "idle" | "slash" | "button";

export interface SlashMenuOpenPayload {
  blockKey: string;
  query: string;
  /** `/` 在块内文本中的偏移；执行命令时从这里删除触发文本。 */
  slashOffset: number;
  top: number;
  left: number;
}

/** 斜杠菜单坐标：优先跟随 DOM 光标，测量不到时退回块元素位置。 */
function resolveMenuPosition(
  editor: LexicalEditor,
  blockKey: string,
  hostRef: RefObject<HTMLDivElement | null>,
): { top: number; left: number } {
  const host = hostRef.current;
  if (!host) return { top: 0, left: 0 };
  const hostRect = host.getBoundingClientRect();
  // 菜单宽约 208px；贴近右边缘时整体左移，避免被窗口裁切。
  const clampLeft = (left: number) =>
    Math.max(8, Math.min(left, hostRect.width - 216));
  // 斜杠菜单最高 520px；下方空间不足时翻到光标上方，避免整块跑到窗口外。
  const resolveTop = (rect: DOMRect) => {
    const below = rect.bottom - hostRect.top + 4;
    if (below + 520 <= hostRect.height) return below;
    return Math.max(8, rect.top - hostRect.top - 520 - 4);
  };
  const selection = window.getSelection();
  if (selection && selection.rangeCount > 0) {
    const rect = selection.getRangeAt(0).getBoundingClientRect();
    if (rect.width > 0 || rect.height > 0) {
      return {
        top: resolveTop(rect),
        left: clampLeft(rect.left - hostRect.left),
      };
    }
  }
  const block = editor.getElementByKey(blockKey);
  if (block) {
    const rect = block.getBoundingClientRect();
    return {
      top: resolveTop(rect),
      left: clampLeft(rect.left - hostRect.left),
    };
  }
  return { top: 0, left: 0 };
}

/**
 * 空段落里输入 `/` 时打开块菜单。
 *
 * - idle：检测到斜杠立即打开；
 * - slash：菜单已打开，继续把 `/` 之后的输入作为过滤词，失焦/离开该块时关闭；
 * - button：由左侧「+」打开的菜单，不再响应斜杠检测。
 */
export function MarkdownSlashMenuPlugin({
  hostRef,
  mode,
  onOpen,
  onQueryChange,
  onClose,
}: {
  hostRef: RefObject<HTMLDivElement | null>;
  mode: SlashMenuMode;
  onOpen(payload: SlashMenuOpenPayload): void;
  onQueryChange(query: string): void;
  onClose(): void;
}) {
  const [editor] = useLexicalComposerContext();
  const modeRef = useRef(mode);
  const onOpenRef = useRef(onOpen);
  const onQueryChangeRef = useRef(onQueryChange);
  const onCloseRef = useRef(onClose);
  modeRef.current = mode;
  onOpenRef.current = onOpen;
  onQueryChangeRef.current = onQueryChange;
  onCloseRef.current = onClose;

  useEffect(() => {
    return editor.registerUpdateListener(({ editorState }) => {
      if (modeRef.current === "button") return;

      const result = editorState.read(() => {
        const selection = $getSelection();
        if (!$isRangeSelection(selection) || !selection.isCollapsed()) return null;
        const block = selection.anchor.getNode().getTopLevelElement();
        if (!$isElementNode(block) || $isCodeNode(block)) return null;
        // 标题/引用同样允许唤起菜单；列表项的结构偏移跨 item，暂不接管。
        if (!$isHeadingNode(block) && !$isQuoteNode(block) && block.getType() !== "paragraph") {
          return null;
        }
        const anchorNode = selection.anchor.getNode();
        let textBeforeCaret = "";
        let textAfterCaret = "";
        if ($isTextNode(anchorNode)) {
          let foundAnchor = false;
          for (const textNode of block.getAllTextNodes()) {
            const content = textNode.getTextContent();
            if (!foundAnchor && textNode.is(anchorNode)) {
              const within = Math.min(selection.anchor.offset, content.length);
              textBeforeCaret += content.slice(0, within);
              textAfterCaret += content.slice(within);
              foundAnchor = true;
              continue;
            }
            if (foundAnchor) textAfterCaret += content;
            else textBeforeCaret += content;
          }
          // 只在光标位于块尾时接管：菜单执行会删除 /query，避免误删光标后的正文。
          if (textAfterCaret.trim().length > 0) return null;
        } else {
          // 光标落在行间（ElementPoint）时退化为整块文本；斜杠通常只会出现在文本节点里。
          textBeforeCaret = block.getTextContent();
        }
        const context = detectSlashMenuText(textBeforeCaret);
        if (context === null) return null;
        return {
          blockKey: block.getKey(),
          query: context.query,
          // 与 clearTriggerText 的文本节点累计口径一致，忽略行间换行节点。
          slashOffset: context.slashOffset,
        };
      });

      if (result === null) {
        if (modeRef.current === "slash") onCloseRef.current();
        return;
      }

      if (modeRef.current === "slash") {
        onQueryChangeRef.current(result.query);
        return;
      }

      onOpenRef.current({
        ...result,
        ...resolveMenuPosition(editor, result.blockKey, hostRef),
      });
    });
  }, [editor, hostRef]);

  return null;
}
