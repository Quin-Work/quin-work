/**
 * 资料库 UI 分类：仅用于筛选与「类型」列展示。
 * 与 `preview/fileTypeDetector.ts` 的预览分发类型相互独立，禁止互相复用判定逻辑。
 */
export type LibraryFileCategory =
  | "document"
  | "spreadsheet"
  | "presentation"
  | "pdf"
  | "image"
  | "video"
  | "audio"
  | "website"
  | "markdown"
  | "code"
  | "archive"
  | "other";

export type LibraryFileTypeFilter = "all" | LibraryFileCategory;

/**
 * 筛选下拉固定 12 项（按 WorkBuddy 规格）。
 * `archive` 只出现在「类型」列，不单独作为筛选项，压缩包在筛选时归入 `other`。
 */
export const LIBRARY_FILE_TYPE_FILTERS: ReadonlyArray<{
  value: LibraryFileTypeFilter;
  labelId: string;
}> = [
  { value: "all", labelId: "library.filter.allTypes" },
  { value: "document", labelId: "library.fileType.document" },
  { value: "spreadsheet", labelId: "library.fileType.spreadsheet" },
  { value: "presentation", labelId: "library.fileType.presentation" },
  { value: "pdf", labelId: "library.fileType.pdf" },
  { value: "image", labelId: "library.fileType.image" },
  { value: "video", labelId: "library.fileType.video" },
  { value: "audio", labelId: "library.fileType.audio" },
  { value: "website", labelId: "library.fileType.website" },
  { value: "markdown", labelId: "library.fileType.markdown" },
  { value: "code", labelId: "library.fileType.code" },
  { value: "other", labelId: "library.fileType.other" },
];

/** 按扩展名推导 UI 分类（大小写不敏感，允许带前导点）。 */
export function inferLibraryFileCategory(extension: string): LibraryFileCategory {
  const ext = extension.replace(/^\./u, "").toLowerCase();
  if (!ext) return "other";
  if (["doc", "docx", "dot", "dotx", "docm", "dotm", "wps", "wpt", "txt", "rtf", "odt"].includes(ext)) return "document";
  if (["ppt", "pptx", "pot", "potx", "pps", "ppsx", "pptm", "potm", "ppsm", "dps", "dpt", "key", "odp"].includes(ext)) return "presentation";
  if (ext === "pdf") return "pdf";
  if (["xls", "xlsx", "xlt", "xltx", "xlsm", "xltm", "xlsb", "csv", "ods", "et", "ett", "ets"].includes(ext)) return "spreadsheet";
  if (["md", "markdown"].includes(ext)) return "markdown";
  if (["html", "htm"].includes(ext)) return "website";
  if (["png", "jpg", "jpeg", "gif", "webp", "svg", "bmp", "ico", "tiff", "tif", "heic", "avif"].includes(ext)) return "image";
  if (["mp4", "mov", "avi", "mkv", "webm", "wmv", "flv", "m4v", "3gp"].includes(ext)) return "video";
  if (["mp3", "wav", "flac", "aac", "ogg", "wma", "m4a", "opus"].includes(ext)) return "audio";
  if (["zip", "rar", "7z", "tar", "gz", "bz2", "xz", "tgz", "dmg", "iso", "pkg", "deb", "rpm"].includes(ext)) return "archive";
  if (
    "ts tsx js jsx mjs cjs py go java c cpp h hpp cs rs rb swift kt kts scala php vue svelte css scss less sass json yaml yml toml ini xml sh bash zsh bat cmd ps1 sql r lua pl asm asp bas prg makefile dockerfile cmake log conf cfg env".split(" ").includes(ext)
  ) {
    return "code";
  }
  return "other";
}
