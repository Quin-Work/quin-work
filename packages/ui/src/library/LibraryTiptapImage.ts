import { Extension } from "@tiptap/core";
import type { Editor } from "@tiptap/react";
import { Image } from "@tiptap/extension-image";
import { Plugin } from "@tiptap/pm/state";
import { useEffect } from "react";

/**
 * 资料库 Tiptap 编辑器：图片节点 + 剪贴板粘贴 + 相对路径解析。
 *
 * 存储约定（与 Lexical 版一致）：粘贴的图片经服务写入条目 `assets/<name>`，
 * Markdown 里保存 `assets/<name>` 相对路径（不把 base64 塞进正文）；
 * 编辑器内用 dataURL 显示，重新打开时按相对路径读回。
 *
 * 因此图片节点有两个地址来源：
 * - `src`：用于渲染（粘贴后是 dataURL，打开文档后由解析插件从相对路径补全）；
 * - `relativePath`：Markdown 序列化唯一取用的地址。
 * 序列化只看 relativePath，解析图片地址不会污染正文。
 */

export interface LibraryAssetBridge {
  /** 写附件：base64 + 文件名 → 相对路径（assets/x.png）。 */
  writeAsset: (base64: string, name: string) => Promise<string>;
  /** 读附件：相对路径 → dataURL（供 <img> 显示）。 */
  readAsset: (name: string) => Promise<string>;
}

const IMAGE_MIME_EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/gif": "gif",
  "image/webp": "webp",
};

/** 相对路径资产（`assets/x.png`）在条目里的 Markdown 表达；dataURL/网络图按原样保留。 */
export function isLibraryAssetPath(value: string): boolean {
  return value !== "" && !value.startsWith("data:") && !value.startsWith("http");
}

function assetNameFromPath(relativePath: string): string {
  return relativePath.replace(/^assets\//u, "");
}

/** 图片节点：在官方 Image 之上增加 relativePath，并接管 Markdown 往返。 */
export const LibraryImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      relativePath: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-relative-path"),
        renderHTML: (attributes) =>
          attributes.relativePath ? { "data-relative-path": attributes.relativePath } : {},
      },
    };
  },

  // 导入：`![alt](assets/x.png)` → relativePath 存原地址，src 先占位等待解析插件补 dataURL。
  parseMarkdown: (token, helpers) =>
    helpers.createNode("image", {
      src: token.href,
      relativePath: token.href,
      title: token.title,
      alt: token.text,
    }),

  // 导出：只用 relativePath；没有（手动插入的外链图）时回退 src。
  renderMarkdown: (node) => {
    const src = node.attrs?.relativePath || node.attrs?.src || "";
    const alt = node.attrs?.alt ?? "";
    const title = node.attrs?.title ?? "";

    return title ? `![${alt}](${src} "${title}")` : `![${alt}](${src})`;
  },
});

/**
 * 粘贴图片：写盘 + 插入图片节点（dataURL 显示，相对路径入 Markdown）。
 * 写盘是异步的，插入统一追加到文档末尾，避免 mid-flight selection 失效。
 */
export const LibraryImagePaste = Extension.create<{ bridge: LibraryAssetBridge }>({
  name: "libraryImagePaste",

  addOptions() {
    return { bridge: { writeAsset: async () => "", readAsset: async () => "" } };
  },

  addProseMirrorPlugins() {
    const { bridge } = this.options;
    const editor = this.editor;

    return [
      new Plugin({
        props: {
          handlePaste: (_view, event) => {
            const clipboard = event.clipboardData;
            if (!clipboard) return false;
            const files = Array.from(clipboard.files).filter((file) =>
              file.type.startsWith("image/"),
            );
            if (files.length === 0) return false;
            event.preventDefault();
            void (async () => {
              for (const file of files) {
                const base64 = await readFileAsBase64(file);
                const ext = IMAGE_MIME_EXT[file.type] ?? "png";
                const name = `pasted-${Date.now()}.${ext}`;
                try {
                  const relativePath = await bridge.writeAsset(base64, name);
                  const dataUrl = `data:${file.type};base64,${base64}`;
                  insertImageAtEnd(editor, { src: dataUrl, relativePath, alt: name });
                } catch {
                  // 写盘失败不插入半成品节点（避免正文出现读不到的引用）。
                }
              }
            })();
            return true;
          },
        },
      }),
    ];
  },
});

function insertImageAtEnd(
  editor: Editor,
  attrs: { src: string; relativePath: string; alt: string },
): void {
  const end = editor.state.doc.content.size;
  editor
    .chain()
    .focus()
    .insertContentAt(end, [{ type: "image", attrs }, { type: "paragraph" }])
    .run();
}

/**
 * 打开文档后：把相对路径引用解析成 dataURL 显示（网络图/已解析的跳过）。
 * 组件挂在编辑器树内，文档切换由编辑器重挂载保证，只需在挂载后跑一次。
 */
export function LibraryTiptapImageResolver({
  editor,
  bridge,
}: {
  editor: Editor;
  bridge: LibraryAssetBridge;
}) {
  useEffect(() => {
    let cancelled = false;

    const resolveAll = async (): Promise<void> => {
      const pending: Array<{ pos: number; relativePath: string }> = [];
      editor.state.doc.descendants((node, pos) => {
        if (node.type.name !== "image") return;
        const relativePath: unknown = node.attrs.relativePath;
        if (typeof relativePath !== "string" || !isLibraryAssetPath(relativePath)) return;
        const src: unknown = node.attrs.src;
        if (typeof src === "string" && src.startsWith("data:")) return;
        pending.push({ pos, relativePath });
      });

      for (const entry of pending) {
        try {
          const dataUrl = await bridge.readAsset(assetNameFromPath(entry.relativePath));
          if (cancelled) return;
          const node = editor.state.doc.nodeAt(entry.pos);
          if (!node || node.type.name !== "image") continue;
          editor
            .chain()
            .command(({ tr }) => {
              tr.setNodeMarkup(entry.pos, undefined, { ...node.attrs, src: dataUrl });
              return true;
            })
            .run();
        } catch {
          // 读不到就保持原样（不会再重复解析，避免死循环）。
        }
      }
    };

    void resolveAll();
    return () => {
      cancelled = true;
    };
  }, [bridge, editor]);

  return null;
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const comma = result.indexOf(",");
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(reader.error ?? new Error("read failed"));
    reader.readAsDataURL(file);
  });
}
