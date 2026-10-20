import type {
  LibraryPreviewContentType,
  SniffedContentType,
} from "./types.js";

/**
 * 根据文件头魔数推断实际类型、MIME 与扩展名。
 * 注意：JPEG 只需 3 字节签名，因此先于「至少 4 字节」守卫判断。
 */
export function detectMagicSignature(bytes: Uint8Array): SniffedContentType | undefined {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { actualType: "snapshot", actualMime: "image/jpeg", actualExtension: "jpg" };
  }
  if (bytes.length < 4) return undefined;
  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
    return { actualType: "document", actualMime: "application/pdf", actualExtension: "pdf" };
  }
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return { actualType: "snapshot", actualMime: "image/png", actualExtension: "png" };
  }
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) {
    return { actualType: "snapshot", actualMime: "image/gif", actualExtension: "gif" };
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return { actualType: "snapshot", actualMime: "image/webp", actualExtension: "webp" };
  }
  return undefined;
}

/**
 * 根据文件头魔数推断内容类型（只保留类型信息）。
 */
export function detectContentTypeFromMagicBytes(
  bytes: Uint8Array,
): LibraryPreviewContentType | undefined {
  return detectMagicSignature(bytes)?.actualType;
}

/**
 * 粗略判断一段字节是否像文本：包含 NUL 直接判否，控制字符占比超过 30% 判否。
 */
export function isProbablyTextBytes(bytes: Uint8Array): boolean {
  if (bytes.length === 0) return false;
  let controlCount = 0;
  for (const byte of bytes) {
    if (byte === 0) return false;
    if (byte < 32 && byte !== 9 && byte !== 10 && byte !== 13) controlCount += 1;
  }
  return controlCount / bytes.length <= 0.3;
}

/**
 * 根据文本头部特征纠正被错误声明的类型（如 HTML 冒充 CSV）。
 */
export function detectActualContentType(
  text: string,
  declaredType: LibraryPreviewContentType,
): SniffedContentType | undefined {
  if (!text) return undefined;
  const trimmed = text.trimStart();
  const head512 = trimmed.slice(0, 512).toLowerCase();
  if (declaredType === "code") return undefined;
  if (
    head512.includes("<?mso-application") ||
    head512.includes("schemas.microsoft.com/office") ||
    head512.includes("urn:schemas-microsoft-com:office")
  ) {
    return undefined;
  }
  if (["<!doctype html", "<html", "<head", "<body", "<table"].some((head) => head512.includes(head))) {
    return { actualType: "code", actualMime: "text/html", actualExtension: "html" };
  }
  if (head512.startsWith("<svg") || head512.includes("<svg")) {
    // 快照通道同样需要能发现「SVG 伪装成 png/jpg」；
    // 声明本来就是 svg 的情况由调用方按扩展名比较后忽略。
    return { actualType: "snapshot", actualMime: "image/svg+xml", actualExtension: "svg" };
  }
  if (head512.startsWith("<?xml ")) {
    return { actualType: "code", actualMime: "application/xml", actualExtension: "xml" };
  }
  // 只有真正能解析成功的 JSON 才算命中；
  // 仅凭 `[`/`{` 开头会把 Markdown 链接（如 `[链接](...)`）误判成 JSON。
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      JSON.parse(trimmed);
      return { actualType: "code", actualMime: "application/json", actualExtension: "json" };
    } catch {
      // 解析失败按普通文本处理，继续交给后续判定。
    }
  }
  return undefined;
}

/**
 * 读取 Blob 头部做一次轻量嗅探：先看魔数与 OLE2/ZIP 容器，再按文本特征判断。
 */
export async function sniffBlobForTextContent(
  blob: Blob,
  declaredType: LibraryPreviewContentType,
): Promise<SniffedContentType | undefined> {
  if (!["snapshot", "video", "audio", "spreadsheet", "presentation", "document"].includes(declaredType)) {
    return undefined;
  }
  try {
    const head32 = new Uint8Array(await blob.slice(0, 32).arrayBuffer());
    const magic = detectMagicSignature(head32);
    if (magic !== undefined) {
      return magic.actualType === declaredType ? undefined : magic;
    }
    const isOle2 = head32[0] === 0xd0 && head32[1] === 0xcf && head32[2] === 0x11 && head32[3] === 0xe0;
    const isZip = head32[0] === 0x50 && head32[1] === 0x4b && head32[2] === 0x03 && head32[3] === 0x04;
    if (isOle2 || isZip) return undefined;
    const head2k = new Uint8Array(await blob.slice(0, 2048).arrayBuffer());
    if (!isProbablyTextBytes(head2k)) return undefined;
    return detectActualContentType(new TextDecoder("utf-8", { fatal: false }).decode(head2k), declaredType);
  } catch {
    return undefined;
  }
}
