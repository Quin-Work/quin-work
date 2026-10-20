import { createContext, useContext, useEffect, useState, type ReactElement } from "react";
import {
  $applyNodeReplacement,
  DecoratorNode,
  type EditorConfig,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
  type SerializedLexicalNode,
  type Spread,
} from "lexical";
import type { TextMatchTransformer } from "@lexical/markdown";
import { PASSTHROUGH_IMAGE_SRC_PATTERN } from "@/library/preview/viewers/MarkdownImage.js";

/** 资料库 Markdown 编辑态里解析 `assets/<name>` 的异步函数。 */
export type MarkdownImageResolver = (src: string) => Promise<string>;

/**
 * 图片解析器上下文。
 *
 * Lexical 的 `decorate()` 无法直接接收组件 props，因此用上下文把查看器注入的
 * `resolveImageSrc` 透传给装饰节点；未注入时图片保留原始相对路径。
 */
export const MarkdownImageResolverContext = createContext<MarkdownImageResolver | undefined>(
  undefined,
);

export type SerializedMarkdownImageNode = Spread<
  {
    src: string;
    alt: string;
  },
  SerializedLexicalNode
>;

/** Markdown alt 文本中的方括号与反斜杠需要转义，否则会破坏 `![alt](src)` 语法。 */
function escapeMarkdownAlt(alt: string): string {
  return alt.replace(/([\\[\]])/gu, "\\$1");
}

/** 导入时还原 alt 的转义，保证 Lexical → Markdown → Lexical 往返稳定。 */
function unescapeMarkdownAlt(alt: string): string {
  return alt.replace(/\\([\\[\]])/gu, "$1");
}

/**
 * 图片地址里的空格与括号会破坏 `![alt](src)` 语法（粘贴文件名常带空格），
 * 导出时做最小百分号编码；`resolveLibraryAssetName` 会再 decode 回真实附件名。
 */
function encodeMarkdownImageSrc(src: string): string {
  return src.replaceAll(" ", "%20").replaceAll("(", "%28").replaceAll(")", "%29");
}

/**
 * 编辑态图片：作为行内 DecoratorNode 存在，既能被 Lexical 光标选中，
 * 也能在 Markdown 导入/导出时还原为 `![alt](src)`。
 */
export class MarkdownImageNode extends DecoratorNode<ReactElement> {
  __src: string;
  __alt: string;

  static getType(): string {
    return "markdown-image";
  }

  static clone(node: MarkdownImageNode): MarkdownImageNode {
    return new MarkdownImageNode(node.__src, node.__alt, node.__key);
  }

  static importJSON(serialized: SerializedMarkdownImageNode): MarkdownImageNode {
    return $createMarkdownImageNode(serialized.src, serialized.alt);
  }

  constructor(src: string, alt: string, key?: NodeKey) {
    super(key);
    this.__src = src;
    this.__alt = alt;
  }

  exportJSON(): SerializedMarkdownImageNode {
    return {
      type: this.getType(),
      version: 1,
      src: this.__src,
      alt: this.__alt,
    };
  }

  createDOM(): HTMLElement {
    const span = document.createElement("span");
    span.className = "library-markdown-image-node";
    return span;
  }

  updateDOM(): false {
    return false;
  }

  isInline(): boolean {
    return true;
  }

  isKeyboardSelectable(): boolean {
    return true;
  }

  getSrc(): string {
    return this.getLatest().__src;
  }

  getAlt(): string {
    return this.getLatest().__alt;
  }

  setSrc(src: string): void {
    const writable = this.getWritable();
    writable.__src = src;
  }

  setAlt(alt: string): void {
    const writable = this.getWritable();
    writable.__alt = alt;
  }

  decorate(_editor: LexicalEditor, _config: EditorConfig): ReactElement {
    return <MarkdownImagePreview src={this.__src} alt={this.__alt} />;
  }
}

/** 装饰节点内部图片：相对附件路径交给查看器解析，其余地址直接使用。 */
function MarkdownImagePreview({ src, alt }: { src: string; alt: string }) {
  const resolveImageSrc = useContext(MarkdownImageResolverContext);
  const [resolvedSrc, setResolvedSrc] = useState<string | undefined>(() => {
    if (!resolveImageSrc || PASSTHROUGH_IMAGE_SRC_PATTERN.test(src)) return src;
    return undefined;
  });

  useEffect(() => {
    // src 变化时立即清掉上一张图，避免异步结果晚到时残留旧图。
    setResolvedSrc(src);
    if (!resolveImageSrc || PASSTHROUGH_IMAGE_SRC_PATTERN.test(src)) return;
    let cancelled = false;
    resolveImageSrc(src)
      .then((next) => {
        if (!cancelled) setResolvedSrc(next);
      })
      .catch(() => {
        // 解析失败时保留相对路径，交由浏览器兜底，不吞掉整张图片。
      });
    return () => {
      cancelled = true;
    };
  }, [resolveImageSrc, src]);

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      className="max-h-80 max-w-full rounded-md"
      data-lexical-image="true"
      draggable={false}
    />
  );
}

export function $createMarkdownImageNode(src: string, alt: string): MarkdownImageNode {
  return $applyNodeReplacement(new MarkdownImageNode(src, alt));
}

export function $isMarkdownImageNode(
  node: LexicalNode | null | undefined,
): node is MarkdownImageNode {
  return node instanceof MarkdownImageNode;
}

/**
 * alt 部分允许转义字符：`\]` 必须被当作 alt 内容，而不是图片语法的结束符。
 * 对应的导出逻辑会转义 `\ [ ]`，两端配对后即可稳定往返。
 */
const IMAGE_ALT_PATTERN = String.raw`((?:\\.|[^\\\]])*)`;
/** 图片地址不允许空白与括号；空格由导出的百分号编码负责还原。 */
const IMAGE_SRC_PATTERN = String.raw`([^()\s]+)`;

/**
 * 图片文本匹配转换器。
 *
 * 必须放在 LINK 转换器之前：`![alt](src)` 中从 `[` 开始的部分也满足链接语法，
 * 先让图片规则消费整段文本，才能避免图片被降级成链接。
 */
export const MARKDOWN_IMAGE_TRANSFORMER: TextMatchTransformer = {
  dependencies: [MarkdownImageNode],
  export: (node) => {
    if (!$isMarkdownImageNode(node)) return null;
    return `![${escapeMarkdownAlt(node.getAlt())}](${encodeMarkdownImageSrc(node.getSrc())})`;
  },
  importRegExp: new RegExp(
    String.raw`!\[${IMAGE_ALT_PATTERN}\]\(${IMAGE_SRC_PATTERN}\)`,
    "u",
  ),
  regExp: new RegExp(
    String.raw`!\[${IMAGE_ALT_PATTERN}\]\(${IMAGE_SRC_PATTERN}\)$`,
    "u",
  ),
  replace: (textNode, match) => {
    const src = match[2];
    if (!src) return;
    textNode.replace($createMarkdownImageNode(src, unescapeMarkdownAlt(match[1] ?? "")));
  },
  trigger: ")",
  type: "text-match",
};
