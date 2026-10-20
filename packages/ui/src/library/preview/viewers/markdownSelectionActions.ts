import type { ElementNode, LexicalEditor, LexicalNode } from "lexical";
import {
  $createParagraphNode,
  $getNodeByKey,
  $getRoot,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  $parseSerializedNode,
  $setSelection,
  INDENT_CONTENT_COMMAND,
  OUTDENT_CONTENT_COMMAND,
} from "lexical";
import {
  $isListItemNode,
  INSERT_CHECK_LIST_COMMAND,
  INSERT_ORDERED_LIST_COMMAND,
  INSERT_UNORDERED_LIST_COMMAND,
} from "@lexical/list";
import { $isLinkNode, $toggleLink } from "@lexical/link";
import { $createCodeNode } from "@lexical/code";
import {
  $createHeadingNode,
  $createQuoteNode,
  type HeadingTagType,
} from "@lexical/rich-text";
import { $patchStyleText, $setBlocksType } from "@lexical/selection";
import { writeLibraryClipboardText } from "@/library/libraryClipboard.js";

/** 读取当前 Lexical 选区的纯文本；没有 RangeSelection 时返回空串。 */
export function readSelectionText(editor: LexicalEditor): string {
  return editor.getEditorState().read(() => {
    const selection = $getSelection();
    return $isRangeSelection(selection) ? selection.getTextContent() : "";
  });
}

/**
 * 对当前选区切换行内格式（加粗/斜体/下划线/删除线/行内代码）。
 *
 * 下划线与文字颜色都没有 Markdown 持久化语法：编辑器内即时可见，写回 Markdown
 * 时会降级为纯文本（文本本身不会丢失），详见 UX 报告中的限制说明。
 */
export function toggleSelectionFormat(
  editor: LexicalEditor,
  format: "bold" | "italic" | "underline" | "strikethrough" | "code",
): void {
  editor.update(
    () => {
      const selection = $getSelection();
      // RangeSelection.toggleFormat 只改「下一段输入」的待用格式；
      // 工具栏需要立即作用于已选文本，因此使用 formatText（内部按现有格式取反）。
      if ($isRangeSelection(selection)) selection.formatText(format);
    },
    { discrete: true },
  );
}

/** 工具栏块类型下拉支持的持久化块类型。 */
export type MarkdownSelectionBlockType =
  | "paragraph"
  | "h1"
  | "h2"
  | "h3"
  | "h4"
  | "h5"
  | "h6"
  | "quote"
  | "code"
  | "bullet"
  | "number"
  | "check";

/** 把当前选区所在块切换为下拉菜单选择的块类型。 */
export function applySelectionBlockType(
  editor: LexicalEditor,
  type: MarkdownSelectionBlockType,
): void {
  switch (type) {
    case "paragraph":
      setSelectionBlock(editor, $createParagraphNode);
      return;
    case "h1":
    case "h2":
    case "h3":
    case "h4":
    case "h5":
    case "h6": {
      const tag = type as HeadingTagType;
      setSelectionBlock(editor, () => $createHeadingNode(tag));
      return;
    }
    case "quote":
      setSelectionBlock(editor, $createQuoteNode);
      return;
    case "code":
      setSelectionBlock(editor, $createCodeNode);
      return;
    case "bullet":
      insertSelectionList(editor, INSERT_UNORDERED_LIST_COMMAND);
      return;
    case "number":
      insertSelectionList(editor, INSERT_ORDERED_LIST_COMMAND);
      return;
    case "check":
      insertSelectionList(editor, INSERT_CHECK_LIST_COMMAND);
      return;
    default:
      return;
  }
}

/**
 * 给当前选区设置文字颜色。
 *
 * 颜色写入 Lexical TextNode 的 inline style；Markdown 没有颜色语法，写回时
 * 会自然降级为纯文本，但绝不会影响文本内容本身。传 null 表示清除颜色。
 */
export function setSelectionTextColor(
  editor: LexicalEditor,
  color: string | null,
): void {
  editor.update(
    () => {
      const selection = $getSelection();
      if ($isRangeSelection(selection)) {
        $patchStyleText(selection, { color });
      }
    },
    { discrete: true },
  );
}

