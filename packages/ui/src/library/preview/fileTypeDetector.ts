import type {
  DetectedFileType,
  LibraryPreviewContentType,
  LibraryReadFormat,
} from "./types.js";

/** WorkBuddy 文件类型表：扩展名按预览内容类型分组（共 166 项）。 */
const EXTENSIONS_BY_CONTENT_TYPE: Record<LibraryPreviewContentType, readonly string[]> = {
  snapshot:
    "png jpg jpeg gif svg webp bmp ico avif tiff tif heic heif psd raw".split(" "),
  video:
    "mp4 webm mov ogv mkv avi wmv 3gp 3g2 flv f4v mts m2ts mxf prores nev mpg mpeg m4v vob asf rm rmvb".split(
      " ",
    ),
  audio: "mp3 wav aac ogg flac m4a wma opus aiff ape mid midi".split(" "),
  document:
    "pdf docx doc dot dotx docm dotm wps wpt md markdown mdx rtf odt pages txt".split(" "),
  presentation:
    "pptx ppt pptm ppsx ppsm pps potx potm pot dpt dps key keynote odp".split(" "),
  spreadsheet:
    "xlsx xls xlt xltx xlsm xltm xlsb et ett ets ods numbers csv tsv".split(" "),
  diagram: "drawio dio excalidraw xmind".split(" "),
  miora: ["miora"],
  code:
    "js mjs cjs ts jsx tsx vue svelte astro css scss less styl html htm xhtml mhtml py java go php rb rs cs kt c cpp h hpp m swift dart lua r json jsonl yaml yml xml graphql gql proto toml ini env sh bash zsh fish bat cmd ps1 dockerfile sql log wasm wxml wxss scala ex exs erl pas vb asm diff patch".split(
      " ",
    ),
};

export const EXTENSION_TO_CONTENT_TYPE: Record<string, LibraryPreviewContentType> =
  Object.fromEntries(
    (
      Object.entries(EXTENSIONS_BY_CONTENT_TYPE) as Array<
        [LibraryPreviewContentType, readonly string[]]
      >
    ).flatMap(([contentType, extensions]) =>
      extensions.map((extension) => [extension, contentType] as const),
    ),
  );

/**
 * 扩展名 → MIME。已知扩展名必须给出合理 MIME，未知扩展名才回落 text/plain。
 */
