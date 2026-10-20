import { useContext, useEffect, useState, type ReactElement } from "react";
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
import type { ElementTransformer } from "@lexical/markdown";
import { MarkdownImageResolverContext } from "@/library/preview/viewers/MarkdownImageNode.js";

/** `assets/<name>` 之外的可直接加载媒体地址。 */
const PASSTHROUGH_VIDEO_SRC_PATTERN = /^(?:https?:|data:|blob:|quin-media:)/iu;

export type SerializedMarkdownVideoNode = Spread<
  {
    src: string;
  },
  SerializedLexicalNode
>;

/**
 * 编辑态视频块。
 *
 * Markdown 没有原生视频语法，这里用 HTML `<video src="..."></video>` 作为持久化形式，
 * 并通过专用 transformer 双向转换；资料库附件仍走 `assets/<name>` 相对路径。
 */
export class MarkdownVideoNode extends DecoratorNode<ReactElement> {
  __src: string;

  static getType(): string {
    return "markdown-video";
  }

  static clone(node: MarkdownVideoNode): MarkdownVideoNode {
    return new MarkdownVideoNode(node.__src, node.__key);
  }

  static importJSON(serialized: SerializedMarkdownVideoNode): MarkdownVideoNode {
    return $createMarkdownVideoNode(serialized.src);
  }

  constructor(src: string, key?: NodeKey) {
    super(key);
    this.__src = src;
  }

  exportJSON(): SerializedMarkdownVideoNode {
    return {
      type: this.getType(),
      version: 1,
      src: this.__src,
    };
  }

  createDOM(): HTMLElement {
    const div = document.createElement("div");
    div.className = "library-markdown-video-node";
    div.setAttribute("contenteditable", "false");
    return div;
  }

  updateDOM(): false {
    return false;
  }

  isInline(): boolean {
    return false;
  }

  isKeyboardSelectable(): boolean {
    return true;
  }

  getSrc(): string {
    return this.getLatest().__src;
  }

  setSrc(src: string): void {
    const writable = this.getWritable();
    writable.__src = src;
  }

  decorate(_editor: LexicalEditor, _config: EditorConfig): ReactElement {
    return <MarkdownVideoPreview src={this.__src} />;
  }
}

function MarkdownVideoPreview({ src }: { src: string }) {
  const resolveImageSrc = useContext(MarkdownImageResolverContext);
  const [resolvedSrc, setResolvedSrc] = useState<string | undefined>(() => {
    if (!resolveImageSrc || PASSTHROUGH_VIDEO_SRC_PATTERN.test(src)) return src;
    return undefined;
  });

  useEffect(() => {
    setResolvedSrc(src);
    if (!resolveImageSrc || PASSTHROUGH_VIDEO_SRC_PATTERN.test(src)) return;
    let cancelled = false;
    resolveImageSrc(src)
      .then((next) => {
        if (!cancelled) setResolvedSrc(next);
      })
      .catch(() => {
        // 解析失败保留相对路径，让浏览器给出可见的加载失败，而不是静默空白。
      });
    return () => {
      cancelled = true;
    };
  }, [resolveImageSrc, src]);

  return (
    <video
      src={resolvedSrc}
      controls
      playsInline
      className="my-2 max-h-[28rem] w-full rounded-md bg-black"
      data-lexical-video="true"
    />
  );
}

export function $createMarkdownVideoNode(src: string): MarkdownVideoNode {
  return $applyNodeReplacement(new MarkdownVideoNode(src));
}

export function $isMarkdownVideoNode(
  node: LexicalNode | null | undefined,
): node is MarkdownVideoNode {
  return node instanceof MarkdownVideoNode;
}

/** 视频地址只允许括号外字符，与图片同样的最小编码策略。 */
function encodeVideoSrc(src: string): string {
  return src.replaceAll(" ", "%20").replaceAll('"', "%22");
}

function decodeVideoSrc(src: string): string {
  return src.replaceAll("%20", " ").replaceAll("%22", '"');
}

/** `<video src="assets/x.mp4"></video>` ↔ MarkdownVideoNode。 */
export const MARKDOWN_VIDEO_TRANSFORMER: ElementTransformer = {
  dependencies: [MarkdownVideoNode],
  export: (node) => {
    if (!$isMarkdownVideoNode(node)) return null;
    return `<video src="${encodeVideoSrc(node.getSrc())}"></video>`;
  },
  regExp: /^<video\s+src="([^"]+)"\s*>(?:\s*<\/video>)?\s*$/iu,
  replace: (parentNode, _children, match) => {
    const src = match[1];
    if (!src) return;
    parentNode.replace($createMarkdownVideoNode(decodeVideoSrc(src)));
  },
  type: "element",
};