/**
 * 归一化用户输入的链接。
 *
 * 只放行 http(s) 与 mailto；`javascript:`、`data:` 等危险协议直接拒绝。
 * 未写协议的普通域名补全为 https，方便用户只粘贴 `example.com`。
 */
export function normalizeLinkUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^(?:https?:|mailto:)/iu.test(trimmed)) return trimmed;
  if (/^[a-z][a-z0-9+.-]*:/iu.test(trimmed)) return null;
  return `https://${trimmed}`;
}

/** 对选区应用链接；空输入或非法协议返回 false，不修改编辑器。 */
export function applySelectionLink(editor: LexicalEditor, raw: string): boolean {
  if (!raw.trim()) {
    removeSelectionLink(editor);
    return true;
  }
  const url = normalizeLinkUrl(raw);
  if (!url) return false;
  // 直接调用 `$toggleLink`，不依赖 LinkPlugin 的命令注册；编辑器内仍由
  // LinkPlugin 负责点击行为，两条链路互不冲突。
  editor.update(
    () => {
      const selection = $getSelection();
      if ($isRangeSelection(selection) && !selection.isCollapsed()) {
        $toggleLink(url);
      }
    },
    { discrete: true },
  );
  return true;
}

/** 移除选区所在的链接节点。 */
export function removeSelectionLink(editor: LexicalEditor): void {
  editor.update(
    () => {
      const selection = $getSelection();
      if ($isRangeSelection(selection)) $toggleLink(null);
    },
    { discrete: true },
  );
}

/** 读取选区外层链接地址；没有链接时返回空串。 */
export function readSelectionLinkUrl(editor: LexicalEditor): string {
  return editor.getEditorState().read(() => {
    const selection = $getSelection();
    if (!$isRangeSelection(selection)) return "";
    for (const node of selection.getNodes()) {
      let current: typeof node | null = node;
      while (current !== null) {
        if ($isLinkNode(current)) return current.getURL();
        current = current.getParent();
      }
    }
    return "";
  });
}

/** 选中指定顶层块（块左侧拖拽把手点击后的最小可用行为）。 */
export function selectEditorBlock(editor: LexicalEditor, blockKey: string): void {
  editor.update(
    () => {
      const block = $getNodeByKey(blockKey);
      if ($isElementNode(block)) block.selectStart();
    },
    { discrete: true },
  );
  editor.focus();
}

/** 把当前选区所在块替换成指定块类型（正文 / 标题 / 引用 / 代码块）。 */
export function setSelectionBlock(
  editor: LexicalEditor,
  createBlock: () => ElementNode,
): void {
  editor.update(
    () => {
      const selection = $getSelection();
      if ($isRangeSelection(selection)) $setBlocksType(selection, createBlock);
    },
    { discrete: true },
  );
}

/** 通过列表命令插入/切换列表；ListPlugin 负责实际的节点重排。 */
export function insertSelectionList(
  editor: LexicalEditor,
  command:
    | typeof INSERT_UNORDERED_LIST_COMMAND
    | typeof INSERT_ORDERED_LIST_COMMAND
    | typeof INSERT_CHECK_LIST_COMMAND,
): void {
  editor.dispatchCommand(command, undefined);
}

/** 当前选区是否落在列表项内（工具栏据此启用缩进按钮）。 */
export function isSelectionInListItem(editor: LexicalEditor): boolean {
  return editor.getEditorState().read(() => {
    const selection = $getSelection();
    if (!$isRangeSelection(selection)) return false;
    return selection.getNodes().some((node) => {
      const parent = node.getParent();
      return (
        (parent !== null && $isListItemNode(parent)) || $isListItemNode(node)
      );
    });
  });
}

/**
 * 增加 / 减少缩进，仅对列表项生效。
 *
 * 普通段落的 `ElementNode.indent` 只是编辑器内的 padding，导出 Markdown 时
 * 会完全丢失。为避免让用户误以为缩进已保存，非列表选区在工具栏上禁用该动作，
 * 这里也只派发列表命令、不再改写普通块。
 */