const MIME_BY_EXTENSION: Record<string, string> = {
  // 文本与标记语言
  txt: "text/plain",
  log: "text/plain",
  md: "text/markdown",
  markdown: "text/markdown",
  mdx: "text/markdown",
  html: "text/html",
  htm: "text/html",
  xhtml: "application/xhtml+xml",
  mhtml: "multipart/related",
  css: "text/css",
  scss: "text/x-scss",
  less: "text/x-less",
  styl: "text/stylus",
  csv: "text/csv",
  tsv: "text/tab-separated-values",
  json: "application/json",
  jsonl: "application/jsonl",
  yaml: "application/yaml",
  yml: "application/yaml",
  xml: "application/xml",
  graphql: "application/graphql",
  gql: "application/graphql",
  proto: "text/x-protobuf",
  wxml: "text/wxml",
  wxss: "text/wxss",
  toml: "application/toml",
  ini: "text/plain",
  env: "text/plain",
  // 脚本与源码
  js: "text/javascript",
  mjs: "text/javascript",
  cjs: "text/javascript",
  jsx: "text/jsx",
  ts: "text/typescript",
  tsx: "text/tsx",
  vue: "text/x-vue",
  svelte: "text/svelte",
  astro: "text/astro",
  py: "text/x-python",
  java: "text/x-java",
  go: "text/x-go",
  php: "text/x-php",
  rb: "text/x-ruby",
  rs: "text/x-rust",
  cs: "text/x-csharp",
  kt: "text/x-kotlin",
  c: "text/x-c",
  h: "text/x-c",
  cpp: "text/x-c++",
  hpp: "text/x-c++",
  m: "text/x-objective-c",
  swift: "text/x-swift",
  dart: "application/dart",
  lua: "text/x-lua",
  r: "text/x-r",
  sh: "application/x-sh",
  bash: "application/x-sh",
  zsh: "application/x-sh",
  fish: "application/x-sh",
  bat: "application/x-msdos-program",
  cmd: "application/x-msdos-program",
  ps1: "application/x-powershell",
  dockerfile: "text/x-dockerfile",
  sql: "application/sql",
  scala: "text/x-scala",
  ex: "text/x-elixir",
  exs: "text/x-elixir",
  erl: "text/x-erlang",
  pas: "text/x-pascal",
  vb: "text/x-vb",
  asm: "text/x-asm",
  diff: "text/x-diff",
  patch: "text/x-diff",
  wasm: "application/wasm",
  // 文档
  pdf: "application/pdf",
  doc: "application/msword",
  dot: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  dotx: "application/vnd.openxmlformats-officedocument.wordprocessingml.template",
  docm: "application/vnd.ms-word.document.macroEnabled.12",
  dotm: "application/vnd.ms-word.template.macroEnabled.12",
  wps: "application/vnd.ms-works",
  wpt: "application/vnd.ms-works",
  rtf: "application/rtf",
  odt: "application/vnd.oasis.opendocument.text",
  pages: "application/vnd.apple.pages",
  // 表格
  xls: "application/vnd.ms-excel",
  xlt: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  xltx: "application/vnd.openxmlformats-officedocument.spreadsheetml.template",
  xlsm: "application/vnd.ms-excel.sheet.macroEnabled.12",
  xltm: "application/vnd.ms-excel.template.macroEnabled.12",
  xlsb: "application/vnd.ms-excel.sheet.binary.macroEnabled.12",
  et: "application/vnd.ms-excel",
  ett: "application/vnd.ms-excel",
  ets: "application/vnd.ms-excel",
  ods: "application/vnd.oasis.opendocument.spreadsheet",
  numbers: "application/vnd.apple.numbers",
  // 演示
  ppt: "application/vnd.ms-powerpoint",
  pps: "application/vnd.ms-powerpoint",
  pot: "application/vnd.ms-powerpoint",
  dpt: "application/vnd.ms-powerpoint",
  dps: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ppsx: "application/vnd.openxmlformats-officedocument.presentationml.slideshow",
  potx: "application/vnd.openxmlformats-officedocument.presentationml.template",
  pptm: "application/vnd.ms-powerpoint.presentation.macroEnabled.12",
  ppsm: "application/vnd.ms-powerpoint.slideshow.macroEnabled.12",
  potm: "application/vnd.ms-powerpoint.template.macroEnabled.12",
  key: "application/vnd.apple.keynote",
  keynote: "application/vnd.apple.keynote",
  odp: "application/vnd.oasis.opendocument.presentation",
  // 图片
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  svg: "image/svg+xml",
  webp: "image/webp",
  bmp: "image/bmp",
  ico: "image/x-icon",
  avif: "image/avif",
  tiff: "image/tiff",
  tif: "image/tiff",
  heic: "image/heic",
  heif: "image/heif",
  psd: "image/vnd.adobe.photoshop",
  raw: "image/x-raw",
  // 视频
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  ogv: "video/ogg",
  mkv: "video/x-matroska",
  avi: "video/x-msvideo",
  wmv: "video/x-ms-wmv",
  "3gp": "video/3gpp",
  "3g2": "video/3gpp2",
  flv: "video/x-flv",
  f4v: "video/x-f4v",
  mts: "video/mp2t",
  m2ts: "video/mp2t",
  mxf: "application/mxf",
  prores: "video/quicktime",
  nev: "application/octet-stream",
  mpg: "video/mpeg",
  mpeg: "video/mpeg",
  m4v: "video/x-m4v",
  vob: "video/dvd",
  asf: "video/x-ms-asf",
  rm: "application/vnd.rn-realmedia",
  rmvb: "application/vnd.rn-realmedia-vbr",
  // 音频
  mp3: "audio/mpeg",
  wav: "audio/wav",
  aac: "audio/aac",
  ogg: "audio/ogg",
  flac: "audio/flac",
  m4a: "audio/mp4",
  wma: "audio/x-ms-wma",
  opus: "audio/opus",
  aiff: "audio/aiff",
  ape: "audio/x-ape",
  mid: "audio/midi",
  midi: "audio/midi",
  // 图表与画布
  drawio: "application/xml",
  dio: "application/xml",
  excalidraw: "application/vnd.excalidrawlib+json",
  xmind: "application/x-xmind",
  miora: "application/vnd.miora.canvas",
};

/**
 * MIME → 首选扩展名。
 * 显式维护，避免同一 MIME 对应多个扩展名时（如 application/xml）被后写覆盖。
 */
