/**
 * Markdown 图片粘贴的纯函数工具集。
 *
 * 单独成文件是为了让「文件 → base64」「文件名归一」「图片语法生成」可以在
 * 不依赖具体编辑器实现的情况下被单元测试直接覆盖。
 */

/** 剪贴板图片常见的 MIME → 扩展名映射。 */
const IMAGE_EXTENSION_BY_MIME: Readonly<Record<string, string>> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/gif": "gif",
  "image/webp": "webp",
  "image/svg+xml": "svg",
  "image/bmp": "bmp",
  "image/avif": "avif",
};

/**
 * 把剪贴板 File 转成不含 data URL 前缀的 base64。
 * 用分块拼接避免大图触发 `String.fromCharCode.apply` 的参数上限。
 */
export async function imageFileBase64(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = "";
  const CHUNK_SIZE = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += CHUNK_SIZE) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + CHUNK_SIZE));
  }
  return btoa(binary);
}

/**
 * 生成落盘用的图片文件名：
 * - 优先保留剪贴板给出的文件名；
 * - 没有文件名时按 MIME 生成 `pasted-image.<ext>`；
 * - 文件名缺少扩展名时按 MIME 补全。
 */
export function resolvePastedImageName(file: File): string {
  const extension = IMAGE_EXTENSION_BY_MIME[file.type.toLowerCase()] ?? "png";
  const rawName = file.name.trim();
  if (!rawName) return `pasted-image.${extension}`;
  return /\.[A-Za-z0-9]+$/u.test(rawName) ? rawName : `${rawName}.${extension}`;
}

/**
 * 生成 Markdown 图片语法：`![name](assets/name)`。
 * alt 文本中的方括号与反斜杠会破坏语法，做最小转义。
 *
 * @deprecated 历史纯文本粘贴链路的工具函数；Lexical 编辑态请使用
 * `MarkdownImageNode` 的转换器，生产代码不再调用本函数（仅测试保留）。
 */
export function buildMarkdownImageSnippet(name: string, relativePath: string): string {
  const alt = name.replace(/([\\[\]])/gu, "\\$1");
  return `![${alt}](${relativePath})`;
}

/**
 * 历史纯文本粘贴链路依赖的最小编辑器视图结构。
 * Lexical 编辑态的图片粘贴直接插入 ImageNode；该接口仅保留给纯逻辑工具与兼容测试。
 *
 * @deprecated Legacy：仅用于测试历史纯文本插入逻辑，生产路径不消费该接口。
 */
export interface MarkdownImageInsertView {
  readonly state: {
    readonly selection: { readonly main: { readonly from: number; readonly to: number } };
  };
  dispatch(spec: {
    changes: { from: number; to: number; insert: string };
    selection: { anchor: number };
  }): void;
  focus(): void;
}

/**
 * 完整的「剪贴板图片 → 落盘 → 插入 Markdown」链路。
 *
 * 任何一步失败都返回 false 且不调用 dispatch，保证编辑器里不会留下半成品语法。
 * `writeAsset` 负责把 base64 写进条目附件并返回 `assets/<name>` 相对路径。
 *
 * @deprecated Legacy：Lexical 编辑态已在 `ImagePastePlugin` 中直接插入
 * `MarkdownImageNode`；本函数仅保留给既有测试，不应在新代码中调用。
 */
export async function insertMarkdownImageFromFile(input: {
  file: File;
  view: MarkdownImageInsertView;
  writeAsset: (base64: string, name: string) => Promise<string | null>;
}): Promise<boolean> {
  try {
    const name = resolvePastedImageName(input.file);
    const base64 = await imageFileBase64(input.file);
    const relativePath = await input.writeAsset(base64, name);
    if (!relativePath) return false;
    const snippet = buildMarkdownImageSnippet(name, relativePath);
    const range = input.view.state.selection.main;
    input.view.dispatch({
      changes: { from: range.from, to: range.to, insert: snippet },
      selection: { anchor: range.from + snippet.length },
    });
    input.view.focus();
    return true;
  } catch {
    return false;
  }
}
