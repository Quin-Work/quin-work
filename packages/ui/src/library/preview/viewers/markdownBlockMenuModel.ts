/* eslint-disable max-lines -- 菜单数据表与块转换动作放在同一模块，避免每个动作都跨文件传 Lexical 工厂。 */
import type { LucideIcon } from "lucide-react";
import {
  FileIcon,
  FileVideoIcon,
  Heading1Icon,
  Heading2Icon,
  Heading3Icon,
  Heading4Icon,
  Heading5Icon,
  Heading6Icon,
  ImageIcon,
  ListChecksIcon,
  ListIcon,
  ListOrderedIcon,
  Columns3Icon,
  LightbulbIcon,
  ListCollapseIcon,
  MinusIcon,
  PilcrowIcon,
  QuoteIcon,
  SigmaIcon,
  SmilePlusIcon,
  SquareCodeIcon,
  Table2Icon,
} from "lucide-react";
import {
  $createParagraphNode,
  $createTextNode,
  $getNodeByKey,
  $isElementNode,
  type ElementNode,
  type LexicalEditor,
} from "lexical";
import { $createCodeNode } from "@lexical/code";
import {
  $createListItemNode,
  $createListNode,
  $isListNode,
} from "@lexical/list";
import {
  $createHeadingNode,
  $createQuoteNode,
  type HeadingTagType,
} from "@lexical/rich-text";
import { $createHorizontalRuleNode } from "@lexical/react/LexicalHorizontalRuleNode";

/** 块菜单可执行的动作；图片/视频或文件仅提示，不写入半成品。 */
export type MarkdownBlockMenuActionId =
  | "paragraph"
  | "image"
  | "video"
  | "file"
  | "h1"
  | "h2"
  | "h3"
  | "h4"
  | "h5"
  | "h6"
  | "bullet"
  | "number"
  | "check"
  | "quote"
  | "code"
  | "mermaid"
  | "divider"
  | "table"
  | "equation"
  | "callout"
  | "toggle"
  | "columns"
  | "emoji";

/** 菜单分组；斜杠菜单按组渲染标题，与 WorkBuddy 的基础块 / 媒体分组对齐。 */
export type MarkdownBlockMenuGroup = "basic" | "media";

/** 块菜单条目：图标、文案与搜索关键词（中英文都可命中）。 */
export interface MarkdownBlockMenuItem {
  readonly id: MarkdownBlockMenuActionId;
  readonly icon: LucideIcon;
  /** 部分条目（H1-H6）在两种语言下显示一致，直接给字面量。 */
  readonly label?: string;
  readonly labelKey?: string;
  readonly group: MarkdownBlockMenuGroup;
  /** 斜杠菜单右侧提示，例如 `/h1`；仅展示，不参与命令解析。 */
  readonly shortcut?: string;
  readonly keywords: ReadonlyArray<string>;
}

const HEADING_ITEMS: ReadonlyArray<MarkdownBlockMenuItem> = [
  { id: "h1", icon: Heading1Icon, labelKey: "library.editor.heading1", group: "basic", shortcut: "/bt1", keywords: ["h1", "heading 1", "标题1", "标题 1", "bt1"] },
  { id: "h2", icon: Heading2Icon, labelKey: "library.editor.heading2", group: "basic", shortcut: "/bt2", keywords: ["h2", "heading 2", "标题2", "标题 2", "bt2"] },
  { id: "h3", icon: Heading3Icon, labelKey: "library.editor.heading3", group: "basic", shortcut: "/bt3", keywords: ["h3", "heading 3", "标题3", "标题 3", "bt3"] },
  { id: "h4", icon: Heading4Icon, labelKey: "library.editor.heading4", group: "basic", shortcut: "/bt4", keywords: ["h4", "heading 4", "标题4", "标题 4", "bt4"] },
  { id: "h5", icon: Heading5Icon, labelKey: "library.editor.heading5", group: "basic", shortcut: "/bt5", keywords: ["h5", "heading 5", "标题5", "标题 5", "bt5"] },
  { id: "h6", icon: Heading6Icon, labelKey: "library.editor.heading6", group: "basic", shortcut: "/bt6", keywords: ["h6", "heading 6", "标题6", "标题 6", "bt6"] },
];