export function indentSelection(editor: LexicalEditor, delta: 1 | -1): void {
  if (!isSelectionInListItem(editor)) return;
  editor.dispatchCommand(
    delta > 0 ? INDENT_CONTENT_COMMAND : OUTDENT_CONTENT_COMMAND,
    undefined,
  );
}

/** 删除当前选区内容；工具栏只在非空选区时出现，因此 isCollapsed 分支仅作防御。 */
export function deleteSelection(editor: LexicalEditor): void {
  editor.update(
    () => {
      const selection = $getSelection();
      if ($isRangeSelection(selection) && !selection.isCollapsed()) {
        selection.removeText();
      }
    },
    { discrete: true },
  );
}

/** 复制选区纯文本；图片等无文本节点不写入空内容。 */
export function copySelection(editor: LexicalEditor): Promise<boolean> {
  const text = readSelectionText(editor);
  if (!text) return Promise.resolve(false);
  return writeLibraryClipboardText(text);
}

/**
 * 先写剪贴板，成功后才删除，避免复制失败时内容被静默吞掉。
 *
 * 剪贴板写入是异步的；等待期间用户可能改选甚至删除节点。这里在开始时就
 * 捕获文本与选区克隆，写盘成功后恢复原选区再删除，绝不动用户的新选区。
 */
export function cutSelection(editor: LexicalEditor): Promise<boolean> {
  const snapshot = editor.getEditorState().read(() => {
    const selection = $getSelection();
    if (!$isRangeSelection(selection) || selection.isCollapsed()) return null;
    const text = selection.getTextContent();
    if (!text) return null;
    // clone() 冻结当前 anchor/focus；后续选区变化不会影响该副本。
    return { text, selection: selection.clone() };
  });
  if (!snapshot) return Promise.resolve(false);

  return writeLibraryClipboardText(snapshot.text).then((copied) => {
    if (!copied) return false;
    editor.update(
      () => {
        const saved = snapshot.selection;
        // 等待期间原节点可能已被删除；此时宁可保留内容，也不删除错误范围。
        if (
          $getNodeByKey(saved.anchor.key) === null ||
          $getNodeByKey(saved.focus.key) === null
        ) {
          return;
        }
        $setSelection(saved);
        const selection = $getSelection();
        if ($isRangeSelection(selection) && !selection.isCollapsed()) {
          selection.removeText();
        }
      },
      { discrete: true },
    );
    return true;
  });
}

/**
 * 深拷贝节点。
 *
 * ElementNode.exportJSON() 只包含自身属性、不含 children，因此需要先还原
 * 节点属性，再递归克隆子节点，才能保留标题/列表/代码块内的全部结构。
 */
function cloneNodeDeep(node: LexicalNode): LexicalNode {
  const clone = $parseSerializedNode(node.exportJSON());
  if ($isElementNode(node) && $isElementNode(clone)) {
    for (const child of node.getChildren()) {
      clone.append(cloneNodeDeep(child));
    }
  }
  return clone;
}

/**
 * 创建副本：克隆当前选区涉及的顶层块并插到原块之后。
 *
 * 深拷贝保留块内所有格式、列表与图片节点，比复制纯文本后再插入更接近
 * 「创建副本」的预期。
 */
export function duplicateSelection(editor: LexicalEditor): void {
  editor.update(
    () => {
      const selection = $getSelection();
      if (!$isRangeSelection(selection)) return;
      const blocks = new Set<ElementNode>();
      for (const node of selection.getNodes()) {
        const topLevel = node.getTopLevelElement();
        if ($isElementNode(topLevel)) blocks.add(topLevel);
      }
      if (blocks.size === 0) {
        const topLevel = selection.focus.getNode().getTopLevelElement();
        if ($isElementNode(topLevel)) blocks.add(topLevel);
      }

      let lastClone: LexicalNode | null = null;
      for (const block of blocks) {
        const clone = cloneNodeDeep(block);
        if ($isElementNode(clone)) clone.setIndent(block.getIndent());
        block.insertAfter(clone);
        lastClone = clone;
      }
      if (lastClone) lastClone.selectEnd();
      else $getRoot().selectEnd();
    },
    { discrete: true },
  );
}
