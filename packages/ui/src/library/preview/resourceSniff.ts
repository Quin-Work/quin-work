import {
  detectActualContentType,
  sniffBlobForTextContent,
} from "@/library/preview/magicBytes.js";
import type { DetectedFileType } from "@/library/preview/types.js";

/**
 * 资源嗅探后的完整 patch。
 * 与 useLibraryResource 的局部状态合并，避免两边各自维护一套字段。
 */
export interface PreviewResourcePatch {
  readonly status: "ready";
  readonly detected: DetectedFileType;
  readonly text: string | null;
  readonly bytes: ArrayBuffer | null;
  readonly url: string | null;
  readonly mediaType: string | null;
}

/** 快照嗅探只读文件头，避免为一张普通图片整档读入。 */
export const SNIFF_HEAD_BYTES = 2048;

/**
 * 文本通道允许做内容嗅探的扩展名。
 *
 * 只有这些格式才存在「文本内容伪装成二进制/表格」的已知场景（例如 CSV 里其实是 HTML）。
 * Markdown、纯文本、JSON、HTML/XML、代码等扩展名本身就以文本/Markdown/源码展示，
 * 再做嗅探只会把正常内容误判成其他类型，因此一律跳过。
 */
const SNIFFABLE_TEXT_EXTENSIONS: ReadonlySet<string> = new Set([
  "csv",
  "tsv",
  "xls",
  "xlsx",
  "doc",
  "docx",
  "ppt",
  "pptx",
]);
/** Range 读取失败时的整档回退上限；超过则放弃嗅探，保持原有图片地址。 */
const SNIFF_FULL_READ_LIMIT_BYTES = 50 * 1024 * 1024;

export function applySniffedType(
  declared: DetectedFileType,
  sniffed: NonNullable<Awaited<ReturnType<typeof sniffBlobForTextContent>>>,
): DetectedFileType {
  return {
    ...declared,
    contentType: sniffed.actualType,
    extension: sniffed.actualExtension,
    mimeContentType: sniffed.actualMime,
  };
}

/**
 * 文本通道嗅探：文本已经完整读入内存，可直接按内容纠正误扩展名。
 * - HTML/XML/JSON 等文本内容按 code 处理；
 * - SVG 文本转成 `data:image/svg+xml;charset=utf-8,...` 交给图片查看器；
 * - 其余情况仅更新 detected，仍按文本展示。
 */
export function sniffTextPatch(
  text: string,
  declared: DetectedFileType,
): PreviewResourcePatch | null {
  // 文本/Markdown/代码扩展名不参与嗅探，避免把正常内容改写成 HTML/JSON。
  if (!SNIFFABLE_TEXT_EXTENSIONS.has(declared.extension.toLowerCase())) return null;
  const sniffed = detectActualContentType(text, declared.contentType);
  if (!sniffed) return null;
  const detected = applySniffedType(declared, sniffed);
  if (sniffed.actualType === "snapshot" && sniffed.actualExtension === "svg") {
    return {
      status: "ready",
      detected,
      text: null,
      bytes: null,
      url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`,
      mediaType: "image/svg+xml",
    };
  }
  return { status: "ready", detected, text, bytes: null, url: null, mediaType: null };
}

/** HTTP 响应是否已经包含完整文件（用于判断头部是否足够生成 SVG data URL）。 */
function isCompleteHeadResponse(response: Response, receivedLength: number): boolean {
  // 服务端忽略 Range、直接返回 200 时，响应体就是完整内容。
  if (response.status !== 206) return true;
  const contentRange = response.headers.get("content-range");
  const total = contentRange ? Number(contentRange.split("/").pop()) : Number.NaN;
  if (Number.isFinite(total)) return total <= SNIFF_HEAD_BYTES;
  return receivedLength < SNIFF_HEAD_BYTES;
}

export interface SniffHead {
  readonly bytes: Uint8Array<ArrayBuffer>;
  readonly complete: boolean;
}

/**
 * 读取快照文件头部：优先 Range: bytes=0-2047；Range 不可用时整档读取并截取头部，
 * 整档回退受 50MiB 上限保护。任何读取失败都返回 null，由调用方保持原 URL。
 */
export async function readSnapshotHead(
  url: string,
  size: number,
  signal: AbortSignal,
): Promise<SniffHead | null> {
  try {
    const response = await fetch(url, {
      signal,
      headers: { Range: `bytes=0-${SNIFF_HEAD_BYTES - 1}` },
    });
    if (!response.ok) throw new Error(`读取文件失败：HTTP ${response.status}`);
    const raw = new Uint8Array(await response.arrayBuffer());
    return {
      bytes: raw.slice(0, SNIFF_HEAD_BYTES),
      complete: isCompleteHeadResponse(response, raw.byteLength),
    };
  } catch {
    if (signal.aborted) return null;
  }

  if (size > SNIFF_FULL_READ_LIMIT_BYTES) return null;
  try {
    const response = await fetch(url, { signal });
    if (!response.ok) return null;
    const raw = new Uint8Array(await response.arrayBuffer());
    if (raw.byteLength > SNIFF_FULL_READ_LIMIT_BYTES) return null;
    return {
      bytes: raw.slice(0, SNIFF_HEAD_BYTES),
      complete: raw.byteLength <= SNIFF_HEAD_BYTES,
    };
  } catch {
    return null;
  }
}

/** 快照嗅探命中文本类型后，按上限读取完整内容用于展示。 */
export async function readFullPreviewText(
  url: string,
  size: number,
  signal: AbortSignal,
): Promise<string | null> {
  if (size > SNIFF_FULL_READ_LIMIT_BYTES) return null;
  try {
    const response = await fetch(url, { signal });
    if (!response.ok) return null;
    const raw = new Uint8Array(await response.arrayBuffer());
    if (raw.byteLength > SNIFF_FULL_READ_LIMIT_BYTES) return null;
    return new TextDecoder().decode(raw);
  } catch {
    return null;
  }
}

/**
 * 快照通道嗅探：普通图片保持原 URL；伪装成图片的 SVG/HTML/XML/JSON 则纠正类型。
 * 需要文本时由 `readText` 提供完整内容（Range 只读头部时会再发一次整档读取）。
 */
export async function sniffSnapshotPatch(input: {
  headBytes: Uint8Array<ArrayBuffer>;
  declared: DetectedFileType;
  readText: () => Promise<string | null>;
  originalUrl: string;
  originalMediaType: string | null;
}): Promise<PreviewResourcePatch | null> {
  const sniffed = await sniffBlobForTextContent(new Blob([input.headBytes]), "snapshot");
  if (!sniffed) return null;
  // 声明与实际一致（例如 .svg 里确实是 SVG）时无需纠正。
  if (
    sniffed.actualType === input.declared.contentType &&
    sniffed.actualExtension === input.declared.extension
  ) {
    return null;
  }
  const detected = applySniffedType(input.declared, sniffed);
  const fallback: PreviewResourcePatch = {
    status: "ready",
    detected,
    text: null,
    bytes: null,
    url: input.originalUrl,
    mediaType: input.originalMediaType,
  };
  if (sniffed.actualType === "snapshot" && sniffed.actualExtension === "svg") {
    const text = await input.readText();
    if (text === null) return fallback;
    return {
      status: "ready",
      detected,
      text: null,
      bytes: null,
      url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`,
      mediaType: "image/svg+xml",
    };
  }
  if (sniffed.actualType === "code") {
    const text = await input.readText();
    if (text === null) return fallback;
    return { status: "ready", detected, text, bytes: null, url: null, mediaType: null };
  }
  return fallback;
}