/** 斜杠菜单与块左侧「+」共用的完整块列表。 */
export const MARKDOWN_BLOCK_MENU_ITEMS: ReadonlyArray<MarkdownBlockMenuItem> = [
  {
    id: "paragraph",
    icon: PilcrowIcon,
    labelKey: "library.editor.paragraph",
    group: "basic",
    shortcut: "/wb",
    keywords: ["text", "paragraph", "正文", "文本", "段落"],
  },
  ...HEADING_ITEMS,
  {
    id: "bullet",
    icon: ListIcon,
    labelKey: "library.editor.bulletList",
    group: "basic",
    keywords: ["bullet", "unordered list", "项目符号", "无序列表"],
  },
  {
    id: "number",
    icon: ListOrderedIcon,
    labelKey: "library.editor.numberList",
    group: "basic",
    keywords: ["number", "ordered list", "编号", "有序列表"],
  },
  {
    id: "check",
    icon: ListChecksIcon,
    labelKey: "library.editor.taskList",
    group: "basic",
    keywords: ["task", "todo", "checklist", "任务", "待办"],
  },
  {
    id: "quote",
    icon: QuoteIcon,
    labelKey: "library.editor.quote",
    group: "basic",
    keywords: ["quote", "blockquote", "引用"],
  },
  {
    id: "code",
    icon: SquareCodeIcon,
    labelKey: "library.editor.codeBlock",
    group: "basic",
    shortcut: "/code",
    keywords: ["code", "codeblock", "代码", "代码块"],
  },
  {
    id: "divider",
    icon: MinusIcon,
    labelKey: "library.editor.divider",
    group: "basic",
    keywords: ["divider", "horizontal rule", "分割线", "分隔线"],
  },
  {
    id: "table",
    icon: Table2Icon,
    labelKey: "library.editor.table",
    group: "basic",
    keywords: ["table", "sheet", "grid", "表格", "数据表"],
  },
  {
    id: "equation",
    icon: SigmaIcon,
    labelKey: "library.editor.equation",
    group: "basic",
    keywords: ["equation", "formula", "math", "公式", "数学"],
  },
  {
    id: "callout",
    icon: LightbulbIcon,
    labelKey: "library.editor.callout",
    group: "basic",
    keywords: ["callout", "highlight", "note", "高亮块", "提示"],
  },
  {
    id: "toggle",
    icon: ListCollapseIcon,
    labelKey: "library.editor.toggle",
    group: "basic",
    keywords: ["toggle", "collapse", "details", "折叠块", "折叠"],
  },
  {
    id: "columns",
    icon: Columns3Icon,
    labelKey: "library.editor.columns",
    group: "basic",
    keywords: ["column", "columns", "layout", "分栏", "多栏"],
  },
  {
    id: "emoji",
    icon: SmilePlusIcon,
    labelKey: "library.editor.emoji",
    group: "basic",
    keywords: ["emoji", "smile", "表情", "颜文字"],
  },
  {
    id: "image",
    icon: ImageIcon,
    labelKey: "library.editor.image",
    group: "basic",
    shortcut: "/tp",
    keywords: ["image", "picture", "图片", "照片"],
  },
  {
    id: "video",
    icon: FileVideoIcon,
    labelKey: "library.editor.video",
    group: "basic",
    shortcut: "/sphwj",
    keywords: ["video", "media", "视频", "影片"],
  },
  {
    id: "file",
    icon: FileIcon,
    labelKey: "library.editor.file",
    group: "basic",
    shortcut: "/wj",
    keywords: ["file", "attachment", "文件", "附件"],
  },
  {
    id: "mermaid",
    icon: SquareCodeIcon,
    labelKey: "library.editor.mermaid",
    group: "basic",
    keywords: ["mermaid", "diagram", "chart", "图表", "流程图", "文本绘图"],
  },
];

/** 菜单分组标题。 */
export const MARKDOWN_BLOCK_MENU_GROUPS: ReadonlyArray<{
  readonly id: MarkdownBlockMenuGroup;
  readonly labelKey: string;
}> = [
  { id: "basic", labelKey: "library.editor.group.basic" },
  { id: "media", labelKey: "library.editor.group.media" },
];

