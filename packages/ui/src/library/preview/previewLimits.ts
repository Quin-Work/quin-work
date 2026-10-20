import type { LibraryPreviewContentType } from "./types.js";

export const MB = 1024 * 1024;
export const PREVIEW_HARD_CAP = 1024 * MB;

export type PreviewLimitCategory =
  | "doc"
  | "sheet"
  | "slide"
  | "pdf"
  | "md"
  | "html"
  | "txt"
  | "image"
  | "audio"
  | "video";

/** 各预览分类的体积上限（沿用 WorkBuddy 阈值）。 */
export const PREVIEW_SIZE_LIMITS: Record<PreviewLimitCategory, number> = {
  doc: 100 * MB,
  sheet: 100 * MB,
  slide: 500 * MB,
  pdf: 500 * MB,
  md: 30 * MB,
  html: 50 * MB,
  txt: 50 * MB,
  image: 50 * MB,
  audio: 200 * MB,
  video: 1024 * MB,
};

const CATEGORY_BY_EXTENSION: Record<string, PreviewLimitCategory> = {
  doc: "doc", dot: "doc", wps: "doc", wpt: "doc", docx: "doc", dotx: "doc", docm: "doc", dotm: "doc",
  rtf: "doc", odt: "doc", pages: "doc",
  xls: "sheet", xlt: "sheet", xlsx: "sheet", xltx: "sheet", xlsm: "sheet", xltm: "sheet", xlsb: "sheet",
  et: "sheet", ett: "sheet", ets: "sheet", ods: "sheet", numbers: "sheet", csv: "sheet", tsv: "sheet",
  ppt: "slide", pptx: "slide", pptm: "slide", potx: "slide", potm: "slide", pot: "slide", dpt: "slide", dps: "slide", pps: "slide", ppsx: "slide", ppsm: "slide",
  key: "slide", keynote: "slide", odp: "slide",
  pdf: "pdf",
  md: "md", markdown: "md", mdx: "md",
  html: "html", htm: "html", xhtml: "html",
  txt: "txt", log: "txt",
  jpg: "image", jpeg: "image", png: "image", webp: "image", gif: "image", svg: "image", bmp: "image", ico: "image", avif: "image",
  tiff: "image", tif: "image", heic: "image", heif: "image", psd: "image", raw: "image",
  wav: "audio", aac: "audio", mp3: "audio", m4a: "audio", flac: "audio", ogg: "audio", opus: "audio", wma: "audio",
  aiff: "audio", ape: "audio", mid: "audio", midi: "audio",
  mp4: "video", webm: "video", mov: "video", ogv: "video", mkv: "video",
};

const CONTENT_TYPE_FALLBACK: Partial<Record<LibraryPreviewContentType, PreviewLimitCategory>> = {
  snapshot: "image",
  audio: "audio",
  video: "video",
};

/**
 * 只有这些内容类型参与体积超限判断；miora 等未列出的类型不参与。
 * 未知扩展名会被归为 document，因此仍在范围内，但会落到 1 GiB 兜底上限。
 * 图表（diagram）按 WorkBuddy 规格同样参与超限判断（参考规格 §3.4）。
 */
const OVERSIZE_SCOPED = new Set<LibraryPreviewContentType>([
  "document",
  "spreadsheet",
  "presentation",
  "code",
  "diagram",
  "snapshot",
  "audio",
  "video",
]);

function resolveCategory(
  extension: string,
  contentType: LibraryPreviewContentType,
): PreviewLimitCategory | undefined {
  return CATEGORY_BY_EXTENSION[extension.toLowerCase()] ?? CONTENT_TYPE_FALLBACK[contentType];
}

/**
 * 解析预览体积上限：显式 limit 优先，其次按扩展名/MIME 分类，最后落到硬上限。
 */
export function resolvePreviewSizeLimit(input: {
  extension: string;
  contentType: LibraryPreviewContentType;
  limit?: number;
}): number {
  if (input.limit !== undefined) return input.limit;
  const category = resolveCategory(input.extension, input.contentType);
  return category ? PREVIEW_SIZE_LIMITS[category] : PREVIEW_HARD_CAP;
}

/**
 * 判断文件是否超出预览体积上限（等于上限即视为超限）。
 */
export function resolveOversized(input: {
  extension: string;
  contentType: LibraryPreviewContentType;
  size: number;
  limit?: number;
}): { isOversized: boolean; limit: number } {
  const limit = resolvePreviewSizeLimit(input);
  if (!OVERSIZE_SCOPED.has(input.contentType)) {
    return { isOversized: false, limit };
  }
  return { isOversized: input.size >= limit, limit };
}