const PREFERRED_EXTENSION_BY_MIME: Record<string, string> = {
  "text/plain": "txt",
  "text/markdown": "md",
  "text/html": "html",
  "text/css": "css",
  "text/csv": "csv",
  "text/tab-separated-values": "tsv",
  "text/javascript": "js",
  "text/typescript": "ts",
  "application/json": "json",
  "application/jsonl": "jsonl",
  "application/xml": "xml",
  "application/xhtml+xml": "xhtml",
  "application/yaml": "yaml",
  "application/graphql": "graphql",
  "application/wasm": "wasm",
  "application/pdf": "pdf",
  "application/rtf": "rtf",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/vnd.oasis.opendocument.text": "odt",
  "application/vnd.apple.pages": "pages",
  "application/vnd.ms-excel": "xls",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "application/vnd.ms-excel.sheet.binary.macroEnabled.12": "xlsb",
  "application/vnd.oasis.opendocument.spreadsheet": "ods",
  "application/vnd.apple.numbers": "numbers",
  "application/vnd.ms-powerpoint": "ppt",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "pptx",
  "application/vnd.apple.keynote": "key",
  "application/vnd.oasis.opendocument.presentation": "odp",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
  "image/svg+xml": "svg",
  "image/webp": "webp",
  "image/bmp": "bmp",
  "image/x-icon": "ico",
  "image/avif": "avif",
  "image/tiff": "tiff",
  "image/heic": "heic",
  "image/heif": "heif",
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
  "audio/ogg": "ogg",
  "audio/flac": "flac",
  "audio/mp4": "m4a",
  "audio/aac": "aac",
  "application/vnd.excalidrawlib+json": "excalidraw",
  "application/vnd.miora.canvas": "miora",
};

const BLOB_CONTENT_TYPES = new Set<LibraryPreviewContentType>([
  "snapshot",
  "video",
  "audio",
  "spreadsheet",
  "presentation",
  "miora",
]);

const BLOB_EXTENSIONS = new Set(
  "png jpg jpeg gif webp bmp ico avif svg tiff tif psd raw heic heif mp4 webm mov ogv mkv avi wmv 3gp 3g2 flv m4v mpg mpeg mts m2ts mp3 wav aac ogg flac m4a wma opus aiff ape mid midi csv xls xlsx xlt xltx xlsm xltm xlsb et ett ets ods numbers tsv pdf doc docx dot dotx wps wpt docm dotm rtf odt pages ppt pptx pps pot pptm ppsx ppsm potx potm dps dpt key keynote odp xmind wasm miora".split(
    " ",
  ),
);

/**
 * 从完整路径或文件名中提取小写扩展名。
 * 会剥离查询串与哈希片段，并忽略隐藏文件名（如 `.gitignore`）与空扩展名。
 */
export function getFileExtension(value: string): string {
  const withoutQuery = value.split(/[?#]/u, 1)[0] ?? "";
  const base = withoutQuery.split(/[\\/]/u).pop() ?? withoutQuery;
  const dot = base.lastIndexOf(".");
  if (dot <= 0 || dot === base.length - 1) return "";
  return base.slice(dot + 1).toLowerCase();
}

/** 规范化 MIME 提示：去掉 `;charset=...` 等参数并转为小写。 */
function normalizeMime(mimeType: string | undefined): string | undefined {
  if (!mimeType) return undefined;
  const [base] = mimeType.split(";", 1);
  const normalized = base?.trim().toLowerCase();
  return normalized ? normalized : undefined;
}

/**
 * 根据路径、文件名或 MIME 提示推导预览所需的文件类型信息。
 * 扩展名优先，其次使用显式的 MIME → 首选扩展名映射。
 */
export function detectFileType(
  pathOrName: string,
  hints: { mimeType?: string; fileName?: string } = {},
): DetectedFileType {
  const hintedName = hints.fileName ?? pathOrName;
  const hintedExtension = getFileExtension(hintedName);
  const mimeHint = normalizeMime(hints.mimeType);
  const extension =
    hintedExtension ||
    getFileExtension(pathOrName) ||
    (mimeHint ? PREFERRED_EXTENSION_BY_MIME[mimeHint] ?? "" : "");
  const contentType = EXTENSION_TO_CONTENT_TYPE[extension];
  const mimeContentType = MIME_BY_EXTENSION[extension] ?? mimeHint ?? "text/plain";
  return {
    contentType: contentType ?? "document",
    extension,
    mimeContentType,
    isPreviewable: extension === "" || contentType !== undefined,
  };
}

/**
 * 决定读取文件时走文本还是二进制（Blob）通道。
 */
export function getReadFileFormat(
  contentType: LibraryPreviewContentType,
  extension: string,
): LibraryReadFormat {
  return BLOB_CONTENT_TYPES.has(contentType) || BLOB_EXTENSIONS.has(extension.toLowerCase())
    ? "blob"
    : "text";
}