/** 选区悬浮工具栏的块类型下拉：只保留可持久化的块类型。 */
const TOOLBAR_BLOCK_IDS: ReadonlySet<MarkdownBlockMenuActionId> = new Set([
  "paragraph",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "quote",
  "code",
  "bullet",
  "number",
  "check",
]);

export const MARKDOWN_TOOLBAR_BLOCK_ITEMS = MARKDOWN_BLOCK_MENU_ITEMS.filter((item) =>
  TOOLBAR_BLOCK_IDS.has(item.id),
);

/**
 * 按输入过滤块菜单。
 *
 * 关键词同时覆盖中英文，用户输入 `h3`、`标题` 或 `quote` 都能得到预期结果。
 */
export function filterBlockMenuItems(query: string): ReadonlyArray<MarkdownBlockMenuItem> {
  const normalized = query.trim().toLocaleLowerCase();
  if (!normalized) return MARKDOWN_BLOCK_MENU_ITEMS;
  // 中文按子串匹配；拉丁词按「词首」匹配，避免输入 `h` 时因为
  // paragraph / attachment 里含 h 而把无关块也带出来。
  const containsCjk = /[㐀-鿿]/u.test(normalized);
  const matches = (value: string) => {
    const lower = value.toLocaleLowerCase();
    if (containsCjk) return lower.includes(normalized);
    return lower.split(/\s+/u).some((word) => word.startsWith(normalized));
  };
  return MARKDOWN_BLOCK_MENU_ITEMS.filter(
    (item) => matches(item.label ?? "") || item.keywords.some(matches),
  );
}

/** 斜杠上下文：过滤词 + `/` 在块内文本中的偏移（执行命令时从这里开始删除）。 */
export interface MarkdownSlashMenuContext {
  readonly query: string;
  readonly slashOffset: number;
}

/**
 * 判定当前块文本是否触发了斜杠菜单。
 *
 * 与 WorkBuddy 对齐：取光标前最后一个 `/`，query 最长 20 个字符；
 * 光标不在文末或 query 已包含空白时关闭菜单。斜杠可以出现在行中间，
 * 普通正文 `a/b` 同样会触发（由用户继续输入或按 Escape 关闭）。
 */
export function detectSlashMenuContext(
  text: string,
  caretOffset: number,
): MarkdownSlashMenuContext | null {
  if (caretOffset !== text.length) return null;
  return detectSlashMenuText(text);
}

/**
 * 从“光标之前的块内文本”检测斜杠命令。
 *
 * 多行块（如引用）的 Lexical anchor offset 只相对当前文本节点，不能直接与整块
 * 文本长度比较；调用方需要先拼出光标前的文本，再用这个函数判断。
 */
export function detectSlashMenuText(
  textBeforeCaret: string,
): MarkdownSlashMenuContext | null {
  const slashOffset = textBeforeCaret.lastIndexOf("/");
  if (slashOffset < 0) return null;
  const query = textBeforeCaret.slice(slashOffset + 1);
  if (query.length > 20) return null;
  if (/\s/u.test(query)) return null;
  return { query, slashOffset };
}

/** 兼容旧调用点：只返回过滤词。 */
export function detectSlashMenuQuery(text: string, caretOffset: number): string | null {
  return detectSlashMenuContext(text, caretOffset)?.query ?? null;
}

/** 根据动作创建目标块；列表与分割线单独处理。 */
function createTargetBlock(actionId: MarkdownBlockMenuActionId): ElementNode | null {
  switch (actionId) {
    case "paragraph":
      return $createParagraphNode();
    case "h1":
    case "h2":
    case "h3":
    case "h4":
    case "h5":
    case "h6": {
      const tag = actionId as HeadingTagType;
      return $createHeadingNode(tag);
    }
    case "quote":
      return $createQuoteNode();
    case "code":
      return $createCodeNode();
    case "mermaid":
      return $createCodeNode("mermaid");
    default:
      return null;
  }
}

/**
 * 删除块内从 `triggerOffset` 到结尾的文本。
 *
 * ElementNode.select 的偏移是「子节点序号」而不是字符偏移；这里按文本节点逐段
 * 扣减，命中 `/` 所在文本后截断它并删除后续节点，保证前缀与格式不丢。
 */
export function removeSlashTriggerText(block: ElementNode, triggerOffset: number): void {
  const textLength = block.getTextContentSize();
  if (triggerOffset <= 0) {
    block.clear();
    return;
  }
  if (triggerOffset >= textLength) return;

  let remaining = triggerOffset;
  for (const textNode of block.getAllTextNodes()) {
    const size = textNode.getTextContentSize();
    if (remaining < size) {
      textNode.setTextContent(textNode.getTextContent().slice(0, remaining));
      let next = textNode.getNextSibling();
      while (next !== null) {
        const toRemove = next;
        next = next.getNextSibling();
        toRemove.remove();
      }
      return;
    }
    remaining -= size;
  }
}

export type MarkdownBlockMenuApplyResult = "applied" | "placeholder" | "missing";

/**
 * 把指定顶层块转换为菜单动作对应的类型。
 *
 * - `clear` 为 true 时先清空块内文本（斜杠菜单场景会残留 `/query`）；
 * - 图片/视频或文件没有可落地的 Markdown 插入通道，返回 placeholder 由调用方提示；
 * - 节点已不存在（例如等待菜单期间被删除）返回 missing，绝不抛错。
 */
export function applyBlockMenuAction(
  editor: LexicalEditor,
  blockKey: string,
  actionId: MarkdownBlockMenuActionId,
  clear: boolean,
  /** 斜杠菜单的 `/` 偏移；提供时只删除 `/query`，保留同一块里斜杠前的内容。 */
  triggerOffset?: number,
): MarkdownBlockMenuApplyResult {
  /** 删除触发文本：有偏移时保留前缀，否则整块清空（「+」菜单场景）。 */
  const clearTriggerText = (block: ElementNode) => {
    if (typeof triggerOffset !== "number") {
      block.clear();
      return;
    }
    removeSlashTriggerText(block, triggerOffset);
  };

  if (actionId === "image" || actionId === "video" || actionId === "file") {
    if (clear) {
      editor.update(
        () => {
          const block = $getNodeByKey(blockKey);
          if ($isElementNode(block)) clearTriggerText(block);
        },
        { discrete: true },
      );
    }
    return "placeholder";
  }

  let applied = false;
  editor.update(
    () => {
      const block = $getNodeByKey(blockKey);
      if (!$isElementNode(block)) return;
      if (clear) clearTriggerText(block);
      const children = block.getChildren();

      if (actionId === "divider") {
        const rule = $createHorizontalRuleNode();
        block.replace(rule);
        const trailing = $createParagraphNode();
        rule.insertAfter(trailing);
        trailing.selectStart();
        applied = true;
        return;
      }

      // 顶层列表的子节点是 ListItemNode，不能直接塞进段落/标题。
      // 同类列表直接改类型；跨类型转换退化为纯文本，避免产生非法节点树。
      if ($isListNode(block)) {
        if (actionId === "bullet" || actionId === "number" || actionId === "check") {
          block.setListType(
            actionId === "bullet" ? "bullet" : actionId === "number" ? "number" : "check",
          );
          block.selectEnd();
          applied = true;
          return;
        }
        const next = createTargetBlock(actionId);
        if (!next) return;
        const text = block
          .getChildren()
          .map((item) => item.getTextContent())
          .join("\n");
        next.append($createTextNode(text));
        block.replace(next);
        next.selectEnd();
        applied = true;
        return;
      }

      if (actionId === "bullet" || actionId === "number" || actionId === "check") {
        const list = $createListNode(
          actionId === "bullet" ? "bullet" : actionId === "number" ? "number" : "check",
        );
        const item = $createListItemNode(actionId === "check" ? false : undefined);
        item.append(...children);
        list.append(item);
        block.replace(list);
        item.selectStart();
        applied = true;
        return;
      }

      const next = createTargetBlock(actionId);
      if (!next) return;
      next.append(...children);
      block.replace(next);
      next.selectEnd();
      applied = true;
    },
    { discrete: true },
  );

  return applied ? "applied" : "missing";
}
