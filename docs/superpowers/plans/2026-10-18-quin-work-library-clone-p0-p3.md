# Quin Work 资料库复刻 P0–P3 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 按 WorkBuddy 资料库截图重建 Quin Work 资料库的页面布局、文件类型识别、预览分发与 Markdown 编辑能力，移除旧 Tiptap 编辑器与旧资料库 UI。

**Architecture:** 保留 `packages/services/src/library/` 数据层；在 `packages/ui/src/library/` 全量重建「内部左栏 + 右侧列表态 / 预览态」。新增文件类型识别、体积阈值、魔数嗅探、lucide 图标映射、预览上下文与按类型懒加载的查看器；Markdown 使用 CodeMirror 6 源码编辑 + react-markdown 预览。

**Tech Stack:** React 19、TypeScript、Vite、Vitest、Testing Library、shadcn/radix-ui 聚合包、lucide-react、CodeMirror 6、react-markdown、remark/rehype、docx-preview、@extend-ai/react-xlsx、@aiden0z/pptx-renderer、react-pdf/pdfjs-dist。

## Global Constraints

- **禁止执行任何 git 命令**（包括 `status`、`add`、`commit`、`stash`、`reset`）。每个任务完成后由用户手动提交。
- 所有新 UI 必须使用 `packages/ui/src/components/ui/` 的 shadcn/radix 组件与主题变量；禁止硬编码十六进制色值。
- 文件类型图标只使用现有 `lucide-react`，不新增图标库。
- 保留 `packages/services/src/library/` 数据层与 `packages/ui/src/library/libraryTaskBridge.ts`、`packages/ui/src/library/LibraryAddLinkDialog.tsx`。
- 不引入 WorkBuddy 的遥测、`--cb-*` 变量、`my-files-*` 类名或压缩 chunk。
- 体积阈值按 WorkBuddy `preview-size-limit` 原样实现，不额外降低。
- 提交前验证：`pnpm typecheck` 与相关 `vitest` 用例必须通过。
- 所有新增 UI 测试文件使用 `.test.ts`（仓库 vitest unit include 只收集 `.test.ts`）；组件测试用 `createElement`，不使用 JSX/`.test.tsx`。
- 禁止修改 `vitest.config.ts` 的 include；不要为了收 `.test.tsx` 引入既有 3 个失败用例。

---

## 文件结构

```text
packages/services/src/library/
├─ library.ts                         # 修改：favorite、recordOpened、可编辑扩展名
├─ libraryStore.ts                    # 修改：索引 v2、收藏、recordOpened
└─ libraryService.ts                  # 修改：透传 recordOpened、可编辑扩展名

packages/services/src/media-preview/
└─ mediaPreview.ts                    # 修改：prepareFile

packages/ui/src/library/
├─ LibraryMainView.tsx                # 重写：左栏 + 列表态 / 预览态
├─ LibraryNavColumn.tsx               # 重写：搜索 / 最近 / 本地产物 / 我的资料 / 团队空间
├─ LibraryToolbar.tsx                 # 新建：筛选 / 搜索 / 收藏 / 新建 / 上传
├─ LibraryFileList.tsx                # 新建：分组列表 + 表头 + 多选
├─ LibraryFileRow.tsx                 # 新建：文件行 / 文件夹行
├─ LibrarySelectionBar.tsx            # 新建：多选操作栏
├─ LibraryPreviewPane.tsx             # 重写：返回 + 面包屑 + 操作 + Viewer
├─ LibraryAddLinkDialog.tsx           # 保留
├─ libraryTaskBridge.ts               # 保留
├─ useLibraryCommands.ts              # 新建：删除 / 重命名 / 移动 / 收藏 / 添加到任务
├─ libraryViewModel.ts                # 新建：过滤 / 分组 / 排序 / 格式化
├─ libraryFileCategory.ts             # 新建：扩展名 → UI 分类
└─ preview/
   ├─ types.ts                        # 新建
   ├─ fileTypeDetector.ts             # 新建
   ├─ previewLimits.ts                # 新建
   ├─ magicBytes.ts                   # 新建
   ├─ libraryFileIcon.tsx             # 新建：lucide 映射
   ├─ libraryCodeLanguage.ts          # 新建：扩展名 → Shiki 语言
   ├─ LibraryPreviewContext.tsx       # 新建
   ├─ useLibraryResource.ts           # 新建
   ├─ LibraryFileViewer.tsx           # 新建
   ├─ states/LibraryViewerStates.tsx  # 新建
   └─ viewers/
      ├─ TextViewer.tsx
      ├─ MarkdownViewer.tsx
      ├─ CodeViewer.tsx
      ├─ ImageViewer.tsx
      ├─ VideoViewer.tsx
      ├─ AudioViewer.tsx
      ├─ PdfViewer.tsx
      ├─ DocxViewer.tsx
      ├─ SheetViewer.tsx
      ├─ PptxViewer.tsx
      ├─ HtmlViewer.tsx
      ├─ UnsupportedViewer.tsx
      └─ MarkdownEditor.tsx
```

---

## Task 1: 文件类型、体积阈值与魔数嗅探

**Files:**
- Create: `packages/ui/src/library/preview/types.ts`
- Create: `packages/ui/src/library/preview/fileTypeDetector.ts`
- Create: `packages/ui/src/library/preview/previewLimits.ts`
- Create: `packages/ui/src/library/preview/magicBytes.ts`
- Test: `packages/ui/test/libraryFileTypeDetector.test.ts`
- Test: `packages/ui/test/libraryPreviewLimits.test.ts`
- Test: `packages/ui/test/libraryMagicBytes.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `DetectedFileType { contentType; extension; mimeContentType; isPreviewable }`
  - `detectFileType(pathOrName, hints?): DetectedFileType`
  - `getReadFileFormat(contentType, extension): "text" | "blob"`
  - `resolveOversized({ extension, contentType, size, limit? }): { isOversized: boolean; limit: number }`
  - `sniffBlobForTextContent(blob, declaredType): Promise<SniffedContentType | undefined>`

- [ ] **Step 1: 写类型与识别测试**

```ts
// packages/ui/test/libraryFileTypeDetector.test.ts
import { describe, expect, it } from "vitest";
import {
  detectFileType,
  getFileExtension,
  getReadFileFormat,
} from "@/library/preview/fileTypeDetector.js";

describe("getFileExtension", () => {
  it("strips query/hash and lowercases", () => {
    expect(getFileExtension("C:\\Users\\x\\Report.MD?raw=1")).toBe("md");
    expect(getFileExtension("/tmp/a.tar.gz#x")).toBe("gz");
    expect(getFileExtension(".gitignore")).toBe("");
    expect(getFileExtension("README")).toBe("");
    expect(getFileExtension("a.")).toBe("");
  });
});

describe("detectFileType", () => {
  it("maps WorkBuddy preview content types", () => {
    expect(detectFileType("report.md")).toMatchObject({
      contentType: "document",
      extension: "md",
      mimeContentType: "text/markdown",
      isPreviewable: true,
    });
    expect(detectFileType("C:\\x\\a.PNG")).toMatchObject({
      contentType: "snapshot",
      extension: "png",
    });
    expect(detectFileType("slides.pptx")).toMatchObject({ contentType: "presentation" });
    expect(detectFileType("data.csv")).toMatchObject({ contentType: "spreadsheet" });
    expect(detectFileType("main.ts")).toMatchObject({ contentType: "code" });
    expect(detectFileType("page.html")).toMatchObject({ contentType: "code" });
    expect(detectFileType("board.drawio")).toMatchObject({ contentType: "diagram" });
  });

  it("falls back to document/text for unknown and empty extensions", () => {
    expect(detectFileType("archive.unknown-ext")).toMatchObject({
      contentType: "document",
      extension: "unknown-ext",
      mimeContentType: "text/plain",
      isPreviewable: false,
    });
    expect(detectFileType("README")).toMatchObject({
      contentType: "document",
      extension: "",
      isPreviewable: true,
    });
  });
});

describe("getReadFileFormat", () => {
  it("returns blob for media/office and text for text-like files", () => {
    expect(getReadFileFormat("snapshot", "png")).toBe("blob");
    expect(getReadFileFormat("document", "pdf")).toBe("blob");
    expect(getReadFileFormat("presentation", "pptx")).toBe("blob");
    expect(getReadFileFormat("document", "md")).toBe("text");
    expect(getReadFileFormat("code", "ts")).toBe("text");
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm vitest run packages/ui/test/libraryFileTypeDetector.test.ts --project unit`
Expected: FAIL，提示找不到 `@/library/preview/fileTypeDetector.js`。

- [ ] **Step 3: 实现类型与识别**

```ts
// packages/ui/src/library/preview/types.ts
export type LibraryPreviewContentType =
  | "snapshot"
  | "video"
  | "audio"
  | "document"
  | "presentation"
  | "spreadsheet"
  | "diagram"
  | "miora"
  | "code";

export type LibraryReadFormat = "text" | "blob";

export interface DetectedFileType {
  readonly contentType: LibraryPreviewContentType;
  readonly extension: string;
  readonly mimeContentType: string;
  readonly isPreviewable: boolean;
}

export type LibraryViewerStatus =
  | "loading"
  | "ready"
  | "error"
  | "empty"
  | "oversized"
  | "unsupported";

export interface SniffedContentType {
  readonly actualType: LibraryPreviewContentType;
  readonly actualMime: string;
  readonly actualExtension: string;
}
```

```ts
// packages/ui/src/library/preview/fileTypeDetector.ts
import type {
  DetectedFileType,
  LibraryPreviewContentType,
  LibraryReadFormat,
} from "./types.js";

const EXTENSIONS_BY_CONTENT_TYPE: Record<LibraryPreviewContentType, readonly string[]> = {
  snapshot: "png jpg jpeg gif svg webp bmp ico avif".split(" "),
  video:
    "mp4 webm mov ogv mkv avi wmv 3gp 3g2 flv f4v mts m2ts mxf prores nev mpg mpeg m4v vob asf rm rmvb".split(
      " ",
    ),
  audio: "mp3 wav aac ogg flac m4a wma opus".split(" "),
  document: "pdf docx doc dot dotx docm dotm wps wpt md markdown txt".split(" "),
  presentation:
    "pptx ppt pptm ppsx ppsm pps potx potm pot dpt dps".split(" "),
  spreadsheet: "xlsx xls xlt xltx xlsm xltm et ett csv tsv".split(" "),
  diagram: "drawio dio excalidraw".split(" "),
  miora: ["miora"],
  code:
    "js mjs cjs ts jsx tsx vue css scss less html htm py java go php rb rs cs kt c cpp h hpp swift dart lua r json jsonl yaml yml xml toml ini env sh bash zsh fish bat cmd ps1 dockerfile sql log".split(
      " ",
    ),
};

export const EXTENSION_TO_CONTENT_TYPE: Record<string, LibraryPreviewContentType> =
  Object.fromEntries(
    Object.entries(EXTENSIONS_BY_CONTENT_TYPE).flatMap(([contentType, extensions]) =>
      extensions.map((extension) => [extension, contentType]),
    ),
  );

const MIME_BY_EXTENSION: Record<string, string> = {
  md: "text/markdown",
  markdown: "text/markdown",
  txt: "text/plain",
  log: "text/plain",
  html: "text/html",
  htm: "text/html",
  css: "text/css",
  scss: "text/x-scss",
  less: "text/x-less",
  js: "text/javascript",
  mjs: "text/javascript",
  cjs: "text/javascript",
  ts: "text/typescript",
  jsx: "text/jsx",
  tsx: "text/tsx",
  json: "application/json",
  jsonl: "application/jsonl",
  yaml: "application/yaml",
  yml: "application/yaml",
  xml: "application/xml",
  csv: "text/csv",
  tsv: "text/tab-separated-values",
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  svg: "image/svg+xml",
  webp: "image/webp",
  bmp: "image/bmp",
  ico: "image/x-icon",
  avif: "image/avif",
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  ogg: "audio/ogg",
  flac: "audio/flac",
  m4a: "audio/mp4",
  aac: "audio/aac",
  drawio: "application/xml",
  dio: "application/xml",
  excalidraw: "application/vnd.excalidrawlib+json",
  miora: "application/vnd.miora.canvas",
};

const EXTENSION_BY_MIME: Record<string, string> = Object.fromEntries(
  Object.entries(MIME_BY_EXTENSION).map(([extension, mime]) => [mime, extension]),
);

const BLOB_CONTENT_TYPES = new Set<LibraryPreviewContentType>([
  "snapshot",
  "video",
  "audio",
  "spreadsheet",
  "presentation",
  "miora",
]);

const BLOB_EXTENSIONS = new Set(
  "png jpg jpeg gif webp bmp ico avif svg tiff tif psd raw heic heif mp4 webm mov ogv mkv avi wmv 3gp 3g2 flv m4v mpg mpeg mts m2ts mp3 wav aac ogg flac m4a wma opus aiff ape mid midi csv xls xlsx xlt xltx xlsm xltm tsv pdf doc docx dot dotx wps wpt docm dotm ppt pptx pps pot pptm ppsx ppsm potx potm dps dpt miora".split(
    " ",
  ),
);

export function getFileExtension(value: string): string {
  const withoutQuery = value.split(/[?#]/u, 1)[0] ?? "";
  const base = withoutQuery.split(/[\\/]/u).pop() ?? withoutQuery;
  const dot = base.lastIndexOf(".");
  if (dot <= 0 || dot === base.length - 1) return "";
  return base.slice(dot + 1).toLowerCase();
}

export function detectFileType(
  pathOrName: string,
  hints: { mimeType?: string; fileName?: string } = {},
): DetectedFileType {
  const hintedName = hints.fileName ?? pathOrName;
  const hintedExtension = getFileExtension(hintedName);
  const extension =
    hintedExtension || getFileExtension(pathOrName) || (hints.mimeType ? EXTENSION_BY_MIME[hints.mimeType] ?? "" : "");
  const contentType = EXTENSION_TO_CONTENT_TYPE[extension];
  const mimeContentType = MIME_BY_EXTENSION[extension] ?? hints.mimeType ?? "text/plain";
  return {
    contentType: contentType ?? "document",
    extension,
    mimeContentType,
    isPreviewable: extension === "" || contentType !== undefined,
  };
}

export function getReadFileFormat(
  contentType: LibraryPreviewContentType,
  extension: string,
): LibraryReadFormat {
  return BLOB_CONTENT_TYPES.has(contentType) || BLOB_EXTENSIONS.has(extension.toLowerCase())
    ? "blob"
    : "text";
}
```

- [ ] **Step 4: 写阈值与嗅探测试**

```ts
// packages/ui/test/libraryPreviewLimits.test.ts
import { describe, expect, it } from "vitest";
import {
  PREVIEW_SIZE_LIMITS,
  resolveOversized,
  resolvePreviewSizeLimit,
} from "@/library/preview/previewLimits.js";

const MB = 1024 * 1024;

describe("preview size limits", () => {
  it("uses WorkBuddy thresholds", () => {
    expect(PREVIEW_SIZE_LIMITS.doc).toBe(100 * MB);
    expect(PREVIEW_SIZE_LIMITS.sheet).toBe(100 * MB);
    expect(PREVIEW_SIZE_LIMITS.slide).toBe(500 * MB);
    expect(PREVIEW_SIZE_LIMITS.pdf).toBe(500 * MB);
    expect(PREVIEW_SIZE_LIMITS.md).toBe(30 * MB);
    expect(PREVIEW_SIZE_LIMITS.html).toBe(50 * MB);
    expect(PREVIEW_SIZE_LIMITS.txt).toBe(50 * MB);
    expect(PREVIEW_SIZE_LIMITS.image).toBe(50 * MB);
    expect(PREVIEW_SIZE_LIMITS.audio).toBe(200 * MB);
    expect(PREVIEW_SIZE_LIMITS.video).toBe(1024 * MB);
  });

  it("treats size === limit as oversized", () => {
    expect(resolveOversized({ extension: "md", contentType: "document", size: 30 * MB }).isOversized).toBe(true);
    expect(resolveOversized({ extension: "md", contentType: "document", size: 30 * MB - 1 }).isOversized).toBe(false);
  });

  it("honors explicit override and ignores unscoped content types", () => {
    expect(resolvePreviewSizeLimit({ extension: "md", contentType: "document", limit: 10 })).toBe(10);
    expect(resolveOversized({ extension: "drawio", contentType: "diagram", size: 2 * 1024 * MB }).isOversized).toBe(false);
  });
});
```

```ts
// packages/ui/test/libraryMagicBytes.test.ts
import { describe, expect, it } from "vitest";
import {
  detectContentTypeFromMagicBytes,
  isProbablyTextBytes,
  sniffBlobForTextContent,
} from "@/library/preview/magicBytes.js";

describe("magic bytes", () => {
  it("detects common signatures", () => {
    expect(detectContentTypeFromMagicBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46]))).toBe("document");
    expect(detectContentTypeFromMagicBytes(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBe("snapshot");
    expect(detectContentTypeFromMagicBytes(new Uint8Array([0xff, 0xd8, 0xff]))).toBe("snapshot");
    expect(detectContentTypeFromMagicBytes(new Uint8Array([0x47, 0x49, 0x46, 0x38]))).toBe("snapshot");
  });

  it("rejects binary-looking text", () => {
    expect(isProbablyTextBytes(new Uint8Array([0, 1, 2, 3]))).toBe(false);
    expect(isProbablyTextBytes(new TextEncoder().encode("hello\nworld"))).toBe(true);
  });

  it("corrects HTML masquerading as a spreadsheet", async () => {
    const blob = new Blob(["<!doctype html><html><body>x</body></html>"], { type: "text/csv" });
    await expect(sniffBlobForTextContent(blob, "spreadsheet")).resolves.toMatchObject({
      actualType: "code",
      actualExtension: "html",
    });
  });

  it("does not downgrade ZIP containers", async () => {
    const blob = new Blob([new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0, 0, 0, 0])]);
    await expect(sniffBlobForTextContent(blob, "spreadsheet")).resolves.toBeUndefined();
  });
});
```

- [ ] **Step 5: 实现阈值与嗅探**

```ts
// packages/ui/src/library/preview/previewLimits.ts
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
  xls: "sheet", xlt: "sheet", xlsx: "sheet", xltx: "sheet", xlsm: "sheet", xltm: "sheet", csv: "sheet", tsv: "sheet",
  ppt: "slide", pptx: "slide", pptm: "slide", potx: "slide", potm: "slide", pot: "slide", dpt: "slide", dps: "slide", pps: "slide", ppsx: "slide", ppsm: "slide",
  pdf: "pdf",
  md: "md", markdown: "md",
  html: "html", htm: "html",
  txt: "txt", log: "txt",
  jpg: "image", jpeg: "image", png: "image", webp: "image", gif: "image", svg: "image", bmp: "image", ico: "image", avif: "image",
  wav: "audio", aac: "audio", mp3: "audio", m4a: "audio", flac: "audio", ogg: "audio", opus: "audio", wma: "audio",
  mp4: "video", webm: "video", mov: "video", ogv: "video", mkv: "video",
};

const CONTENT_TYPE_FALLBACK: Partial<Record<LibraryPreviewContentType, PreviewLimitCategory>> = {
  snapshot: "image",
  audio: "audio",
  video: "video",
};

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

export function resolvePreviewSizeLimit(input: {
  extension: string;
  contentType: LibraryPreviewContentType;
  limit?: number;
}): number {
  if (input.limit !== undefined) return input.limit;
  const category = resolveCategory(input.extension, input.contentType);
  return category ? PREVIEW_SIZE_LIMITS[category] : PREVIEW_HARD_CAP;
}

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
```

```ts
// packages/ui/src/library/preview/magicBytes.ts
import type {
  LibraryPreviewContentType,
  SniffedContentType,
} from "./types.js";

export function detectContentTypeFromMagicBytes(
  bytes: Uint8Array,
): LibraryPreviewContentType | undefined {
  if (bytes.length < 4) return undefined;
  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) return "document";
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "snapshot";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "snapshot";
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) return "snapshot";
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return "snapshot";
  }
  return undefined;
}

export function isProbablyTextBytes(bytes: Uint8Array): boolean {
  if (bytes.length === 0) return false;
  let controlCount = 0;
  for (const byte of bytes) {
    if (byte === 0) return false;
    if (byte < 32 && byte !== 9 && byte !== 10 && byte !== 13) controlCount += 1;
  }
  return controlCount / bytes.length <= 0.3;
}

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
    return declaredType === "snapshot"
      ? undefined
      : { actualType: "snapshot", actualMime: "image/svg+xml", actualExtension: "svg" };
  }
  if (head512.startsWith("<?xml ")) {
    return { actualType: "code", actualMime: "application/xml", actualExtension: "xml" };
  }
  if ((trimmed.startsWith("{") || trimmed.startsWith("[")) && trimmed.length > 2) {
    return { actualType: "code", actualMime: "application/json", actualExtension: "json" };
  }
  return undefined;
}

export async function sniffBlobForTextContent(
  blob: Blob,
  declaredType: LibraryPreviewContentType,
): Promise<SniffedContentType | undefined> {
  if (!["snapshot", "video", "audio", "spreadsheet", "presentation", "document"].includes(declaredType)) {
    return undefined;
  }
  try {
    const head32 = new Uint8Array(await blob.slice(0, 32).arrayBuffer());
    const magic = detectContentTypeFromMagicBytes(head32);
    if (magic !== undefined) return magic === declaredType ? undefined : { actualType: magic, actualMime: blob.type || "application/octet-stream", actualExtension: "" };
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
```

- [ ] **Step 6: 运行测试确认通过**

Run:
```bash
pnpm vitest run packages/ui/test/libraryFileTypeDetector.test.ts packages/ui/test/libraryPreviewLimits.test.ts packages/ui/test/libraryMagicBytes.test.ts --project unit
```
Expected: PASS。

---

## Task 2: lucide 文件图标与 UI 分类

**Files:**
- Create: `packages/ui/src/library/preview/libraryFileIcon.tsx`
- Create: `packages/ui/src/library/libraryFileCategory.ts`
- Test: `packages/ui/test/libraryFileIcon.test.ts`
- Test: `packages/ui/test/libraryFileCategory.test.ts`

**Interfaces:**
- Consumes: `getFileExtension` from Task 1。
- Produces:
  - `LibraryFileIcon({ fileName, isFolder?, size?, className? })`
  - `resolveLibraryFileIcon(fileName, isFolder?): LucideIcon`
  - `resolveLibraryFileIconColor(fileName, isFolder?): string`
  - `LIBRARY_FILE_TYPE_FILTERS`
  - `inferLibraryFileCategory(extension): LibraryFileCategory`

- [ ] **Step 1: 写测试**

```tsx
// packages/ui/test/libraryFileIcon.test.ts
import { describe, expect, it } from "vitest";
import {
  FileAudioIcon,
  FileCode2Icon,
  FileImageIcon,
  FileTextIcon,
} from "lucide-react";
import {
  resolveLibraryFileIcon,
  resolveLibraryFileIconColor,
} from "@/library/preview/libraryFileIcon.js";

describe("library file icon", () => {
  it("uses lucide icons by extension", () => {
    expect(resolveLibraryFileIcon("a.png")).toBe(FileImageIcon);
    expect(resolveLibraryFileIcon("a.ts")).toBe(FileCode2Icon);
    expect(resolveLibraryFileIcon("a.mp3")).toBe(FileAudioIcon);
    expect(resolveLibraryFileIcon("a.unknown")).toBe(FileTextIcon);
  });

  it("returns theme-token color classes", () => {
    expect(resolveLibraryFileIconColor("a.png")).toContain("--color-icon-blue");
    expect(resolveLibraryFileIconColor("a.xlsx")).toContain("text-success");
  });
});
```

```ts
// packages/ui/test/libraryFileCategory.test.ts
import { describe, expect, it } from "vitest";
import {
  LIBRARY_FILE_TYPE_FILTERS,
  inferLibraryFileCategory,
} from "@/library/libraryFileCategory.js";

describe("library file category", () => {
  it("maps WorkBuddy UI categories", () => {
    expect(inferLibraryFileCategory("docx")).toBe("document");
    expect(inferLibraryFileCategory("xlsx")).toBe("spreadsheet");
    expect(inferLibraryFileCategory("pptx")).toBe("presentation");
    expect(inferLibraryFileCategory("pdf")).toBe("pdf");
    expect(inferLibraryFileCategory("png")).toBe("image");
    expect(inferLibraryFileCategory("mp4")).toBe("video");
    expect(inferLibraryFileCategory("mp3")).toBe("audio");
    expect(inferLibraryFileCategory("html")).toBe("website");
    expect(inferLibraryFileCategory("md")).toBe("markdown");
    expect(inferLibraryFileCategory("ts")).toBe("code");
    expect(inferLibraryFileCategory("zip")).toBe("archive");
    expect(inferLibraryFileCategory("unknown")).toBe("other");
  });

  it("keeps the 12 fixed filter options", () => {
    expect(LIBRARY_FILE_TYPE_FILTERS.map((item) => item.value)).toEqual([
      "all", "document", "spreadsheet", "presentation", "pdf", "image",
      "video", "audio", "website", "markdown", "code", "other",
    ]);
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm vitest run packages/ui/test/libraryFileIcon.test.ts packages/ui/test/libraryFileCategory.test.ts --project unit`
Expected: FAIL，模块不存在。

- [ ] **Step 3: 实现图标映射**

```tsx
// packages/ui/src/library/preview/libraryFileIcon.tsx
import {
  FileArchiveIcon,
  FileAudioIcon,
  FileCode2Icon,
  FileIcon,
  FileImageIcon,
  FileJsonIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  FileType2Icon,
  FileVideoIcon,
  FolderIcon,
  FolderOpenIcon,
  PresentationIcon,
  type LucideIcon,
} from "lucide-react";
import { getFileExtension } from "./fileTypeDetector.js";

const ICON_BY_EXTENSION: Record<string, LucideIcon> = {
  doc: FileTextIcon, docx: FileTextIcon, dot: FileTextIcon, dotx: FileTextIcon,
  docm: FileTextIcon, dotm: FileTextIcon, wps: FileTextIcon, wpt: FileTextIcon,
  txt: FileTextIcon, log: FileTextIcon,
  md: FileType2Icon, markdown: FileType2Icon,
  pdf: FileTextIcon,
  xls: FileSpreadsheetIcon, xlsx: FileSpreadsheetIcon, xlt: FileSpreadsheetIcon,
  xltx: FileSpreadsheetIcon, xlsm: FileSpreadsheetIcon, xltm: FileSpreadsheetIcon,
  csv: FileSpreadsheetIcon, tsv: FileSpreadsheetIcon,
  ppt: PresentationIcon, pptx: PresentationIcon, pptm: PresentationIcon,
  pps: PresentationIcon, ppsx: PresentationIcon, ppsm: PresentationIcon,
  pot: PresentationIcon, potx: PresentationIcon, potm: PresentationIcon,
  png: FileImageIcon, jpg: FileImageIcon, jpeg: FileImageIcon, gif: FileImageIcon,
  webp: FileImageIcon, bmp: FileImageIcon, svg: FileImageIcon, ico: FileImageIcon,
  avif: FileImageIcon, heic: FileImageIcon, heif: FileImageIcon,
  mp3: FileAudioIcon, wav: FileAudioIcon, aac: FileAudioIcon, ogg: FileAudioIcon,
  flac: FileAudioIcon, m4a: FileAudioIcon, wma: FileAudioIcon, opus: FileAudioIcon,
  mp4: FileVideoIcon, webm: FileVideoIcon, mov: FileVideoIcon, mkv: FileVideoIcon,
  avi: FileVideoIcon, wmv: FileVideoIcon, m4v: FileVideoIcon, flv: FileVideoIcon,
  html: FileCode2Icon, htm: FileCode2Icon,
  js: FileCode2Icon, mjs: FileCode2Icon, cjs: FileCode2Icon, ts: FileCode2Icon,
  jsx: FileCode2Icon, tsx: FileCode2Icon, vue: FileCode2Icon, css: FileCode2Icon,
  scss: FileCode2Icon, less: FileCode2Icon, py: FileCode2Icon, java: FileCode2Icon,
  go: FileCode2Icon, php: FileCode2Icon, rb: FileCode2Icon, rs: FileCode2Icon,
  cs: FileCode2Icon, kt: FileCode2Icon, c: FileCode2Icon, cpp: FileCode2Icon,
  h: FileCode2Icon, hpp: FileCode2Icon, swift: FileCode2Icon, dart: FileCode2Icon,
  lua: FileCode2Icon, r: FileCode2Icon, sh: FileCode2Icon, bash: FileCode2Icon,
  zsh: FileCode2Icon, fish: FileCode2Icon, bat: FileCode2Icon, cmd: FileCode2Icon,
  ps1: FileCode2Icon, dockerfile: FileCode2Icon, sql: FileCode2Icon,
  json: FileJsonIcon, jsonl: FileJsonIcon, yaml: FileJsonIcon, yml: FileJsonIcon,
  xml: FileCode2Icon, toml: FileJsonIcon, ini: FileJsonIcon, env: FileJsonIcon,
  drawio: FileType2Icon, dio: FileType2Icon, excalidraw: FileType2Icon, miora: FileType2Icon,
  zip: FileArchiveIcon, rar: FileArchiveIcon, "7z": FileArchiveIcon, tar: FileArchiveIcon,
  gz: FileArchiveIcon, tgz: FileArchiveIcon, bz2: FileArchiveIcon, xz: FileArchiveIcon,
};

const COLOR_BY_CATEGORY: Record<string, string> = {
  document: "text-[var(--color-icon-blue)]",
  markdown: "text-[var(--color-icon-blue)]",
  spreadsheet: "text-success",
  presentation: "text-warning",
  pdf: "text-destructive",
  image: "text-[var(--color-icon-blue)]",
  audio: "text-success",
  video: "text-[var(--color-icon-purple)]",
  code: "text-[var(--color-icon-purple)]",
  website: "text-[var(--color-icon-purple)]",
  diagram: "text-warning",
  archive: "text-foreground-subtle",
};

export function resolveLibraryFileIcon(fileName: string, isFolder = false): LucideIcon {
  if (isFolder) return FolderIcon;
  return ICON_BY_EXTENSION[getFileExtension(fileName)] ?? FileTextIcon;
}

export function resolveLibraryFileIconColor(fileName: string, isFolder = false): string {
  if (isFolder) return "text-[var(--color-icon-blue)]";
  const extension = getFileExtension(fileName);
  if (extension === "md" || extension === "markdown") return COLOR_BY_CATEGORY.markdown!;
  if (["xls", "xlsx", "csv", "tsv"].includes(extension)) return COLOR_BY_CATEGORY.spreadsheet!;
  if (["ppt", "pptx"].includes(extension)) return COLOR_BY_CATEGORY.presentation!;
  if (extension === "pdf") return COLOR_BY_CATEGORY.pdf!;
  if (["png", "jpg", "jpeg", "gif", "webp", "svg"].includes(extension)) return COLOR_BY_CATEGORY.image!;
  if (["mp3", "wav", "flac", "aac", "ogg", "m4a"].includes(extension)) return COLOR_BY_CATEGORY.audio!;
  if (["mp4", "mov", "avi", "mkv", "webm"].includes(extension)) return COLOR_BY_CATEGORY.video!;
  if (["html", "htm"].includes(extension)) return COLOR_BY_CATEGORY.website!;
  if (["drawio", "dio", "excalidraw"].includes(extension)) return COLOR_BY_CATEGORY.diagram!;
  if (["zip", "rar", "7z", "tar", "gz"].includes(extension)) return COLOR_BY_CATEGORY.archive!;
  return COLOR_BY_CATEGORY.code!;
}

export function LibraryFileIcon({
  fileName,
  isFolder = false,
  size = 16,
  className,
}: {
  fileName: string;
  isFolder?: boolean;
  size?: number;
  className?: string;
}) {
  const Icon = isFolder ? FolderOpenIcon : resolveLibraryFileIcon(fileName);
  return (
    <Icon
      size={size}
      className={className ?? resolveLibraryFileIconColor(fileName, isFolder)}
      aria-hidden="true"
    />
  );
}
```

- [ ] **Step 4: 实现 UI 分类**

```ts
// packages/ui/src/library/libraryFileCategory.ts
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
```

- [ ] **Step 5: 运行测试确认通过**

Run: `pnpm vitest run packages/ui/test/libraryFileIcon.test.ts packages/ui/test/libraryFileCategory.test.ts --project unit`
Expected: PASS。

---

## Task 3: LibraryService 收藏、最近打开与索引迁移

**Files:**
- Modify: `packages/services/src/library/library.ts`
- Modify: `packages/services/src/library/libraryStore.ts`
- Modify: `packages/services/src/library/libraryService.ts`
- Test: `packages/services/test/libraryFavorites.test.ts`

**Interfaces:**
- Consumes: existing `LibraryStore`。
- Produces:
  - `LibraryItem.favorite: boolean`
  - `ILibraryService.recordOpened({ itemId }): Promise<void>`
  - `ILibraryService.updateEntry({ entryId, name?, newParentId?, favorite? })`
  - `LIBRARY_EDITABLE_EXTENSIONS`

- [ ] **Step 1: 写失败测试**

```ts
// packages/services/test/libraryFavorites.test.ts
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createLibraryService } from "../src/library/libraryService.js";

async function makeService() {
  const root = await mkdtemp(join(tmpdir(), "quin-library-favorites-"));
  const service = createLibraryService({
    storeOptions: { dataRootDir: root, env: {} as NodeJS.ProcessEnv },
  });
  return { root, service };
}

describe("library favorites and recent", () => {
  it("defaults favorite to false and persists updates", async () => {
    const { root, service } = await makeService();
    try {
      const tree = await service.getTree();
      const filePath = join(root, "a.md");
      await writeFile(filePath, "# a", "utf8");
      const [item] = (
        await service.importFromPaths({ parentId: tree.rootFolderId, paths: [filePath] })
      ).items;
      expect(item.favorite).toBe(false);
      await service.updateEntry({ entryId: item.id, favorite: true });
      const next = await service.getTree();
      expect(next.items.find((entry) => entry.id === item.id)?.favorite).toBe(true);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("records lastOpenedAt", async () => {
    const { root, service } = await makeService();
    try {
      const tree = await service.getTree();
      const filePath = join(root, "b.txt");
      await writeFile(filePath, "b", "utf8");
      const [item] = (
        await service.importFromPaths({ parentId: tree.rootFolderId, paths: [filePath] })
      ).items;
      expect(item.lastOpenedAt).toBeNull();
      await service.recordOpened({ itemId: item.id });
      const next = await service.getTree();
      expect(typeof next.items.find((entry) => entry.id === item.id)?.lastOpenedAt).toBe("number");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("migrates version 1 index to version 2", async () => {
    const root = await mkdtemp(join(tmpdir(), "quin-library-migrate-"));
    try {
      const libraryDir = join(root, "library");
      await import("node:fs/promises").then(({ mkdir }) => mkdir(libraryDir, { recursive: true }));
      await writeFile(
        join(libraryDir, "index.json"),
        JSON.stringify({
          version: 1,
          rootFolderId: "fld_root",
          folders: [],
          items: [
            {
              id: "itm_old",
              parentId: "fld_root",
              name: "old.md",
              ext: "md",
              originalPath: join(libraryDir, "items/itm_old/original.md"),
              originalFileName: "old.md",
              size: 1,
              createdAt: 1,
              updatedAt: 1,
              lastOpenedAt: null,
              textBytes: 1,
              textTruncated: false,
            },
          ],
        }),
        "utf8",
      );
      const service = createLibraryService({
        storeOptions: { dataRootDir: root, env: {} as NodeJS.ProcessEnv },
      });
      const tree = await service.getTree();
      expect(tree.items[0]?.favorite).toBe(false);
      const raw = JSON.parse(await readFile(join(libraryDir, "index.json"), "utf8")) as { version: number };
      expect(raw.version).toBe(2);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm vitest run packages/services/test/libraryFavorites.test.ts --project unit`
Expected: FAIL，`favorite`、`recordOpened` 不存在。

- [ ] **Step 3: 修改 `library.ts`**

在 `LibraryItem` 增加：
```ts
  /** 是否收藏（WorkBuddy「我的收藏」过滤）。 */
  readonly favorite: boolean;
```

在 `ILibraryService` 中把 `updateEntry` 改为：
```ts
  updateEntry(input: {
    entryId: string;
    name?: string;
    newParentId?: string;
    favorite?: boolean;
  }): Promise<void>;
```

新增：
```ts
  /** 预览打开后更新最近使用时间。 */
  recordOpened(input: { itemId: string }): Promise<void>;
```

新增可编辑扩展名常量：
```ts
/** 允许写回原文的文本类扩展名（Office / PDF / 媒体不可编辑）。 */
export const LIBRARY_EDITABLE_EXTENSIONS = [
  "md", "markdown", "txt", "log", "csv", "tsv", "json", "jsonl", "yaml", "yml",
  "xml", "toml", "ini", "env", "html", "htm", "css", "scss", "less", "js", "mjs",
  "cjs", "ts", "jsx", "tsx", "vue", "py", "java", "go", "php", "rb", "rs", "cs",
  "kt", "swift", "dart", "lua", "r", "sh", "bash", "zsh", "fish", "bat", "cmd",
  "ps1", "sql",
] as const;
```

- [ ] **Step 4: 修改 `libraryStore.ts`**

将 `INDEX_VERSION` 改为 `2`。在 `loadIndex` 中替换版本判断：
```ts
      const parsed = JSON.parse(await readFile(indexPath, "utf8")) as LibraryIndex & {
        version?: number;
      };
      if (parsed?.version === 1 && Array.isArray(parsed.folders) && Array.isArray(parsed.items)) {
        const migrated: LibraryIndex = {
          version: INDEX_VERSION,
          rootFolderId: parsed.rootFolderId,
          folders: parsed.folders,
          items: parsed.items.map((item) => ({
            ...item,
            favorite: (item as Partial<LibraryItem>).favorite === true,
          })),
        };
        await saveIndex(migrated);
        return migrated;
      }
      if (
        parsed?.version !== INDEX_VERSION ||
        !Array.isArray(parsed.folders) ||
        !Array.isArray(parsed.items)
      ) {
        throw new LibraryError("资料库索引版本不识别");
      }
      cachedIndex = parsed;
      return parsed;
```

在 `importFile` 与 `createTextItem` 的 `LibraryItem` 对象中各加：
```ts
        favorite: false,
```

在 `LibraryStore` 接口中给 `updateEntry` 增加 `favorite?: boolean`，并新增：
```ts
  recordOpened(input: { itemId: string }): Promise<void>;
```

在 `updateEntry` 的 `saveIndex(index)` 之前增加：
```ts
      if (input.favorite !== undefined) {
        const itemIndex = index.items.findIndex((candidate) => candidate.id === input.entryId);
        const item = itemIndex >= 0 ? index.items[itemIndex] : undefined;
        if (item) {
          index.items[itemIndex] = { ...item, favorite: input.favorite };
        }
      }
```

在 return 对象中新增：
```ts
    async recordOpened(input) {
      const index = await loadIndex();
      const itemIndex = index.items.findIndex((item) => item.id === input.itemId);
      if (itemIndex < 0) throw new LibraryError(`条目不存在: ${input.itemId}`);
      index.items[itemIndex] = {
        ...index.items[itemIndex]!,
        lastOpenedAt: Date.now(),
      };
      await saveIndex(index);
    },
```

- [ ] **Step 5: 修改 `libraryService.ts`**

导入 `LIBRARY_EDITABLE_EXTENSIONS`，把 `writeItemText` 中的硬编码数组替换为：
```ts
      if (!(LIBRARY_EDITABLE_EXTENSIONS as readonly string[]).includes(item.ext)) {
        throw new LibraryError(`该格式不支持编辑: ${item.ext}`);
      }
```

在 return 对象中新增：
```ts
    async recordOpened(input) {
      await requireItem(input.itemId);
      return store.recordOpened(input);
    },
```

- [ ] **Step 6: 运行测试确认通过**

Run: `pnpm vitest run packages/services/test/libraryFavorites.test.ts --project unit`
Expected: PASS。

---

## Task 4: 本地文件 URL 预览（prepareFile）

**Files:**
- Modify: `packages/services/src/media-preview/mediaPreview.ts`
- Modify: `packages/services/test/mediaPreviewService.test.ts`

**Interfaces:**
- Consumes: `IFileService.stat`、`authorizeLocalMediaPreviewPath`、`createLocalMediaPreviewUrl`。
- Produces: `IMediaPreviewService.prepareFile({ path }): Promise<MediaPreviewPreparation>`。

- [ ] **Step 1: 写失败测试**

在 `packages/services/test/mediaPreviewService.test.ts` 追加：

```ts
describe("prepareFile", () => {
  it("authorizes arbitrary library files and returns a local URL", async () => {
    const fileService = createFileService({
      stat: vi.fn(async () => ({ path: "/library/a.docx", type: "file", size: 42 })),
    });
    const authorize = vi.fn(async () => "/canonical/a.docx");
    const service = createMediaPreviewService({
      fileService,
      authorizeLocalMediaPreviewPath: authorize,
      createLocalMediaPreviewUrl: (path) => `quin-media://local/preview?path=${path}`,
    });

    await expect(service.prepareFile({ path: "/library/a.docx" })).resolves.toEqual({
      kind: "local-url",
      mediaType: "application/octet-stream",
      path: "/canonical/a.docx",
      size: 42,
      url: "quin-media://local/preview?path=/canonical/a.docx",
    });
    expect(authorize).toHaveBeenCalledWith("/library/a.docx");
  });

  it("falls back to binary preview when local URLs are unavailable", async () => {
    const fileService = createFileService({
      stat: vi.fn(async () => ({ path: "/library/a.docx", type: "file", size: 3 })),
      readBinaryPreview: vi.fn(async ({ path }) => ({
        path,
        dataBase64: "AQID",
        totalBytes: 3,
      })),
    });
    const service = createMediaPreviewService({ fileService });

    await expect(service.prepareFile({ path: "/library/a.docx" })).resolves.toMatchObject({
      kind: "inline",
      mediaType: "application/octet-stream",
      dataBase64: "AQID",
      size: 3,
    });
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm vitest run packages/services/test/mediaPreviewService.test.ts --project unit`
Expected: FAIL，`prepareFile is not a function`。

- [ ] **Step 3: 实现 `prepareFile`**

在 `IMediaPreviewService` 接口中加入：
```ts
  /** 任意资料库文件的本地 URL 或 inline 读取（Office/PDF/文本也走这里）。 */
  prepareFile(params: { path: string }): Promise<MediaPreviewPreparation>;
```

在 `createMediaPreviewService` 的 return 对象中、`prepare` 之后加入：
```ts
    async prepareFile({ path }) {
      const fileStat = await options.fileService.stat({ path });
      if (fileStat.type !== "file" || typeof fileStat.size !== "number") {
        throw new Error(`Path is not a file: ${path}`);
      }

      if (options.authorizeLocalMediaPreviewPath && options.createLocalMediaPreviewUrl) {
        const canonicalPath = await options.authorizeLocalMediaPreviewPath(path);
        return {
          kind: "local-url",
          mediaType: "application/octet-stream",
          path: canonicalPath,
          size: fileStat.size,
          url: options.createLocalMediaPreviewUrl(canonicalPath),
        };
      }

      const preview = await options.fileService.readBinaryPreview({ path });
      return {
        kind: "inline",
        dataBase64: preview.dataBase64,
        mediaType: "application/octet-stream",
        path,
        size: preview.totalBytes,
      };
    },
```

- [ ] **Step 4: 允许 renderer 通过 fetch 读取 quin-media**

修改 `packages/desktop/src/main/localMediaPreviewProtocol.ts`：

```ts
export function registerLocalMediaPreviewScheme(
  protocol: LocalMediaPreviewSchemeRegistrar,
  additionalSchemes: Array<{ scheme: string; privileges: Record<string, boolean> }> = [],
): void {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: LOCAL_MEDIA_PREVIEW_SCHEME,
      privileges: {
        standard: true,
        secure: true,
        stream: true,
        // 资料库预览需要对 quin-media:// 执行 fetch()（文本 / Office / PDF），
        // 只给 <video>/<img> 用的旧权限不够。
        supportFetchAPI: true,
        corsEnabled: true,
      },
    },
    ...additionalSchemes,
  ]);
}
```

同步修改 `packages/desktop/test/localMediaPreviewProtocol.test.ts` 的期望：

```ts
    expect(protocol.registerSchemesAsPrivileged).toHaveBeenCalledWith([
      {
        scheme: "quin-media",
        privileges: {
          standard: true,
          secure: true,
          stream: true,
          supportFetchAPI: true,
          corsEnabled: true,
        },
      },
    ]);
```

Run: `pnpm vitest run packages/desktop/test/localMediaPreviewProtocol.test.ts --project unit`
Expected: PASS。

- [ ] **Step 5: 运行测试确认通过**

Run: `pnpm vitest run packages/services/test/mediaPreviewService.test.ts --project unit`
Expected: PASS。

---

## Task 5: 资料库视图模型

**Files:**
- Create: `packages/ui/src/library/libraryViewModel.ts`
- Test: `packages/ui/test/libraryViewModel.test.ts`

**Interfaces:**
- Consumes: `LibraryItem`、`LibraryTree`、`LibraryFileCategory`。
- Produces:
  - `formatLibraryBytes(bytes)`
  - `sortLibraryItemsByRecent(items)`
  - `filterLibraryItems(items, { category, favoritesOnly, query })`
  - `sortLibraryItems(items, sort)`
  - `groupLibraryItems(tree, items, folderId)`
  - `countLibraryTreeItems(tree, folderId)`
  - `LibrarySort`, `LibrarySortField`, `LibrarySortOrder`, `LibraryFileGroup`

- [ ] **Step 1: 写失败测试**

```ts
// packages/ui/test/libraryViewModel.test.ts
import { describe, expect, it } from "vitest";
import type { LibraryItem, LibraryTree } from "@quin/services";
import {
  filterLibraryItems,
  formatLibraryBytes,
  groupLibraryItems,
  sortLibraryItems,
} from "@/library/libraryViewModel.js";

function item(overrides: Partial<LibraryItem>): LibraryItem {
  return {
    id: "itm_1",
    parentId: "fld_root",
    name: "a.md",
    ext: "md",
    originalPath: "/tmp/a.md",
    originalFileName: "a.md",
    size: 1024,
    createdAt: 1,
    updatedAt: 1,
    lastOpenedAt: null,
    textBytes: 1,
    textTruncated: false,
    favorite: false,
    ...overrides,
  };
}

const tree: LibraryTree = {
  rootFolderId: "fld_root",
  folders: [
    { id: "fld_a", parentId: "fld_root", name: "A", createdAt: 1, updatedAt: 1 },
  ],
  items: [
    item({ id: "itm_1", name: "b.md", parentId: "fld_root", updatedAt: 2 }),
    item({ id: "itm_2", name: "a.png", ext: "png", parentId: "fld_a", favorite: true, size: 2048 }),
  ],
};

describe("library view model", () => {
  it("formats bytes", () => {
    expect(formatLibraryBytes(512)).toBe("512 B");
    expect(formatLibraryBytes(1536)).toBe("2 KB");
    expect(formatLibraryBytes(2 * 1024 * 1024)).toBe("2.0 MB");
  });

  it("filters by category and favorites", () => {
    expect(filterLibraryItems(tree.items, { category: "image", favoritesOnly: false, query: "" }).map((entry) => entry.id)).toEqual(["itm_2"]);
    expect(filterLibraryItems(tree.items, { category: "all", favoritesOnly: true, query: "" }).map((entry) => entry.id)).toEqual(["itm_2"]);
    expect(filterLibraryItems(tree.items, { category: "all", favoritesOnly: false, query: "b" }).map((entry) => entry.id)).toEqual(["itm_1"]);
  });

  it("sorts by name and updatedAt", () => {
    expect(sortLibraryItems(tree.items, { field: "name", order: "asc" }).map((entry) => entry.name)).toEqual(["a.png", "b.md"]);
    expect(sortLibraryItems(tree.items, { field: "updatedAt", order: "desc" }).map((entry) => entry.name)).toEqual(["b.md", "a.png"]);
  });

  it("groups by folder", () => {
    const groups = groupLibraryItems(tree, tree.items, null);
    expect(groups.map((group) => group.label)).toEqual(["A", "我的资料"]);
    expect(groups[0]?.items.map((entry) => entry.id)).toEqual(["itm_2"]);
    expect(groups[1]?.items.map((entry) => entry.id)).toEqual(["itm_1"]);
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm vitest run packages/ui/test/libraryViewModel.test.ts --project unit`
Expected: FAIL，模块不存在。

- [ ] **Step 3: 实现视图模型**

```ts
// packages/ui/src/library/libraryViewModel.ts
import type { LibraryFolder, LibraryItem, LibraryTree } from "@quin/services";
import { inferLibraryFileCategory, type LibraryFileCategory } from "@/library/libraryFileCategory.js";

export type LibrarySortField = "name" | "type" | "size" | "updatedAt";
export type LibrarySortOrder = "asc" | "desc";
export interface LibrarySort {
  readonly field: LibrarySortField;
  readonly order: LibrarySortOrder;
}

export interface LibraryFileGroup {
  readonly key: string;
  readonly label: string;
  readonly items: readonly LibraryItem[];
}

export function formatLibraryBytes(bytes: number): string {
  if (bytes <= 0) return "0 KB";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function sortLibraryItemsByRecent(items: readonly LibraryItem[]): LibraryItem[] {
  return [...items].sort(
    (left, right) => (right.lastOpenedAt ?? right.updatedAt) - (left.lastOpenedAt ?? left.updatedAt),
  );
}

export function filterLibraryItems(
  items: readonly LibraryItem[],
  options: {
    category: LibraryFileCategory | "all";
    favoritesOnly: boolean;
    query: string;
  },
): LibraryItem[] {
  const query = options.query.trim().toLowerCase();
  return items.filter((item) => {
    if (options.favoritesOnly && !item.favorite) return false;
    if (options.category !== "all" && inferLibraryFileCategory(item.ext) !== options.category) {
      return false;
    }
    if (query && !item.name.toLowerCase().includes(query)) return false;
    return true;
  });
}

export function sortLibraryItems(items: readonly LibraryItem[], sort: LibrarySort): LibraryItem[] {
  const direction = sort.order === "asc" ? 1 : -1;
  return [...items].sort((left, right) => {
    switch (sort.field) {
      case "name":
        return left.name.localeCompare(right.name, "zh-Hans-CN") * direction;
      case "type":
        return inferLibraryFileCategory(left.ext).localeCompare(inferLibraryFileCategory(right.ext)) * direction;
      case "size":
        return (left.size - right.size) * direction;
      case "updatedAt":
        return (left.updatedAt - right.updatedAt) * direction;
    }
  });
}

function findFolder(tree: LibraryTree, folderId: string): LibraryFolder | undefined {
  return tree.folders.find((folder) => folder.id === folderId);
}

export function groupLibraryItems(
  tree: LibraryTree,
  items: readonly LibraryItem[],
  folderId: string | null,
): LibraryFileGroup[] {
  const rootItems: LibraryItem[] = [];
  const groups = new Map<string, LibraryItem[]>();
  for (const item of items) {
    if (!folderId || item.parentId === folderId) {
      const groupKey = folderId ?? item.parentId;
      const list = groups.get(groupKey) ?? [];
      list.push(item);
      groups.set(groupKey, list);
    } else {
      rootItems.push(item);
    }
  }
  const result: LibraryFileGroup[] = [];
  for (const [key, groupItems] of groups) {
    const folder = findFolder(tree, key);
    result.push({
      key,
      label: folder?.name ?? "我的资料",
      items: groupItems,
    });
  }
  if (rootItems.length > 0) {
    result.push({ key: "root", label: "我的资料", items: rootItems });
  }
  return result.sort((left, right) => left.label.localeCompare(right.label, "zh-Hans-CN"));
}

export function countLibraryTreeItems(tree: LibraryTree, folderId: string): number {
  const folderIds = new Set<string>([folderId]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const folder of tree.folders) {
      if (folder.parentId !== null && folderIds.has(folder.parentId) && !folderIds.has(folder.id)) {
        folderIds.add(folder.id);
        grew = true;
      }
    }
  }
  return tree.items.filter((item) => folderIds.has(item.parentId)).length;
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `pnpm vitest run packages/ui/test/libraryViewModel.test.ts --project unit`
Expected: PASS。

---

## Task 6: 内部左栏与工具栏

**Files:**
- Create: `packages/ui/src/library/LibraryNavColumn.tsx`
- Create: `packages/ui/src/library/LibraryToolbar.tsx`
- Test: `packages/ui/test/libraryNavColumn.test.ts`
- Test: `packages/ui/test/libraryToolbar.test.ts`

**Interfaces:**
- Consumes: `LibraryTree`、`LibraryFileTypeFilter`、`LIBRARY_FILE_TYPE_FILTERS`。
- Produces:
  - `LibraryNavColumn({ tree, activeView, activeFolderId, collapsedFolderIds, onSearch, onSelectRecent, onSelectItems, onSelectFolder, onToggleFolder, onCreateFolder })`
  - `LibraryToolbar({ filter, onFilterChange, search, onSearchChange, searchInputRef, favoritesOnly, onFavoritesOnlyChange, onCreateDoc, onCreateCsv, onCreateFolder, onAddLink, onUploadFiles, onUploadFolder })`

- [ ] **Step 1: 写左栏测试**

```tsx
// packages/ui/test/libraryNavColumn.test.ts
// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { LibraryTree } from "@quin/services";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { LibraryNavColumn } from "@/library/LibraryNavColumn.js";

const tree: LibraryTree = {
  rootFolderId: "fld_root",
  folders: [{ id: "fld_a", parentId: "fld_root", name: "项目资料", createdAt: 1, updatedAt: 1 }],
  items: [],
};

function renderNav(overrides: Partial<Parameters<typeof LibraryNavColumn>[0]> = {}) {
  const props = {
    tree,
    activeView: "recent" as const,
    activeFolderId: null,
    collapsedFolderIds: new Set<string>(),
    onSearch: vi.fn(),
    onSelectRecent: vi.fn(),
    onSelectItems: vi.fn(),
    onSelectFolder: vi.fn(),
    onToggleFolder: vi.fn(),
    onCreateFolder: vi.fn(),
    ...overrides,
  };
  render(createElement(QuinIntlProvider, { initialLocale: "zh-CN" }, createElement(LibraryNavColumn, props)));
  return props;
}

afterEach(cleanup);

describe("LibraryNavColumn", () => {
  it("renders WorkBuddy nav sections", () => {
    renderNav();
    expect(screen.getByText("资料库")).toBeTruthy();
    expect(screen.getByText("最近")).toBeTruthy();
    expect(screen.getByText("本地产物")).toBeTruthy();
    expect(screen.getByText("我的资料")).toBeTruthy();
    expect(screen.getByText("团队空间")).toBeTruthy();
  });

  it("forwards nav and folder actions", () => {
    const props = renderNav();
    fireEvent.click(screen.getByText("最近"));
    expect(props.onSelectRecent).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByText("本地产物"));
    expect(props.onSelectItems).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByText("项目资料"));
    expect(props.onSelectFolder).toHaveBeenCalledWith("fld_a");
  });
});
```

- [ ] **Step 2: 写工具栏测试**

```tsx
// packages/ui/test/libraryToolbar.test.ts
// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { LibraryToolbar } from "@/library/LibraryToolbar.js";

afterEach(cleanup);

describe("LibraryToolbar", () => {
  it("forwards search, favorite and creation actions", () => {
    const props = {
      filter: "all" as const,
      onFilterChange: vi.fn(),
      search: "",
      onSearchChange: vi.fn(),
      favoritesOnly: false,
      onFavoritesOnlyChange: vi.fn(),
      onCreateDoc: vi.fn(),
      onCreateCsv: vi.fn(),
      onCreateFolder: vi.fn(),
      onAddLink: vi.fn(),
      onUploadFiles: vi.fn(),
      onUploadFolder: vi.fn(),
    };
    render(createElement(QuinIntlProvider, { initialLocale: "zh-CN" }, createElement(LibraryToolbar, props)));
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "报告" } });
    expect(props.onSearchChange).toHaveBeenCalledWith("报告");
    fireEvent.click(screen.getByLabelText("我的收藏"));
    expect(props.onFavoritesOnlyChange).toHaveBeenCalledWith(true);
    fireEvent.click(screen.getByRole("button", { name: "新建" }));
    fireEvent.click(screen.getByText("新建文档 (.md)"));
    expect(props.onCreateDoc).toHaveBeenCalledOnce();
  });
});
```

- [ ] **Step 3: 运行测试确认失败**

Run: `pnpm vitest run packages/ui/test/libraryNavColumn.test.ts packages/ui/test/libraryToolbar.test.ts --project unit`
Expected: FAIL，组件不存在。

- [ ] **Step 4: 实现左栏**

```tsx
// packages/ui/src/library/LibraryNavColumn.tsx
import type { ReactNode } from "react";
import {
  ChevronDownIcon,
  ChevronRightIcon,
  Clock3Icon,
  FolderIcon,
  FolderOpenIcon,
  FolderPlusIcon,
  SearchIcon,
  UsersIcon,
} from "lucide-react";
import type { LibraryFolder, LibraryTree } from "@quin/services";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { cn } from "@/components/lib/utils.js";

export type LibraryNavView = "recent" | "items";

export interface LibraryNavColumnProps {
  tree: LibraryTree | null;
  activeView: LibraryNavView;
  activeFolderId: string | null;
  collapsedFolderIds: ReadonlySet<string>;
  onSearch(): void;
  onSelectRecent(): void;
  onSelectItems(): void;
  onSelectFolder(folderId: string): void;
  onToggleFolder(folderId: string): void;
  onCreateFolder(parentId: string): void;
}

function NavRow({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: ReactNode;
  label: string;
  onClick(): void;
}) {
  return (
    <button
      type="button"
      className={cn(
        "flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-ui-base transition-colors",
        active
          ? "bg-selected font-medium text-foreground"
          : "text-foreground-subtle hover:bg-surface-hover hover:text-foreground",
      )}
      onClick={onClick}
    >
      {icon}
      <span className="min-w-0 truncate">{label}</span>
    </button>
  );
}

export function LibraryNavColumn({
  tree,
  activeView,
  activeFolderId,
  collapsedFolderIds,
  onSearch,
  onSelectRecent,
  onSelectItems,
  onSelectFolder,
  onToggleFolder,
  onCreateFolder,
}: LibraryNavColumnProps) {
  const { intl } = useQuinIntl();
  const rootFolderId = tree?.rootFolderId ?? null;

  const renderFolder = (folder: LibraryFolder, depth: number): ReactNode => {
    const collapsed = collapsedFolderIds.has(folder.id);
    const children = tree?.folders.filter((candidate) => candidate.parentId === folder.id) ?? [];
    const itemCount = tree?.items.filter((item) => item.parentId === folder.id).length ?? 0;
    return (
      <div key={folder.id}>
        <div
          className="group flex h-8 items-center gap-1 rounded-lg pr-1 hover:bg-surface-hover"
          style={{ paddingLeft: `${depth * 14 + 8}px` }}
        >
          {children.length > 0 ? (
            <button
              type="button"
              aria-label={collapsed ? "展开文件夹" : "收起文件夹"}
              className="grid size-5 shrink-0 place-items-center text-foreground-subtle"
              onClick={() => onToggleFolder(folder.id)}
            >
              {collapsed ? <ChevronRightIcon className="size-3.5" /> : <ChevronDownIcon className="size-3.5" />}
            </button>
          ) : (
            <span className="size-5 shrink-0" />
          )}
          <button
            type="button"
            className={cn(
              "flex min-w-0 flex-1 items-center gap-2 text-left text-ui-base",
              activeFolderId === folder.id ? "text-foreground" : "text-foreground-subtle hover:text-foreground",
            )}
            onClick={() => onSelectFolder(folder.id)}
          >
            <FolderIcon className="size-4 shrink-0 text-[var(--color-icon-blue)]" />
            <span className="min-w-0 truncate">{folder.name}</span>
            <span className="ms-auto text-ui-xs text-foreground-subtlest">{itemCount || ""}</span>
          </button>
          <button
            type="button"
            aria-label={intl.formatMessage({ id: "library.menu.newSubfolder" })}
            className="grid size-5 shrink-0 place-items-center rounded text-foreground-subtlest opacity-0 hover:bg-surface-hover hover:text-foreground group-hover:opacity-100"
            onClick={() => onCreateFolder(folder.id)}
          >
            <FolderPlusIcon className="size-3.5" />
          </button>
        </div>
        {!collapsed ? children.map((child) => renderFolder(child, depth + 1)) : null}
      </div>
    );
  };

  const rootFolders = tree?.folders.filter((folder) => folder.parentId === rootFolderId) ?? [];

  return (
    <nav className="flex h-full min-h-0 w-[264px] shrink-0 flex-col border-r border-border bg-workspace-surface">
      <div className="shrink-0 px-4 pt-4 pb-3">
        <h1 className="text-ui-lg font-semibold text-foreground">
          {intl.formatMessage({ id: "library.title" })}
        </h1>
      </div>

      <div className="shrink-0 px-3">
        <NavRow
          active={false}
          icon={<SearchIcon className="size-4 shrink-0" />}
          label={intl.formatMessage({ id: "library.nav.search" })}
          onClick={onSearch}
        />
        <NavRow
          active={activeView === "recent" && activeFolderId === null}
          icon={<Clock3Icon className="size-4 shrink-0" />}
          label={intl.formatMessage({ id: "library.nav.recent" })}
          onClick={onSelectRecent}
        />
        <NavRow
          active={activeView === "items" && activeFolderId === null}
          icon={<FolderOpenIcon className="size-4 shrink-0" />}
          label={intl.formatMessage({ id: "library.nav.localArtifacts" })}
          onClick={onSelectItems}
        />
      </div>

      <div className="mt-4 flex shrink-0 items-center justify-between px-4 pb-1">
        <span className="text-ui-sm font-medium text-foreground-subtle">
          {intl.formatMessage({ id: "library.section.myFiles" })}
        </span>
        <button
          type="button"
          aria-label={intl.formatMessage({ id: "library.newFolder" })}
          className="grid size-5 place-items-center rounded text-foreground-subtle hover:bg-surface-hover hover:text-foreground"
          onClick={() => rootFolderId && onCreateFolder(rootFolderId)}
        >
          <FolderPlusIcon className="size-3.5" />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {rootFolders.map((folder) => renderFolder(folder, 0))}
        {rootFolders.length === 0 ? (
          <p className="px-3 py-2 text-ui-sm text-foreground-subtlest">
            {intl.formatMessage({ id: "library.empty.folders" })}
          </p>
        ) : null}
      </div>

      <div className="shrink-0 border-t border-border px-4 py-3">
        <div className="flex items-center gap-2 text-ui-sm font-medium text-foreground-subtle">
          <UsersIcon className="size-4" />
          {intl.formatMessage({ id: "library.section.teamSpace" })}
        </div>
        <p className="mt-1 ps-6 text-ui-xs text-foreground-subtlest">
          {intl.formatMessage({ id: "library.teamSpace.unavailable" })}
        </p>
      </div>
    </nav>
  );
}
```

- [ ] **Step 5: 实现工具栏**

```tsx
// packages/ui/src/library/LibraryToolbar.tsx
import type { RefObject } from "react";
import {
  CheckIcon,
  ChevronDownIcon,
  FilterIcon,
  FolderPlusIcon,
  Link2Icon,
  PlusIcon,
  SearchIcon,
  TableIcon,
  UploadIcon,
  FilePlusIcon,
} from "lucide-react";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { Button } from "@/components/ui/button.js";
import { Checkbox } from "@/components/ui/checkbox.js";
import { Input } from "@/components/ui/input.js";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.js";
import {
  LIBRARY_FILE_TYPE_FILTERS,
  type LibraryFileTypeFilter,
} from "@/library/libraryFileCategory.js";

export interface LibraryToolbarProps {
  filter: LibraryFileTypeFilter;
  onFilterChange(value: LibraryFileTypeFilter): void;
  search: string;
  onSearchChange(value: string): void;
  searchInputRef?: RefObject<HTMLInputElement | null>;
  favoritesOnly: boolean;
  onFavoritesOnlyChange(value: boolean): void;
  onCreateDoc(): void;
  onCreateCsv(): void;
  onCreateFolder(): void;
  onAddLink(): void;
  onUploadFiles(): void;
  onUploadFolder(): void;
}

export function LibraryToolbar({
  filter,
  onFilterChange,
  search,
  onSearchChange,
  searchInputRef,
  favoritesOnly,
  onFavoritesOnlyChange,
  onCreateDoc,
  onCreateCsv,
  onCreateFolder,
  onAddLink,
  onUploadFiles,
  onUploadFolder,
}: LibraryToolbarProps) {
  const { intl } = useQuinIntl();
  const activeFilter = LIBRARY_FILE_TYPE_FILTERS.find((item) => item.value === filter) ?? LIBRARY_FILE_TYPE_FILTERS[0]!;

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border px-4 py-2.5">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="outline" size="sm" className="gap-1.5">
            <FilterIcon className="size-3.5" />
            {intl.formatMessage({ id: activeFilter.labelId })}
            <ChevronDownIcon className="size-3" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          {LIBRARY_FILE_TYPE_FILTERS.map((item) => (
            <DropdownMenuItem key={item.value} onSelect={() => onFilterChange(item.value)}>
              <span className="flex-1">{intl.formatMessage({ id: item.labelId })}</span>
              {filter === item.value ? <CheckIcon className="size-3.5" /> : null}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <div className="relative min-w-48 flex-1">
        <SearchIcon className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-foreground-subtlest" />
        <Input
          ref={searchInputRef}
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder={intl.formatMessage({ id: "library.search.placeholder" })}
          className="h-7 ps-8"
        />
      </div>

      <label className="flex shrink-0 items-center gap-1.5 text-ui-sm text-foreground-subtle">
        <Checkbox
          checked={favoritesOnly}
          onCheckedChange={(value) => onFavoritesOnlyChange(value === true)}
          aria-label={intl.formatMessage({ id: "library.favorites" })}
        />
        {intl.formatMessage({ id: "library.favorites" })}
      </label>

      <div className="ms-auto flex shrink-0 items-center gap-1.5">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="outline" size="sm" className="gap-1.5">
              <PlusIcon className="size-3.5" />
              {intl.formatMessage({ id: "library.createMenu" })}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={onCreateDoc}>
              <FilePlusIcon className="size-3.5" />
              {intl.formatMessage({ id: "library.create.doc" })}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onCreateCsv}>
              <TableIcon className="size-3.5" />
              {intl.formatMessage({ id: "library.create.csv" })}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={onCreateFolder}>
              <FolderPlusIcon className="size-3.5" />
              {intl.formatMessage({ id: "library.newFolder" })}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onAddLink}>
              <Link2Icon className="size-3.5" />
              {intl.formatMessage({ id: "library.addLink" })}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" size="sm" className="gap-1.5">
              <UploadIcon className="size-3.5" />
              {intl.formatMessage({ id: "library.uploadAndImport" })}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={onUploadFiles}>
              {intl.formatMessage({ id: "library.upload.files" })}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onUploadFolder}>
              {intl.formatMessage({ id: "library.upload.folder" })}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
```

- [ ] **Step 6: 运行测试确认通过**

Run: `pnpm vitest run packages/ui/test/libraryNavColumn.test.ts packages/ui/test/libraryToolbar.test.ts --project unit`
Expected: PASS。

---

## Task 7: 文件列表、行与多选操作栏

**Files:**
- Create: `packages/ui/src/library/LibraryFileRow.tsx`
- Create: `packages/ui/src/library/LibraryFileList.tsx`
- Create: `packages/ui/src/library/LibrarySelectionBar.tsx`
- Test: `packages/ui/test/libraryFileList.test.ts`

**Interfaces:**
- Consumes: `LibraryItem`、`LibraryFileGroup`、`LibrarySort`、`LibraryFileIcon`、`formatLibraryBytes`。
- Produces:
  - `LibraryFileList({ groups, selectedIds, sort, onSortChange, onOpenItem, onToggleSelect, onOpenFolder, onAction, folderOptions, renamingId, renameValue, onRenameChange, onRenameCommit, onRenameCancel })`
  - `LibrarySelectionBar({ count, onMove, onDelete, onAddToTask, onClear })`

- [ ] **Step 1: 写失败测试**

```tsx
// packages/ui/test/libraryFileList.test.ts
// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { LibraryItem } from "@quin/services";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { LibraryFileList } from "@/library/LibraryFileList.js";

const item: LibraryItem = {
  id: "itm_1",
  parentId: "fld_root",
  name: "报告.md",
  ext: "md",
  originalPath: "/tmp/report.md",
  originalFileName: "报告.md",
  size: 1024,
  createdAt: 1,
  updatedAt: 2,
  lastOpenedAt: null,
  textBytes: 10,
  textTruncated: false,
  favorite: false,
};

afterEach(cleanup);

describe("LibraryFileList", () => {
  it("renders groups and opens a file", () => {
    const onOpenItem = vi.fn();
    const onSortChange = vi.fn();
    render(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(LibraryFileList, {
          groups: [{ key: "root", label: "我的资料", items: [item] }],
          selectedIds: new Set<string>(),
          sort: { field: "updatedAt", order: "desc" },
          onSortChange,
          onOpenItem,
          onToggleSelect: vi.fn(),
          onOpenFolder: vi.fn(),
          onAction: vi.fn(),
          folderOptions: [],
          renamingId: null,
          renameValue: "",
          onRenameChange: vi.fn(),
          onRenameCommit: vi.fn(),
          onRenameCancel: vi.fn(),
        }),
      ),
    );
    expect(screen.getByText("我的资料")).toBeTruthy();
    fireEvent.click(screen.getByText("报告.md"));
    expect(onOpenItem).toHaveBeenCalledWith(item);
    fireEvent.click(screen.getByText("名称"));
    expect(onSortChange).toHaveBeenCalledWith("name");
  });

  it("selects a row", () => {
    const onToggleSelect = vi.fn();
    render(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(LibraryFileList, {
          groups: [{ key: "root", label: "我的资料", items: [item] }],
          selectedIds: new Set<string>(),
          sort: { field: "updatedAt", order: "desc" },
          onSortChange: vi.fn(),
          onOpenItem: vi.fn(),
          onToggleSelect,
          onOpenFolder: vi.fn(),
          onAction: vi.fn(),
          folderOptions: [],
          renamingId: null,
          renameValue: "",
          onRenameChange: vi.fn(),
          onRenameCommit: vi.fn(),
          onRenameCancel: vi.fn(),
        }),
      ),
    );
    fireEvent.click(screen.getAllByRole("checkbox")[0]!);
    expect(onToggleSelect).toHaveBeenCalledWith("itm_1");
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm vitest run packages/ui/test/libraryFileList.test.ts --project unit`
Expected: FAIL，组件不存在。

- [ ] **Step 3: 实现行组件**

```tsx
// packages/ui/src/library/LibraryFileRow.tsx
import { ChevronDownIcon, ChevronRightIcon, MoreHorizontalIcon } from "lucide-react";
import type { LibraryFolder, LibraryItem } from "@quin/services";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { Checkbox } from "@/components/ui/checkbox.js";
import { Input } from "@/components/ui/input.js";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.js";
import { LibraryFileIcon } from "@/library/preview/libraryFileIcon.js";
import { inferLibraryFileCategory } from "@/library/libraryFileCategory.js";
import { formatLibraryBytes } from "@/library/libraryViewModel.js";

export type LibraryFileRowAction =
  | "preview"
  | "rename"
  | "move"
  | "delete"
  | "addToTask"
  | "openExternal"
  | "copyLink"
  | "newSubfolder";

export interface LibraryFileRowProps {
  item: LibraryItem;
  selected: boolean;
  folderOptions: ReadonlyArray<{ id: string; label: string; depth: number }>;
  isRenaming: boolean;
  renameValue: string;
  onRenameChange(value: string): void;
  onRenameCommit(): void;
  onRenameCancel(): void;
  onToggleSelect(): void;
  onOpen(): void;
  onAction(action: LibraryFileRowAction, targetFolderId?: string): void;
}

export function LibraryFileRow({
  item,
  selected,
  folderOptions,
  isRenaming,
  renameValue,
  onRenameChange,
  onRenameCommit,
  onRenameCancel,
  onToggleSelect,
  onOpen,
  onAction,
}: LibraryFileRowProps) {
  const { intl } = useQuinIntl();
  return (
    <div className="group flex h-9 items-center gap-2 border-b border-border/60 px-4 hover:bg-surface-hover">
      <Checkbox checked={selected} onCheckedChange={onToggleSelect} aria-label={item.name} />
      <LibraryFileIcon fileName={item.name} size={16} />
      {isRenaming ? (
        <Input
          autoFocus
          value={renameValue}
          onChange={(event) => onRenameChange(event.target.value)}
          onBlur={onRenameCommit}
          onKeyDown={(event) => {
            if (event.key === "Enter") onRenameCommit();
            if (event.key === "Escape") onRenameCancel();
          }}
          className="h-6 max-w-64"
        />
      ) : (
        <button type="button" className="min-w-0 flex-1 truncate text-left text-ui-base text-foreground" onClick={onOpen}>
          {item.name}
        </button>
      )}
      <span className="w-20 shrink-0 truncate text-ui-sm text-foreground-subtle">
        {intl.formatMessage({ id: `library.fileType.${inferLibraryFileCategory(item.ext)}` })}
      </span>
      <span className="w-16 shrink-0 text-end text-ui-sm text-foreground-subtle">本机</span>
      <span className="w-24 shrink-0 text-end text-ui-sm text-foreground-subtle">
        {new Date(item.updatedAt).toLocaleDateString()}
      </span>
      <span className="w-16 shrink-0 text-end text-ui-sm text-foreground-subtle">
        {formatLibraryBytes(item.size)}
      </span>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={intl.formatMessage({ id: "library.entryMenu" })}
            className="grid size-7 shrink-0 place-items-center rounded text-foreground-subtle opacity-0 hover:bg-surface-hover group-hover:opacity-100"
          >
            <MoreHorizontalIcon className="size-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => onAction("preview")}>
            {intl.formatMessage({ id: "library.menu.preview" })}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onAction("addToTask")}>
            {intl.formatMessage({ id: "library.addToTask" })}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onAction("copyLink")}>
            {intl.formatMessage({ id: "library.preview.copyLink" })}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onAction("openExternal")}>
            {intl.formatMessage({ id: "library.preview.openExternal" })}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => onAction("rename")}>
            {intl.formatMessage({ id: "library.menu.rename" })}
          </DropdownMenuItem>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>{intl.formatMessage({ id: "library.menu.moveTo" })}</DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              {folderOptions.map((folder) => (
                <DropdownMenuItem key={folder.id} onSelect={() => onAction("move", folder.id)}>
                  {folder.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => onAction("delete")}>
            {intl.formatMessage({ id: "library.menu.delete" })}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export function LibraryFolderRow({
  folder,
  count,
  onOpen,
  onToggleCollapse,
  collapsed,
}: {
  folder: LibraryFolder;
  count: number;
  collapsed: boolean;
  onOpen(): void;
  onToggleCollapse(): void;
}) {
  return (
    <div className="flex h-9 items-center gap-2 border-b border-border/60 px-4 text-ui-base text-foreground hover:bg-surface-hover">
      <button type="button" className="grid size-5 place-items-center" onClick={onToggleCollapse}>
        {collapsed ? <ChevronRightIcon className="size-3.5" /> : <ChevronDownIcon className="size-3.5" />}
      </button>
      <LibraryFileIcon fileName={folder.name} isFolder size={16} />
      <button type="button" className="min-w-0 flex-1 truncate text-left" onClick={onOpen}>
        {folder.name}
      </button>
      <span className="text-ui-sm text-foreground-subtlest">{count}</span>
    </div>
  );
}
```

- [ ] **Step 4: 实现列表与多选栏**

```tsx
// packages/ui/src/library/LibraryFileList.tsx
import type {
  LibrarySort,
  LibrarySortField,
  LibraryFileGroup,
} from "@/library/libraryViewModel.js";
import type { LibraryItem } from "@quin/services";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import {
  LibraryFileRow,
  type LibraryFileRowAction,
} from "@/library/LibraryFileRow.js";

export interface LibraryFileListProps {
  groups: readonly LibraryFileGroup[];
  selectedIds: ReadonlySet<string>;
  sort: LibrarySort;
  onSortChange(field: LibrarySortField): void;
  onOpenItem(item: LibraryItem): void;
  onToggleSelect(itemId: string): void;
  onOpenFolder(folderId: string): void;
  onAction(item: LibraryItem, action: LibraryFileRowAction, targetFolderId?: string): void;
  folderOptions: ReadonlyArray<{ id: string; label: string; depth: number }>;
  renamingId: string | null;
  renameValue: string;
  onRenameChange(value: string): void;
  onRenameCommit(): void;
  onRenameCancel(): void;
}

function SortHeader({
  label,
  field,
  sort,
  onSortChange,
}: {
  label: string;
  field: LibrarySortField;
  sort: LibrarySort;
  onSortChange(field: LibrarySortField): void;
}) {
  const active = sort.field === field;
  return (
    <button
      type="button"
      className="flex items-center gap-1 text-ui-sm font-medium text-foreground-subtle hover:text-foreground"
      onClick={() => onSortChange(field)}
    >
      {label}
      {active ? (sort.order === "asc" ? "▲" : "▼") : null}
    </button>
  );
}

export function LibraryFileList({
  groups,
  selectedIds,
  sort,
  onSortChange,
  onOpenItem,
  onToggleSelect,
  onOpenFolder,
  onAction,
  folderOptions,
  renamingId,
  renameValue,
  onRenameChange,
  onRenameCommit,
  onRenameCancel,
}: LibraryFileListProps) {
  const { intl } = useQuinIntl();
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="sticky top-0 z-10 flex h-9 items-center gap-2 border-b border-border bg-background px-4">
        <span className="size-4 shrink-0" />
        <span className="min-w-0 flex-1">
          <SortHeader label={intl.formatMessage({ id: "library.col.name" })} field="name" sort={sort} onSortChange={onSortChange} />
        </span>
        <span className="w-20 shrink-0">
          <SortHeader label={intl.formatMessage({ id: "library.col.type" })} field="type" sort={sort} onSortChange={onSortChange} />
        </span>
        <span className="w-16 shrink-0 text-end text-ui-sm text-foreground-subtlest">
          {intl.formatMessage({ id: "library.col.author" })}
        </span>
        <span className="w-24 shrink-0 text-end">
          <SortHeader label={intl.formatMessage({ id: "library.col.updated" })} field="updatedAt" sort={sort} onSortChange={onSortChange} />
        </span>
        <span className="w-16 shrink-0 text-end">
          <SortHeader label={intl.formatMessage({ id: "library.col.size" })} field="size" sort={sort} onSortChange={onSortChange} />
        </span>
        <span className="size-7 shrink-0" />
      </div>
      {groups.map((group) => (
        <section key={group.key}>
          <div className="flex h-9 items-center gap-2 bg-surface/60 px-4 text-ui-sm font-medium text-foreground-subtle">
            <button type="button" className="min-w-0 flex-1 text-left" onClick={() => onOpenFolder(group.key)}>
              {group.label}
            </button>
            <span>{group.items.length}</span>
          </div>
          {group.items.map((item) => (
            <LibraryFileRow
              key={item.id}
              item={item}
              selected={selectedIds.has(item.id)}
              folderOptions={folderOptions}
              isRenaming={renamingId === item.id}
              renameValue={renameValue}
              onRenameChange={onRenameChange}
              onRenameCommit={onRenameCommit}
              onRenameCancel={onRenameCancel}
              onToggleSelect={() => onToggleSelect(item.id)}
              onOpen={() => onOpenItem(item)}
              onAction={(action, targetFolderId) => onAction(item, action, targetFolderId)}
            />
          ))}
        </section>
      ))}
      {groups.length === 0 ? (
        <p className="px-4 py-8 text-center text-ui-sm text-foreground-subtle">
          {intl.formatMessage({ id: "library.empty.search" })}
        </p>
      ) : null}
    </div>
  );
}
```

```tsx
// packages/ui/src/library/LibrarySelectionBar.tsx
import { Trash2Icon, MoveIcon, ListPlusIcon, XIcon } from "lucide-react";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { Button } from "@/components/ui/button.js";

export function LibrarySelectionBar({
  count,
  onMove,
  onDelete,
  onAddToTask,
  onClear,
}: {
  count: number;
  onMove(): void;
  onDelete(): void;
  onAddToTask(): void;
  onClear(): void;
}) {
  const { intl } = useQuinIntl();
  if (count === 0) return null;
  return (
    <div className="flex shrink-0 items-center gap-2 border-t border-border bg-surface px-4 py-2">
      <span className="text-ui-sm text-foreground-subtle">
        {intl.formatMessage({ id: "library.selection.count" }, { count: String(count) })}
      </span>
      <Button type="button" variant="ghost" size="sm" onClick={onMove}>
        <MoveIcon className="size-3.5" />
        {intl.formatMessage({ id: "library.menu.moveTo" })}
      </Button>
      <Button type="button" variant="ghost" size="sm" onClick={onAddToTask}>
        <ListPlusIcon className="size-3.5" />
        {intl.formatMessage({ id: "library.addToTask" })}
      </Button>
      <Button type="button" variant="ghost" size="sm" onClick={onDelete}>
        <Trash2Icon className="size-3.5" />
        {intl.formatMessage({ id: "library.menu.delete" })}
      </Button>
      <Button type="button" variant="ghost" size="icon-sm" className="ms-auto" onClick={onClear}>
        <XIcon className="size-3.5" />
      </Button>
    </div>
  );
}
```

- [ ] **Step 5: 运行测试确认通过**

Run: `pnpm vitest run packages/ui/test/libraryFileList.test.ts --project unit`
Expected: PASS。

---

## Task 8: 资料库主视图与命令集

**Files:**
- Create: `packages/ui/src/library/useLibraryCommands.ts`
- Rewrite: `packages/ui/src/library/LibraryMainView.tsx`
- Test: `packages/ui/test/libraryMainView.test.ts`

**Interfaces:**
- Consumes: Task 5–7、`useLibraryService`、`usePlatform`、`useConfirmDialog`、`LibraryAddLinkDialog`。
- Produces: `LibraryMainView({ enabled, onOpenCodeViewer? })`。

- [ ] **Step 1: 写主视图测试**

```tsx
// packages/ui/test/libraryMainView.test.ts
// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import type { LibraryTree } from "@quin/services";

const { tree } = vi.hoisted((): { tree: LibraryTree } => ({
  tree: {
    rootFolderId: "fld_root",
    folders: [],
    items: [
      {
        id: "itm_1",
        parentId: "fld_root",
        name: "报告.md",
        ext: "md",
        originalPath: "/tmp/report.md",
        originalFileName: "报告.md",
        size: 100,
        createdAt: 1,
        updatedAt: 2,
        lastOpenedAt: null,
        textBytes: 10,
        textTruncated: false,
        favorite: false,
      },
    ],
  },
}));

vi.mock("@/hooks/useLibraryService.js", () => ({
  useLibraryService: () => ({
    getTree: vi.fn(async () => tree),
    recordOpened: vi.fn(async () => undefined),
    searchLibrary: vi.fn(async () => []),
    updateEntry: vi.fn(async () => undefined),
    deleteEntry: vi.fn(async () => undefined),
    createTextItem: vi.fn(async () => tree.items[0]),
    importFromPaths: vi.fn(async () => ({ items: [], failures: [] })),
    createFolder: vi.fn(async () => ({ id: "fld_new", parentId: "fld_root", name: "新", createdAt: 1, updatedAt: 1 })),
    readItemAsset: vi.fn(),
    writeItemAsset: vi.fn(),
    readItemText: vi.fn(async () => ({ text: "", truncated: false })),
    writeItemText: vi.fn(async () => tree.items[0]),
    snapshotRevision: vi.fn(async () => ({ revisionId: "rev", text: "" })),
  }),
}));

vi.mock("@/hooks/usePlatform.js", () => ({
  usePlatform: () => ({
    selectFiles: vi.fn(async () => []),
    selectDirectory: vi.fn(async () => null),
    openExternal: vi.fn(),
    writeClipboardText: vi.fn(async () => true),
  }),
}));

vi.mock("@/hooks/useConfirmDialog.js", () => ({
  useConfirmDialog: () => vi.fn(async () => true),
}));

vi.mock("@/library/LibraryPreviewPane.js", () => ({
  LibraryPreviewPane: ({ item }: { item: { name: string } }) => `preview:${item.name}`,
}));

import { LibraryMainView } from "@/library/LibraryMainView.js";

afterEach(cleanup);

describe("LibraryMainView", () => {
  it("shows the list and opens a preview", async () => {
    render(createElement(QuinIntlProvider, { initialLocale: "zh-CN" }, createElement(LibraryMainView, { enabled: true })));
    expect(await screen.findByText("报告.md")).toBeTruthy();
    fireEvent.click(screen.getByText("报告.md"));
    expect(await screen.findByText("preview:报告.md")).toBeTruthy();
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm vitest run packages/ui/test/libraryMainView.test.ts --project unit`
Expected: FAIL，新主视图未实现。

- [ ] **Step 3: 实现命令集**

```ts
// packages/ui/src/library/useLibraryCommands.ts
import { useCallback } from "react";
import type { ILibraryService, LibraryEntry, LibraryItem, LibraryTree } from "@quin/services";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { useConfirmDialog } from "@/hooks/useConfirmDialog.js";
import { toast } from "@/components/ui/toast.js";
import { logger } from "@/logger.js";
import { dispatchLibraryAddToTask } from "@/library/libraryTaskBridge.js";
import { countLibraryTreeItems } from "@/library/libraryViewModel.js";

export interface LibraryCommandsOptions {
  library: ILibraryService | null;
  tree: LibraryTree | null;
  refresh: () => Promise<void>;
  openPreview: (item: LibraryItem) => void;
  closePreview: () => void;
}

export function useLibraryCommands({
  library,
  tree,
  refresh,
  openPreview,
  closePreview,
}: LibraryCommandsOptions) {
  const { intl } = useQuinIntl();
  const confirm = useConfirmDialog();

  const handleDelete = useCallback(
    async (entry: LibraryEntry) => {
      const confirmed = await confirm({
        title: intl.formatMessage({ id: "library.deleteConfirm.title" }),
        description: intl.formatMessage({ id: "library.deleteConfirm.description" }, { name: entry.name }),
        confirmLabel: intl.formatMessage({ id: "library.deleteConfirm.confirm" }),
        cancelLabel: intl.formatMessage({ id: "library.deleteConfirm.cancel" }),
      });
      if (!confirmed) return;
      if (!library) return;
      try {
        await library.deleteEntry({ entryId: entry.id });
        closePreview();
        await refresh();
      } catch (error) {
        logger.warn("[Library] 删除失败", error);
      }
    },
    [closePreview, confirm, intl, library, refresh],
  );

  const handleRename = useCallback(
    async (entryId: string, name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      if (!library) return;
      try {
        await library.updateEntry({ entryId, name: trimmed });
        await refresh();
      } catch (error) {
        logger.warn("[Library] 重命名失败", error);
      }
    },
    [library, refresh],
  );

  const handleMove = useCallback(
    async (entryId: string, newParentId: string) => {
      if (!library) return;
      try {
        await library.updateEntry({ entryId, newParentId });
        await refresh();
      } catch (error) {
        logger.warn("[Library] 移动失败", error);
      }
    },
    [library, refresh],
  );

  const handleToggleFavorite = useCallback(
    async (item: LibraryItem) => {
      if (!library) return;
      try {
        await library.updateEntry({ entryId: item.id, favorite: !item.favorite });
        await refresh();
      } catch (error) {
        logger.warn("[Library] 收藏失败", error);
      }
    },
    [library, refresh],
  );

  const handleAddToTask = useCallback(
    (entry: LibraryEntry) => {
      if (!tree) return;
      if (entry.kind === "item" && entry.textBytes === 0) {
        toast(intl.formatMessage({ id: "library.addToTask.emptyHint" }));
        return;
      }
      if (entry.kind === "folder" && countLibraryTreeItems(tree, entry.id) === 0) {
        toast(intl.formatMessage({ id: "library.addToTask.emptyHint" }));
        return;
      }
      if (dispatchLibraryAddToTask({ entryId: entry.id, kind: entry.kind, name: entry.name })) {
        toast(intl.formatMessage({ id: "library.addToTask.started" }));
      }
    },
    [intl, tree],
  );

  const handleCreateDoc = useCallback(
    async (parentId: string) => {
      if (!library) return;
      const item = await library.createTextItem({
        parentId,
        name: intl.formatMessage({ id: "library.create.docDefault" }),
        ext: "md",
        content: "",
      });
      await refresh();
      openPreview(item);
    },
    [intl, library, openPreview, refresh],
  );

  const handleCreateCsv = useCallback(
    async (parentId: string) => {
      if (!library) return;
      const item = await library.createTextItem({
        parentId,
        name: intl.formatMessage({ id: "library.create.csvDefault" }),
        ext: "csv",
        content: "",
      });
      await refresh();
      openPreview(item);
    },
    [intl, library, openPreview, refresh],
  );

  const handleCreateFolder = useCallback(
    async (parentId: string) => {
      if (!library) return;
      await library.createFolder({
        parentId,
        name: intl.formatMessage({ id: "library.newFolderDefault" }),
      });
      await refresh();
    },
    [intl, library, refresh],
  );

  const handleConfirmAddLink = useCallback(
    async (parentId: string, input: { url: string; title: string | null }) => {
      if (!library) return;
      let host = input.url;
      try {
        host = new URL(input.url).hostname;
      } catch {
        // URL 校验由弹窗负责；兜底用原文当标题。
      }
      const name = input.title ?? host;
      await library.createTextItem({
        parentId,
        name: `${name}.md`,
        ext: "md",
        content: [`# ${name}`, "", input.url].join("\n"),
      });
      await refresh();
    },
    [library, refresh],
  );

  return {
    handleDelete,
    handleRename,
    handleMove,
    handleToggleFavorite,
    handleAddToTask,
    handleCreateDoc,
    handleCreateCsv,
    handleCreateFolder,
    handleConfirmAddLink,
  };
}
```

- [ ] **Step 4: 实现主视图**

```tsx
// packages/ui/src/library/LibraryMainView.tsx
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { LibraryItem, LibraryTree } from "@quin/services";
import { useLibraryService } from "@/hooks/useLibraryService.js";
import { usePlatform } from "@/hooks/usePlatform.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";
import { toast } from "@/components/ui/toast.js";
import { LibraryAddLinkDialog } from "@/library/LibraryAddLinkDialog.js";
import { LibraryFileList } from "@/library/LibraryFileList.js";
import { LibraryNavColumn, type LibraryNavView } from "@/library/LibraryNavColumn.js";
import { LibraryPreviewPane } from "@/library/LibraryPreviewPane.js";
import { LibrarySelectionBar } from "@/library/LibrarySelectionBar.js";
import { LibraryToolbar } from "@/library/LibraryToolbar.js";
import type { LibraryFileRowAction } from "@/library/LibraryFileRow.js";
import type { LibraryFileTypeFilter } from "@/library/libraryFileCategory.js";
import {
  filterLibraryItems,
  groupLibraryItems,
  sortLibraryItems,
  sortLibraryItemsByRecent,
  type LibrarySort,
  type LibrarySortField,
} from "@/library/libraryViewModel.js";
import { useLibraryCommands } from "@/library/useLibraryCommands.js";

export interface LibraryMainViewProps {
  enabled: boolean;
  onOpenCodeViewer?: (target: { readonly kind: "pdf" | "pptx" | "file"; readonly path: string }) => void;
}

export function LibraryMainView({ enabled, onOpenCodeViewer }: LibraryMainViewProps) {
  const { intl } = useQuinIntl();
  const platform = usePlatform();
  const library = useLibraryService();
  const [tree, setTree] = useState<LibraryTree | null>(null);
  const [view, setView] = useState<LibraryNavView>("recent");
  const [folderId, setFolderId] = useState<string | null>(null);
  const [collapsedFolderIds, setCollapsedFolderIds] = useState<ReadonlySet<string>>(new Set());
  const [filter, setFilter] = useState<LibraryFileTypeFilter>("all");
  const [search, setSearch] = useState("");
  const [searchHits, setSearchHits] = useState<readonly LibraryItem[] | null>(null);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sort, setSort] = useState<LibrarySort>({ field: "updatedAt", order: "desc" });
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());
  const [previewItem, setPreviewItem] = useState<LibraryItem | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [addLinkOpen, setAddLinkOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const mountedRef = useRef(true);

  const refresh = useCallback(async () => {
    if (!library) return;
    try {
      const next = await library.getTree();
      if (mountedRef.current) setTree(next);
    } catch (error) {
      logger.warn("[LibraryMainView] 读取目录树失败", error);
    }
  }, [library]);

  useEffect(() => {
    mountedRef.current = true;
    if (enabled) void refresh();
    return () => {
      mountedRef.current = false;
    };
  }, [enabled, refresh]);

  useEffect(() => {
    const query = search.trim();
    if (!query) {
      setSearchHits(null);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      void library
        ?.searchLibrary({ query })
        .then((hits) => {
          if (!cancelled) setSearchHits(hits.map((hit) => hit.item));
        })
        .catch(() => {
          if (!cancelled) setSearchHits([]);
        });
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [library, search]);

  const openPreview = useCallback(
    (item: LibraryItem) => {
      setPreviewItem(item);
      void library?.recordOpened({ itemId: item.id }).catch((error) => {
        logger.warn("[LibraryMainView] 记录打开时间失败", error);
      });
    },
    [library],
  );

  const commands = useLibraryCommands({
    library,
    tree,
    refresh,
    openPreview,
    closePreview: () => setPreviewItem(null),
  });

  const visibleItems = useMemo(() => {
    if (!tree) return [];
    const scoped = searchHits
      ? searchHits
      : folderId
        ? tree.items.filter((item) => item.parentId === folderId)
        : tree.items;
    const base = view === "recent" && !searchHits ? sortLibraryItemsByRecent(scoped) : scoped;
    const filtered = filterLibraryItems(base, {
      category: filter,
      favoritesOnly,
      query: searchHits ? "" : search,
    });
    return view === "recent" ? filtered : sortLibraryItems(filtered, sort);
  }, [favoritesOnly, filter, folderId, search, searchHits, sort, tree, view]);

  const groups = useMemo(
    () => (tree ? groupLibraryItems(tree, visibleItems, folderId) : []),
    [folderId, tree, visibleItems],
  );

  const folderOptions = useMemo(
    () =>
      tree
        ? [
            { id: tree.rootFolderId, label: intl.formatMessage({ id: "library.rootName" }), depth: 0 },
            ...tree.folders.map((folder) => ({ id: folder.id, label: folder.name, depth: 1 })),
          ]
        : [],
    [intl, tree],
  );

  const handleAction = useCallback(
    (item: LibraryItem, action: LibraryFileRowAction, targetFolderId?: string) => {
      switch (action) {
        case "preview":
          openPreview(item);
          break;
        case "addToTask":
          commands.handleAddToTask({ kind: "item", ...item });
          break;
        case "copyLink":
          void platform.writeClipboardText?.(`file://${item.originalPath}`);
          toast(intl.formatMessage({ id: "library.copiedLink" }));
          break;
        case "openExternal":
          onOpenCodeViewer?.({
            kind: item.ext === "pdf" ? "pdf" : item.ext === "pptx" ? "pptx" : "file",
            path: item.originalPath,
          });
          break;
        case "rename":
          setRenamingId(item.id);
          setRenameValue(item.name);
          break;
        case "move":
          if (targetFolderId) void commands.handleMove(item.id, targetFolderId);
          break;
        case "delete":
          void commands.handleDelete({ kind: "item", ...item });
          break;
        case "newSubfolder":
          break;
      }
    },
    [commands, intl, onOpenCodeViewer, openPreview, platform],
  );

  const handleUpload = useCallback(async () => {
    if (!library || !tree) return;
    const paths = (await platform.selectFiles?.()) ?? [];
    if (paths.length === 0) return;
    const result = await library.importFromPaths({ parentId: tree.rootFolderId, paths });
    if (result.failures.length > 0) logger.warn("[LibraryMainView] 部分文件导入失败", result.failures);
    await refresh();
  }, [library, platform, refresh, tree]);

  if (!library) {
    return (
      <div className="flex h-full items-center justify-center px-6">
        <p className="text-ui-sm text-foreground-subtle">
          {intl.formatMessage({ id: "library.unavailable" })}
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 border-t border-border bg-background text-foreground">
      <LibraryNavColumn
        tree={tree}
        activeView={view}
        activeFolderId={folderId}
        collapsedFolderIds={collapsedFolderIds}
        onSearch={() => searchInputRef.current?.focus()}
        onSelectRecent={() => {
          setView("recent");
          setFolderId(null);
          setPreviewItem(null);
        }}
        onSelectItems={() => {
          setView("items");
          setFolderId(null);
          setPreviewItem(null);
        }}
        onSelectFolder={(nextFolderId) => {
          setView("items");
          setFolderId(nextFolderId);
          setPreviewItem(null);
        }}
        onToggleFolder={(id) =>
          setCollapsedFolderIds((current) => {
            const next = new Set(current);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
          })
        }
        onCreateFolder={(parentId) => void commands.handleCreateFolder(parentId)}
      />

      <section className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {previewItem ? (
          <LibraryPreviewPane
            item={previewItem}
            onBack={() => setPreviewItem(null)}
            onOpenExternal={(item) =>
              onOpenCodeViewer?.({
                kind: item.ext === "pdf" ? "pdf" : item.ext === "pptx" ? "pptx" : "file",
                path: item.originalPath,
              })
            }
            onCopyLink={(item) => {
              void platform.writeClipboardText?.(`file://${item.originalPath}`);
              toast(intl.formatMessage({ id: "library.copiedLink" }));
            }}
            onAddToTask={(item) => commands.handleAddToTask({ kind: "item", ...item })}
            onSaveText={async (itemId, content) => {
              await library.writeItemText({ itemId, content });
              await refresh();
            }}
          />
        ) : (
          <>
            <LibraryToolbar
              filter={filter}
              onFilterChange={setFilter}
              search={search}
              onSearchChange={setSearch}
              searchInputRef={searchInputRef}
              favoritesOnly={favoritesOnly}
              onFavoritesOnlyChange={setFavoritesOnly}
              onCreateDoc={() => tree && void commands.handleCreateDoc(tree.rootFolderId)}
              onCreateCsv={() => tree && void commands.handleCreateCsv(tree.rootFolderId)}
              onCreateFolder={() => tree && void commands.handleCreateFolder(tree.rootFolderId)}
              onAddLink={() => setAddLinkOpen(true)}
              onUploadFiles={() => void handleUpload()}
              onUploadFolder={() => {
                void (async () => {
                  if (!library || !tree) return;
                  const dir = await platform.selectDirectory?.();
                  if (!dir) return;
                  await library.importFromPaths({ parentId: tree.rootFolderId, paths: [dir] });
                  await refresh();
                })();
              }}
            />
            <LibraryFileList
              groups={groups}
              selectedIds={selectedIds}
              sort={sort}
              onSortChange={(field: LibrarySortField) =>
                setSort((current) => ({
                  field,
                  order: current.field === field && current.order === "desc" ? "asc" : "desc",
                }))
              }
              onOpenItem={openPreview}
              onToggleSelect={(itemId) =>
                setSelectedIds((current) => {
                  const next = new Set(current);
                  if (next.has(itemId)) next.delete(itemId);
                  else next.add(itemId);
                  return next;
                })
              }
              onOpenFolder={(nextFolderId) => {
                if (nextFolderId === "root") {
                  setFolderId(null);
                } else {
                  setFolderId(nextFolderId);
                }
              }}
              onAction={handleAction}
              folderOptions={folderOptions}
              renamingId={renamingId}
              renameValue={renameValue}
              onRenameChange={setRenameValue}
              onRenameCommit={() => {
                if (renamingId) void commands.handleRename(renamingId, renameValue);
                setRenamingId(null);
              }}
              onRenameCancel={() => setRenamingId(null)}
            />
            <LibrarySelectionBar
              count={selectedIds.size}
              onMove={() => {
                const target = tree?.rootFolderId;
                if (!target) return;
                void Promise.all(
                  [...selectedIds].map((id) => commands.handleMove(id, target)),
                );
                setSelectedIds(new Set());
              }}
              onDelete={() => {
                if (!tree) return;
                void Promise.all(
                  [...selectedIds]
                    .map((id) => tree.items.find((item) => item.id === id))
                    .filter((item): item is LibraryItem => Boolean(item))
                    .map((item) => commands.handleDelete({ kind: "item", ...item })),
                );
                setSelectedIds(new Set());
              }}
              onAddToTask={() => {
                if (!tree) return;
                for (const id of selectedIds) {
                  const item = tree.items.find((candidate) => candidate.id === id);
                  if (item) commands.handleAddToTask({ kind: "item", ...item });
                }
              }}
              onClear={() => setSelectedIds(new Set())}
            />
          </>
        )}
      </section>

      <LibraryAddLinkDialog
        open={addLinkOpen}
        onClose={() => setAddLinkOpen(false)}
        onConfirm={(input) => {
          if (tree) void commands.handleConfirmAddLink(tree.rootFolderId, input);
          setAddLinkOpen(false);
        }}
      />
    </div>
  );
}
```

- [ ] **Step 5: 运行测试确认通过**

Run: `pnpm vitest run packages/ui/test/libraryMainView.test.ts --project unit`
Expected: PASS。

---

## Task 9: 预览上下文、资源读取与分发器

**Files:**
- Create: `packages/ui/src/library/preview/LibraryPreviewContext.tsx`
- Create: `packages/ui/src/library/preview/useLibraryResource.ts`
- Create: `packages/ui/src/library/preview/LibraryFileViewer.tsx`
- Create: `packages/ui/src/library/preview/states/LibraryViewerStates.tsx`
- Test: `packages/ui/test/libraryFileViewer.test.ts`

**Interfaces:**
- Consumes: `detectFileType`、`resolveOversized`、`IMediaPreviewService.prepareFile`、`IFileService`。
- Produces:
  - `LibraryPreviewProvider({ item, children })`
  - `useLibraryPreview()`
  - `LibraryFileViewer()`

- [ ] **Step 1: 写失败测试**

```tsx
// packages/ui/test/libraryFileViewer.test.ts
// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { LibraryItem } from "@quin/services";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";

const item: LibraryItem = {
  id: "itm_1",
  parentId: "fld_root",
  name: "a.txt",
  ext: "txt",
  originalPath: "/library/a.txt",
  originalFileName: "a.txt",
  size: 5,
  createdAt: 1,
  updatedAt: 1,
  lastOpenedAt: null,
  textBytes: 5,
  textTruncated: false,
  favorite: false,
};

const { prepareFile } = vi.hoisted(() => ({
  prepareFile: vi.fn(async () => ({
    kind: "local-url" as const,
    mediaType: "application/octet-stream",
    path: "/library/a.txt",
    size: 5,
    url: "quin-media://local/preview?path=/library/a.txt",
  })),
}));

vi.mock("@/hooks/useServices.js", () => ({
  useServices: () => ({
    mediaPreviewService: { prepareFile, prepare: vi.fn() },
    fileService: {
      readMediaPreview: vi.fn(),
      readBinaryPreview: vi.fn(),
      readTextFile: vi.fn(),
    },
  }),
}));

vi.stubGlobal(
  "fetch",
  vi.fn(async () => new Response("hello", { status: 200 })),
);

import { LibraryPreviewProvider } from "@/library/preview/LibraryPreviewContext.js";
import { LibraryFileViewer } from "@/library/preview/LibraryFileViewer.js";

afterEach(cleanup);

describe("LibraryFileViewer", () => {
  it("renders text content for txt", async () => {
    render(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(
          LibraryPreviewProvider,
          { item },
          createElement(LibraryFileViewer),
        ),
      ),
    );
    expect(await screen.findByText("hello")).toBeTruthy();
    expect(prepareFile).toHaveBeenCalledWith({ path: "/library/a.txt" });
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm vitest run packages/ui/test/libraryFileViewer.test.ts --project unit`
Expected: FAIL，模块不存在。

- [ ] **Step 3: 实现资源读取与上下文**

```ts
// packages/ui/src/library/preview/useLibraryResource.ts
import { useEffect, useMemo, useState } from "react";
import type { IServiceAccessor, LibraryItem } from "@quin/services";
import { detectFileType } from "@/library/preview/fileTypeDetector.js";
import { resolveOversized } from "@/library/preview/previewLimits.js";
import type { DetectedFileType, LibraryViewerStatus } from "@/library/preview/types.js";

export interface LibraryResourceState {
  readonly status: LibraryViewerStatus;
  readonly detected: DetectedFileType;
  readonly text: string | null;
  readonly bytes: ArrayBuffer | null;
  readonly url: string | null;
  readonly mediaType: string | null;
  readonly error: string | null;
  readonly oversizedLimit: number | null;
}

function decodeBase64(dataBase64: string): Uint8Array {
  const binary = atob(dataBase64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

export function useLibraryResource(
  item: LibraryItem,
  services: IServiceAccessor,
): LibraryResourceState {
  const detected = useMemo(() => detectFileType(item.name), [item.name]);
  const [state, setState] = useState<LibraryResourceState>({
    status: "loading",
    detected,
    text: null,
    bytes: null,
    url: null,
    mediaType: null,
    error: null,
    oversizedLimit: null,
  });

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    const set = (next: Partial<LibraryResourceState> & { status: LibraryViewerStatus }) => {
      if (!cancelled) setState((current) => ({ ...current, ...next }));
    };

    if (!detected.isPreviewable) {
      set({ status: "unsupported" });
      return () => controller.abort();
    }

    if (item.size === 0) {
      set({ status: "empty" });
      return () => controller.abort();
    }

    const oversized = resolveOversized({
      extension: detected.extension,
      contentType: detected.contentType,
      size: item.size,
    });
    if (oversized.isOversized) {
      set({ status: "oversized", oversizedLimit: oversized.limit });
      return () => controller.abort();
    }

    const run = async () => {
      const mediaPreview = services.mediaPreviewService;
      const fileService = services.fileService;
      if (!mediaPreview || !fileService) throw new Error("预览服务不可用");

      if (detected.contentType === "snapshot") {
        const prepared = await mediaPreview.prepareFile({ path: item.originalPath });
        if (prepared.kind === "local-url") {
          set({ status: "ready", url: prepared.url });
          return;
        }
        const preview = await fileService.readMediaPreview({ path: item.originalPath });
        set({
          status: "ready",
          url: `data:${preview.mediaType};base64,${preview.dataBase64}`,
          mediaType: preview.mediaType,
        });
        return;
      }

      if (detected.contentType === "video" || detected.contentType === "audio") {
        const prepared = await mediaPreview.prepare({
          path: item.originalPath,
          expectedKind: detected.contentType,
        });
        if (prepared.kind === "local-url") {
          set({ status: "ready", url: prepared.url, mediaType: prepared.mediaType });
          return;
        }
        set({
          status: "ready",
          url: `data:${prepared.mediaType};base64,${prepared.dataBase64}`,
          mediaType: prepared.mediaType,
        });
        return;
      }

      const prepared = await mediaPreview.prepareFile({ path: item.originalPath });
      if (prepared.kind === "local-url") {
        // PDF 直接交给 pdf.js，由协议层按 Range 拉取，避免整档读入。
        if (detected.extension === "pdf") {
          set({ status: "ready", url: prepared.url });
          return;
        }
        const response = await fetch(prepared.url, { signal: controller.signal });
        if (!response.ok) throw new Error(`读取文件失败：HTTP ${response.status}`);
        if (detected.contentType === "code" && ["ts", "tsx", "js", "jsx", "json", "yaml", "yml", "toml", "xml", "css", "scss", "less", "html", "htm"].includes(detected.extension)) {
          const text = await response.text();
          set({ status: "ready", text, url: prepared.url });
        } else if (detected.extension === "md" || detected.extension === "markdown" || detected.extension === "txt" || detected.extension === "log" || detected.extension === "csv" || detected.extension === "tsv") {
          const text = await response.text();
          set({ status: "ready", text, url: prepared.url });
        } else {
          const bytes = await response.arrayBuffer();
          set({ status: "ready", bytes, url: prepared.url });
        }
        return;
      }

      const bytes = decodeBase64(prepared.dataBase64);
      if (prepared.mediaType.startsWith("text/") || detected.contentType === "code" || ["md", "markdown", "txt", "log", "csv", "tsv", "json", "yaml", "yml", "xml"].includes(detected.extension)) {
        set({ status: "ready", text: new TextDecoder().decode(bytes) });
      } else {
        set({ status: "ready", bytes: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) });
      }
    };

    run().catch(async (error: unknown) => {
      // fetch(quin-media://) 在旧 Electron / 远程环境可能不可用；回退现有服务通道。
      try {
        const fileService = services.fileService;
        if (!fileService) throw error;
        const preview = await fileService.readBinaryPreview({ path: item.originalPath });
        const bytes = decodeBase64(preview.dataBase64);
        const textLike =
          detected.contentType === "code" ||
          ["md", "markdown", "txt", "log", "csv", "tsv", "json", "yaml", "yml", "xml", "html", "htm"].includes(
            detected.extension,
          );
        if (textLike) {
          set({ status: "ready", text: new TextDecoder().decode(bytes) });
        } else {
          set({
            status: "ready",
            bytes: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
          });
        }
      } catch {
        set({ status: "error", error: error instanceof Error ? error.message : String(error) });
      }
    });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [detected, item.id, item.originalPath, item.size, services.fileService, services.mediaPreviewService]);

  return state;
}
```

```tsx
// packages/ui/src/library/preview/LibraryPreviewContext.tsx
import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";
import type { LibraryItem } from "@quin/services";
import { useServices } from "@/hooks/useServices.js";
import { useLibraryResource } from "@/library/preview/useLibraryResource.js";
import type { DetectedFileType } from "@/library/preview/types.js";

export interface LibraryPreviewContextValue {
  readonly item: LibraryItem;
  readonly detected: DetectedFileType;
  readonly status: ReturnType<typeof useLibraryResource>["status"];
  readonly text: string | null;
  readonly bytes: ArrayBuffer | null;
  readonly url: string | null;
  readonly mediaType: string | null;
  readonly error: string | null;
  readonly oversizedLimit: number | null;
}

const LibraryPreviewContext = createContext<LibraryPreviewContextValue | null>(null);

export function LibraryPreviewProvider({
  item,
  children,
}: {
  item: LibraryItem;
  children: ReactNode;
}) {
  const services = useServices();
  const resource = useLibraryResource(item, services);
  const value = useMemo<LibraryPreviewContextValue>(
    () => ({
      item,
      detected: resource.detected,
      status: resource.status,
      text: resource.text,
      bytes: resource.bytes,
      url: resource.url,
      mediaType: resource.mediaType,
      error: resource.error,
      oversizedLimit: resource.oversizedLimit,
    }),
    [item, resource],
  );
  return <LibraryPreviewContext.Provider value={value}>{children}</LibraryPreviewContext.Provider>;
}

export function useLibraryPreview(): LibraryPreviewContextValue {
  const value = useContext(LibraryPreviewContext);
  if (!value) throw new Error("useLibraryPreview 必须在 LibraryPreviewProvider 内使用");
  return value;
}
```

- [ ] **Step 4: 实现状态组件**

```tsx
// packages/ui/src/library/preview/states/LibraryViewerStates.tsx
import { AlertTriangleIcon, FileQuestionIcon, LoaderCircleIcon } from "lucide-react";
import { useQuinIntl } from "@/i18n/IntlProvider.js";

export function LibraryViewerLoading() {
  return (
    <div className="flex h-full items-center justify-center gap-2 text-ui-sm text-foreground-subtle">
      <LoaderCircleIcon className="size-4 animate-spin" />
      加载中…
    </div>
  );
}

export function LibraryViewerError({ message }: { message?: string | null }) {
  const { intl } = useQuinIntl();
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 text-ui-sm text-destructive">
      <AlertTriangleIcon className="size-5" />
      <span>{message ?? intl.formatMessage({ id: "library.preview.loadFailed" })}</span>
    </div>
  );
}

export function LibraryViewerEmpty() {
  return (
    <div className="flex h-full items-center justify-center text-ui-sm text-foreground-subtle">
      文件为空
    </div>
  );
}

export function LibraryViewerOversized({ limit }: { limit: number | null }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center text-ui-sm text-foreground-subtle">
      <AlertTriangleIcon className="size-5 text-warning" />
      <span>文件超过内置预览上限{limit ? `（${Math.round(limit / 1024 / 1024)} MB）` : ""}，请下载或使用外部应用打开。</span>
    </div>
  );
}

export function LibraryViewerUnsupported() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 text-ui-sm text-foreground-subtle">
      <FileQuestionIcon className="size-5" />
      <span>该格式暂不支持内置预览。</span>
    </div>
  );
}
```

- [ ] **Step 5: 实现分发器（先接文本，其他查看器在 Task 10/11 接入）**

```tsx
// packages/ui/src/library/preview/LibraryFileViewer.tsx
import { lazy, Suspense } from "react";
import { useLibraryPreview } from "@/library/preview/LibraryPreviewContext.js";
import {
  LibraryViewerEmpty,
  LibraryViewerError,
  LibraryViewerLoading,
  LibraryViewerOversized,
  LibraryViewerUnsupported,
} from "@/library/preview/states/LibraryViewerStates.js";

const TextViewer = lazy(() =>
  import("@/library/preview/viewers/TextViewer.js").then((module) => ({ default: module.TextViewer })),
);

export function LibraryFileViewer() {
  const preview = useLibraryPreview();

  if (preview.status === "loading") return <LibraryViewerLoading />;
  if (preview.status === "error") return <LibraryViewerError message={preview.error} />;
  if (preview.status === "empty") return <LibraryViewerEmpty />;
  if (preview.status === "oversized") return <LibraryViewerOversized limit={preview.oversizedLimit} />;
  if (preview.status === "unsupported") return <LibraryViewerUnsupported />;

  return (
    <Suspense fallback={<LibraryViewerLoading />}>
      <TextViewer text={preview.text ?? ""} fileName={preview.item.name} />
    </Suspense>
  );
}
```

- [ ] **Step 6: 实现最小 TextViewer（Task 10 会扩展）**

```tsx
// packages/ui/src/library/preview/viewers/TextViewer.tsx
export function TextViewer({ text, fileName }: { text: string; fileName: string }) {
  return (
    <pre
      aria-label={fileName}
      className="h-full w-full overflow-auto whitespace-pre-wrap break-words bg-background p-4 font-mono text-ui-sm text-foreground"
    >
      {text}
    </pre>
  );
}
```

- [ ] **Step 7: 运行测试确认通过**

Run: `pnpm vitest run packages/ui/test/libraryFileViewer.test.ts --project unit`
Expected: PASS。

---

## Task 10: 文本、Markdown、代码查看器

**Files:**
- Create: `packages/ui/src/library/preview/LibraryViewerLabels.ts`（可选，直接复用现有 `usePdfViewerLabels`）
- Create: `packages/ui/src/library/preview/libraryCodeLanguage.ts`
- Create: `packages/ui/src/library/preview/viewers/MarkdownViewer.tsx`
- Create: `packages/ui/src/library/preview/viewers/CodeViewer.tsx`
- Modify: `packages/ui/src/library/preview/LibraryFileViewer.tsx`
- Test: `packages/ui/test/libraryMarkdownViewer.test.ts`

**Interfaces:**
- Consumes: `react-markdown`、`remark-*`、`rehype-*`、`components/ui/code-viewer.tsx`。
- Produces:
  - `MarkdownViewer({ text, fileName, onSave? })`
  - `CodeViewer({ text, fileName, language })`
  - `resolveLibraryCodeLanguage(extension): string`

- [ ] **Step 0: 安装 Markdown 依赖**

在 `packages/ui/package.json` 的 `dependencies` 中加入：

```json
    "react-markdown": "^10.1.0",
    "remark-breaks": "^4.0.0",
    "remark-gfm": "^4.0.1",
    "remark-math": "^6.0.0",
    "rehype-highlight": "^7.0.2",
    "rehype-katex": "^7.0.1",
    "rehype-sanitize": "^6.0.0"
```

Run: `pnpm install`

- [ ] **Step 1: 写 Markdown 测试**

```tsx
// packages/ui/test/libraryMarkdownViewer.test.ts
// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { MarkdownViewer } from "@/library/preview/viewers/MarkdownViewer.js";

afterEach(cleanup);

describe("MarkdownViewer", () => {
  it("renders markdown and strips scripts", () => {
    render(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(MarkdownViewer, {
          text: "# 标题\n\n**加粗**\n\n<script>alert(1)</script>",
          fileName: "a.md",
        }),
      ),
    );
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("标题");
    expect(screen.getByText("加粗").tagName).toBe("STRONG");
    expect(screen.queryByText("alert(1)")).toBeNull();
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm vitest run packages/ui/test/libraryMarkdownViewer.test.ts --project unit`
Expected: FAIL，模块不存在。

- [ ] **Step 3: 实现 Markdown 预览**

```tsx
// packages/ui/src/library/preview/viewers/MarkdownViewer.tsx
import { useMemo } from "react";
import ReactMarkdown from "react-markdown";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeHighlight from "rehype-highlight";
import rehypeKatex from "rehype-katex";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import "katex/dist/katex.min.css";

const schema = {
  ...defaultSchema,
  tagNames: [
    ...(defaultSchema.tagNames ?? []),
    "math", "semantics", "mrow", "msup", "msub", "msubsup", "mi", "mn", "mo",
    "mfrac", "msqrt", "mroot", "munder", "mover", "munderover", "mtable", "mtr",
    "mtd", "mspace", "mtext", "mstyle", "mpadded", "mphantom", "annotation",
  ],
  attributes: {
    ...defaultSchema.attributes,
    span: [...(defaultSchema.attributes?.span ?? []), "className", "style", "aria-hidden"],
    code: [...(defaultSchema.attributes?.code ?? []), "className"],
  },
};

export function normalizeMarkdownInput(input: string): string {
  let text = input.replace(/(.)\1{200,}/gu, (match, char: string) => `${char.repeat(200)}…[${match.length - 200} chars omitted]`);
  text = text.replace(/\\\[([\s\S]*?)\\\]/gu, (_, body: string) => `$$${body}$$`);
  text = text.replace(/\\\(([\s\S]*?)\\\)/gu, (_, body: string) => `$${body}$`);
  text = text.replace(/^(.+)\n---(\n|$)/gmu, (_, paragraph: string, tail: string) => `${paragraph}\n\n---${tail}`);
  return text;
}

export function MarkdownViewer({ text, fileName }: { text: string; fileName: string }) {
  const content = useMemo(() => normalizeMarkdownInput(text), [text]);
  return (
    <div className="library-markdown h-full overflow-auto bg-background px-6 py-5" data-file-name={fileName}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkBreaks, remarkMath]}
        rehypePlugins={[rehypeSanitize, rehypeKatex, rehypeHighlight]}
        components={{
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noreferrer noopener">
              {children}
            </a>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
```

- [ ] **Step 4: 实现代码语言映射与代码查看器**

```ts
// packages/ui/src/library/preview/libraryCodeLanguage.ts
const LANGUAGE_BY_EXTENSION: Record<string, string> = {
  js: "javascript", mjs: "javascript", cjs: "javascript",
  ts: "typescript", jsx: "jsx", tsx: "tsx",
  vue: "vue", svelte: "svelte", astro: "astro",
  css: "css", scss: "scss", less: "less", sass: "sass",
  html: "html", htm: "html",
  py: "python", java: "java", go: "go", php: "php", rb: "ruby", rs: "rust",
  cs: "csharp", kt: "kotlin", swift: "swift", dart: "dart", lua: "lua", r: "r",
  c: "c", cc: "cpp", cpp: "cpp", h: "c", hpp: "cpp",
  json: "json", jsonl: "json", yaml: "yaml", yml: "yaml", xml: "xml",
  toml: "toml", ini: "ini", env: "dotenv",
  sh: "bash", bash: "bash", zsh: "bash", fish: "fish", bat: "bat", cmd: "bat", ps1: "powershell",
  sql: "sql", dockerfile: "dockerfile", log: "text",
};

export function resolveLibraryCodeLanguage(extension: string): string {
  return LANGUAGE_BY_EXTENSION[extension.toLowerCase()] ?? "text";
}
```

```tsx
// packages/ui/src/library/preview/viewers/CodeViewer.tsx
import { useMemo } from "react";
import { CodeViewer as QuinCodeViewer } from "@/components/ui/code-viewer.js";
import { resolveLibraryCodeLanguage } from "@/library/preview/libraryCodeLanguage.js";

export function CodeViewer({ text, fileName }: { text: string; fileName: string }) {
  const extension = useMemo(() => fileName.split(".").pop()?.toLowerCase() ?? "", [fileName]);
  return (
    <div className="h-full overflow-hidden bg-background">
      <QuinCodeViewer
        code={text}
        language={resolveLibraryCodeLanguage(extension)}
        showLineNumbers
        wrapLongLines
        fontSizePx={13}
        className="h-full"
      />
    </div>
  );
}
```

- [ ] **Step 5: 接入分发器**

在 `LibraryFileViewer.tsx` 中添加懒加载：
```tsx
const MarkdownViewer = lazy(() =>
  import("@/library/preview/viewers/MarkdownViewer.js").then((module) => ({ default: module.MarkdownViewer })),
);
const CodeViewer = lazy(() =>
  import("@/library/preview/viewers/CodeViewer.js").then((module) => ({ default: module.CodeViewer })),
);
```

把返回部分改为：
```tsx
  const extension = preview.detected.extension;
  if (extension === "md" || extension === "markdown") {
    return (
      <Suspense fallback={<LibraryViewerLoading />}>
        <MarkdownViewer text={preview.text ?? ""} fileName={preview.item.name} />
      </Suspense>
    );
  }
  if (extension === "html" || extension === "htm") {
    return (
      <Suspense fallback={<LibraryViewerLoading />}>
        <HtmlViewer text={preview.text ?? ""} fileName={preview.item.name} />
      </Suspense>
    );
  }
  if (preview.detected.contentType === "code") {
    return (
      <Suspense fallback={<LibraryViewerLoading />}>
        <CodeViewer text={preview.text ?? ""} fileName={preview.item.name} />
      </Suspense>
    );
  }
  return (
    <Suspense fallback={<LibraryViewerLoading />}>
      <TextViewer text={preview.text ?? ""} fileName={preview.item.name} />
    </Suspense>
  );
```

同时添加：
```tsx
const HtmlViewer = lazy(() =>
  import("@/library/preview/viewers/HtmlViewer.js").then((module) => ({ default: module.HtmlViewer })),
);
```
`HtmlViewer` 在 Task 11 实现；本任务先创建占位实现：
```tsx
// packages/ui/src/library/preview/viewers/HtmlViewer.tsx
export function HtmlViewer({ text, fileName }: { text: string; fileName: string }) {
  return (
    <iframe
      title={fileName}
      sandbox=""
      srcDoc={text}
      className="h-full w-full border-0 bg-white"
    />
  );
}
```

- [ ] **Step 6: 运行测试确认通过**

Run: `pnpm vitest run packages/ui/test/libraryMarkdownViewer.test.ts --project unit`
Expected: PASS。

---

## Task 11: 图片、PDF、Office、媒体查看器

**Files:**
- Create: `packages/ui/src/library/preview/viewers/ImageViewer.tsx`
- Create: `packages/ui/src/library/preview/viewers/PdfViewer.tsx`
- Create: `packages/ui/src/library/preview/viewers/DocxViewer.tsx`
- Create: `packages/ui/src/library/preview/viewers/SheetViewer.tsx`
- Create: `packages/ui/src/library/preview/viewers/PptxViewer.tsx`
- Create: `packages/ui/src/library/preview/viewers/VideoViewer.tsx`
- Create: `packages/ui/src/library/preview/viewers/AudioViewer.tsx`
- Create: `packages/ui/src/library/preview/viewers/UnsupportedViewer.tsx`
- Modify: `packages/ui/src/library/preview/LibraryFileViewer.tsx`
- Test: `packages/ui/test/libraryImageViewer.test.ts`
- Test: `packages/ui/test/libraryFileViewerDispatcher.test.ts`

**Interfaces:**
- Consumes: `mediaPreviewService` URL、`PdfViewer`、`PreviewPaneOfficeDocxContent`、`PreviewPaneOfficeXlsxContent`、`PptxPreviewContent`、`xlsx`。
- Produces: 各 viewer 组件、`csvTextToXlsxBuffer(text)`。

- [ ] **Step 0: 安装 CSV 转换依赖**

在 `packages/ui/package.json` 的 `dependencies` 中加入：
```json
    "xlsx": "^0.18.5"
```
Run: `pnpm install`

- [ ] **Step 1: 写图片测试**

```tsx
// packages/ui/test/libraryImageViewer.test.ts
// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { ImageViewer } from "@/library/preview/viewers/ImageViewer.js";

afterEach(cleanup);

describe("ImageViewer", () => {
  it("renders the image and zoom controls", () => {
    render(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(ImageViewer, {
          url: "data:image/png;base64,iVBORw0KGgo=",
          fileName: "a.png",
        }),
      ),
    );
    expect(screen.getByRole("img", { name: "a.png" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "放大" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "放大" }));
  });
});
```

- [ ] **Step 1b: 写 CSV 转换测试**

```ts
// packages/ui/test/libraryCsv.test.ts
import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import { csvTextToXlsxBuffer } from "@/library/preview/libraryCsv.js";

describe("csvTextToXlsxBuffer", () => {
  it("converts CSV text into a readable workbook", () => {
    const buffer = csvTextToXlsxBuffer("name,size\nreport,12\n");
    expect(buffer.byteLength).toBeGreaterThan(0);
    const workbook = XLSX.read(buffer, { type: "array" });
    expect(workbook.SheetNames).toHaveLength(1);
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm vitest run packages/ui/test/libraryImageViewer.test.ts packages/ui/test/libraryCsv.test.ts --project unit`
Expected: FAIL，模块不存在。

- [ ] **Step 3: 实现图片查看器**

```tsx
// packages/ui/src/library/preview/viewers/ImageViewer.tsx
import { useState } from "react";
import {
  FlipHorizontal2Icon,
  FlipVertical2Icon,
  Maximize2Icon,
  RotateCcwIcon,
  RotateCwIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from "lucide-react";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { Button } from "@/components/ui/button.js";

export function ImageViewer({ url, fileName }: { url: string; fileName: string }) {
  const { intl } = useQuinIntl();
  const [scale, setScale] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [flipX, setFlipX] = useState(false);
  const [flipY, setFlipY] = useState(false);

  const transform = `scale(${scale * (flipX ? -1 : 1)}, ${scale * (flipY ? -1 : 1)}) rotate(${rotation}deg)`;

  return (
    <div className="flex h-full min-h-0 flex-col bg-surface">
      <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto p-4">
        <img
          src={url}
          alt={fileName}
          className="max-h-full max-w-full select-none object-contain transition-transform"
          style={{ transform }}
          draggable={false}
        />
      </div>
      <div className="flex shrink-0 items-center justify-center gap-1 border-t border-border px-3 py-1.5">
        <Button type="button" variant="ghost" size="icon-sm" aria-label={intl.formatMessage({ id: "library.preview.zoomOut" })} onClick={() => setScale((value) => Math.max(0.1, value - 0.1))}>
          <ZoomOutIcon className="size-3.5" />
        </Button>
        <span className="min-w-12 text-center text-ui-xs text-foreground-subtle">{Math.round(scale * 100)}%</span>
        <Button type="button" variant="ghost" size="icon-sm" aria-label={intl.formatMessage({ id: "library.preview.zoomIn" })} onClick={() => setScale((value) => Math.min(5, value + 0.1))}>
          <ZoomInIcon className="size-3.5" />
        </Button>
        <Button type="button" variant="ghost" size="icon-sm" aria-label={intl.formatMessage({ id: "library.preview.zoomReset" })} onClick={() => setScale(1)}>
          <Maximize2Icon className="size-3.5" />
        </Button>
        <Button type="button" variant="ghost" size="icon-sm" aria-label="向左旋转" onClick={() => setRotation((value) => value - 90)}>
          <RotateCcwIcon className="size-3.5" />
        </Button>
        <Button type="button" variant="ghost" size="icon-sm" aria-label="向右旋转" onClick={() => setRotation((value) => value + 90)}>
          <RotateCwIcon className="size-3.5" />
        </Button>
        <Button type="button" variant="ghost" size="icon-sm" aria-label="水平镜像" onClick={() => setFlipX((value) => !value)}>
          <FlipHorizontal2Icon className="size-3.5" />
        </Button>
        <Button type="button" variant="ghost" size="icon-sm" aria-label="垂直镜像" onClick={() => setFlipY((value) => !value)}>
          <FlipVertical2Icon className="size-3.5" />
        </Button>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: 实现 PDF / Office / 媒体查看器**

```tsx
// packages/ui/src/library/preview/viewers/PdfViewer.tsx
import { PdfViewer as QuinPdfViewer } from "@/components/ui/pdf-viewer.js";
import { usePdfViewerLabels } from "@/hooks/usePreviewViewerLabels.js";

export function PdfViewer({ url }: { url: string }) {
  const labels = usePdfViewerLabels();
  return <QuinPdfViewer source={url} labels={labels} className="h-full" />;
}
```

```tsx
// packages/ui/src/library/preview/viewers/DocxViewer.tsx
import { PreviewPaneOfficeDocxContent } from "@/previewPaneOfficeDocxContent.js";

export function DocxViewer({
  bytes,
  fileName,
  onOpenExternal,
}: {
  bytes: ArrayBuffer;
  fileName: string;
  onOpenExternal?: (url: string) => void;
}) {
  return (
    <PreviewPaneOfficeDocxContent
      buffer={bytes}
      errorMessage="Word 文档解析失败"
      onOpenBrowserUrl={onOpenExternal}
      sourcePath={fileName}
    />
  );
}
```

```tsx
// packages/ui/src/library/preview/viewers/SheetViewer.tsx
import { PreviewPaneOfficeXlsxContent } from "@/previewPaneOfficeXlsxContent.js";

export function SheetViewer({
  bytes,
  fileName,
  isDark,
  onOpenExternal,
}: {
  bytes: ArrayBuffer;
  fileName: string;
  isDark: boolean;
  onOpenExternal?: (url: string) => void;
}) {
  return (
    <PreviewPaneOfficeXlsxContent
      buffer={bytes}
      errorMessage="表格解析失败"
      isDark={isDark}
      onOpenBrowserUrl={onOpenExternal}
      sourcePath={fileName}
    />
  );
}
```

```ts
// packages/ui/src/library/preview/libraryCsv.ts
import * as XLSX from "xlsx";

/** CSV / TSV 文本 → XLSX ArrayBuffer，交给现有 react-xlsx 查看器。 */
export function csvTextToXlsxBuffer(text: string): ArrayBuffer {
  const workbook = XLSX.read(text, { type: "string" });
  return XLSX.write(workbook, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
}
```

```tsx
// packages/ui/src/library/preview/viewers/CsvSheetViewer.tsx
import { useMemo } from "react";
import { csvTextToXlsxBuffer } from "@/library/preview/libraryCsv.js";
import { SheetViewer } from "@/library/preview/viewers/SheetViewer.js";

export function CsvSheetViewer({
  text,
  fileName,
  isDark,
}: {
  text: string;
  fileName: string;
  isDark: boolean;
}) {
  const buffer = useMemo(() => csvTextToXlsxBuffer(text), [text]);
  return <SheetViewer bytes={buffer} fileName={fileName} isDark={isDark} />;
}
```

```tsx
// packages/ui/src/library/preview/viewers/PptxViewer.tsx
import { PptxPreviewContent } from "@/previewPanePptxContent.js";
import { usePptxViewerLabels } from "@/hooks/usePreviewViewerLabels.js";

export function PptxViewer({
  bytes,
  fileName,
  onOpenExternal,
}: {
  bytes: ArrayBuffer;
  fileName: string;
  onOpenExternal?: (url: string) => void;
}) {
  const labels = usePptxViewerLabels();
  return (
    <PptxPreviewContent
      data={bytes}
      fileName={fileName}
      labels={labels}
      onOpenBrowserUrl={onOpenExternal}
    />
  );
}
```

```tsx
// packages/ui/src/library/preview/viewers/VideoViewer.tsx
import { useQuinIntl } from "@/i18n/IntlProvider.js";

export function VideoViewer({ url, fileName }: { url: string; fileName: string }) {
  const { intl } = useQuinIntl();
  return (
    <div className="flex h-full items-center justify-center bg-black/90 p-4">
      <video
        src={url}
        controls
        className="max-h-full max-w-full"
        aria-label={fileName}
        onError={() => undefined}
      >
        {intl.formatMessage({ id: "library.preview.videoUnsupported" })}
      </video>
    </div>
  );
}
```

```tsx
// packages/ui/src/library/preview/viewers/AudioViewer.tsx
export function AudioViewer({ url, fileName }: { url: string; fileName: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 px-6">
      <p className="text-ui-base font-medium text-foreground">{fileName}</p>
      <audio src={url} controls className="w-full max-w-lg" aria-label={fileName} />
    </div>
  );
}
```

```tsx
// packages/ui/src/library/preview/viewers/UnsupportedViewer.tsx
import { FileQuestionIcon } from "lucide-react";

export function UnsupportedViewer({ fileName }: { fileName: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 text-ui-sm text-foreground-subtle">
      <FileQuestionIcon className="size-6" />
      <span>{fileName} 暂不支持内置预览</span>
    </div>
  );
}
```

- [ ] **Step 5: 接入分发器**

在 `LibraryFileViewer.tsx` 中添加懒加载：
```tsx
const ImageViewer = lazy(() => import("@/library/preview/viewers/ImageViewer.js").then((module) => ({ default: module.ImageViewer })));
const PdfViewer = lazy(() => import("@/library/preview/viewers/PdfViewer.js").then((module) => ({ default: module.PdfViewer })));
const DocxViewer = lazy(() => import("@/library/preview/viewers/DocxViewer.js").then((module) => ({ default: module.DocxViewer })));
const SheetViewer = lazy(() => import("@/library/preview/viewers/SheetViewer.js").then((module) => ({ default: module.SheetViewer })));
const CsvSheetViewer = lazy(() => import("@/library/preview/viewers/CsvSheetViewer.js").then((module) => ({ default: module.CsvSheetViewer })));
const PptxViewer = lazy(() => import("@/library/preview/viewers/PptxViewer.js").then((module) => ({ default: module.PptxViewer })));
const VideoViewer = lazy(() => import("@/library/preview/viewers/VideoViewer.js").then((module) => ({ default: module.VideoViewer })));
const AudioViewer = lazy(() => import("@/library/preview/viewers/AudioViewer.js").then((module) => ({ default: module.AudioViewer })));
const UnsupportedViewer = lazy(() => import("@/library/preview/viewers/UnsupportedViewer.js").then((module) => ({ default: module.UnsupportedViewer })));
```

在返回部分、Markdown/HTML/Code 分支之后添加：
```tsx
  if (preview.detected.contentType === "snapshot") {
    return (
      <Suspense fallback={<LibraryViewerLoading />}>
        <ImageViewer url={preview.url ?? ""} fileName={preview.item.name} />
      </Suspense>
    );
  }
  if (preview.detected.contentType === "video") {
    return (
      <Suspense fallback={<LibraryViewerLoading />}>
        <VideoViewer url={preview.url ?? ""} fileName={preview.item.name} />
      </Suspense>
    );
  }
  if (preview.detected.contentType === "audio") {
    return (
      <Suspense fallback={<LibraryViewerLoading />}>
        <AudioViewer url={preview.url ?? ""} fileName={preview.item.name} />
      </Suspense>
    );
  }
  if (preview.detected.extension === "pdf") {
    return (
      <Suspense fallback={<LibraryViewerLoading />}>
        <PdfViewer url={preview.url ?? ""} />
      </Suspense>
    );
  }
  if (preview.detected.extension === "docx" && preview.bytes) {
    return (
      <Suspense fallback={<LibraryViewerLoading />}>
        <DocxViewer bytes={preview.bytes} fileName={preview.item.name} />
      </Suspense>
    );
  }
  if (["xlsx", "xls"].includes(preview.detected.extension) && preview.bytes) {
    const isDark = document.documentElement.classList.contains("dark");
    return (
      <Suspense fallback={<LibraryViewerLoading />}>
        <SheetViewer bytes={preview.bytes} fileName={preview.item.name} isDark={isDark} />
      </Suspense>
    );
  }
  if (["csv", "tsv"].includes(preview.detected.extension) && preview.text !== null) {
    const isDark = document.documentElement.classList.contains("dark");
    return (
      <Suspense fallback={<LibraryViewerLoading />}>
        <CsvSheetViewer text={preview.text} fileName={preview.item.name} isDark={isDark} />
      </Suspense>
    );
  }
  if (preview.detected.extension === "pptx" && preview.bytes) {
    return (
      <Suspense fallback={<LibraryViewerLoading />}>
        <PptxViewer bytes={preview.bytes} fileName={preview.item.name} />
      </Suspense>
    );
  }
  if (preview.text !== null) {
    return (
      <Suspense fallback={<LibraryViewerLoading />}>
        <TextViewer text={preview.text} fileName={preview.item.name} />
      </Suspense>
    );
  }
  return (
    <Suspense fallback={<LibraryViewerLoading />}>
      <UnsupportedViewer fileName={preview.item.name} />
    </Suspense>
  );
```

- [ ] **Step 6: 运行测试确认通过**

Run: `pnpm vitest run packages/ui/test/libraryImageViewer.test.ts packages/ui/test/libraryCsv.test.ts --project unit`
Expected: PASS。

---

## Task 11b: 预览态容器

**Files:**
- Rewrite: `packages/ui/src/library/LibraryPreviewPane.tsx`
- Test: `packages/ui/test/libraryPreviewPane.test.ts`

**Interfaces:**
- Consumes: `LibraryPreviewProvider`、`LibraryFileViewer`、`LibraryAddLinkDialog` 不需要。
- Produces: `LibraryPreviewPane({ item, onBack, onOpenExternal, onCopyLink, onAddToTask, onSaveText })`。

- [ ] **Step 1: 写测试**

```tsx
// packages/ui/test/libraryPreviewPane.test.ts
// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { LibraryItem } from "@quin/services";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { LibraryPreviewPane } from "@/library/LibraryPreviewPane.js";

const item: LibraryItem = {
  id: "itm_1",
  parentId: "fld_root",
  name: "报告.md",
  ext: "md",
  originalPath: "/tmp/report.md",
  originalFileName: "报告.md",
  size: 10,
  createdAt: 1,
  updatedAt: 2,
  lastOpenedAt: null,
  textBytes: 10,
  textTruncated: false,
  favorite: false,
};

vi.mock("@/library/preview/LibraryPreviewContext.js", () => ({
  LibraryPreviewProvider: ({ children }: { children: unknown }) => children,
}));
vi.mock("@/library/preview/LibraryFileViewer.js", () => ({
  LibraryFileViewer: () => "viewer",
}));

afterEach(cleanup);

describe("LibraryPreviewPane", () => {
  it("shows breadcrumb and returns", () => {
    const onBack = vi.fn();
    render(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(LibraryPreviewPane, {
          item,
          onBack,
          onOpenExternal: vi.fn(),
          onCopyLink: vi.fn(),
          onAddToTask: vi.fn(),
          onSaveText: vi.fn(async () => undefined),
        }),
      ),
    );
    expect(screen.getByText(/报告\.md/)).toBeTruthy();
    expect(screen.getByText("viewer")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "返回" }));
    expect(onBack).toHaveBeenCalledOnce();
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm vitest run packages/ui/test/libraryPreviewPane.test.ts --project unit`
Expected: FAIL，旧 `LibraryPreviewPane` 与新 props 不匹配。

- [ ] **Step 3: 实现预览态容器**

```tsx
// packages/ui/src/library/LibraryPreviewPane.tsx
import { useCallback, useState } from "react";
import { ArrowLeftIcon, EllipsisIcon, Link2Icon, ListPlusIcon, ExternalLinkIcon } from "lucide-react";
import type { LibraryItem } from "@quin/services";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { Button } from "@/components/ui/button.js";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.js";
import { LibraryFileIcon } from "@/library/preview/libraryFileIcon.js";
import { LibraryPreviewProvider } from "@/library/preview/LibraryPreviewContext.js";
import { LibraryFileViewer } from "@/library/preview/LibraryFileViewer.js";

export interface LibraryPreviewPaneProps {
  item: LibraryItem;
  onBack(): void;
  onOpenExternal(item: LibraryItem): void;
  onCopyLink(item: LibraryItem): void;
  onAddToTask(item: LibraryItem): void;
  onSaveText(itemId: string, content: string): Promise<void>;
}

export function LibraryPreviewPane({
  item,
  onBack,
  onOpenExternal,
  onCopyLink,
  onAddToTask,
  onSaveText,
}: LibraryPreviewPaneProps) {
  const { intl } = useQuinIntl();
  const [savedAt, setSavedAt] = useState<Date | null>(null);

  const saveText = useCallback(
    async (content: string) => {
      await onSaveText(item.id, content);
      setSavedAt(new Date());
    },
    [item.id, onSaveText],
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-center gap-2 border-b border-border px-4 py-2.5">
        <Button type="button" variant="ghost" size="icon-sm" aria-label="返回" onClick={onBack}>
          <ArrowLeftIcon className="size-4" />
        </Button>
        <LibraryFileIcon fileName={item.name} size={16} />
        <span className="min-w-0 truncate text-ui-sm text-foreground-subtle">
          {intl.formatMessage({ id: "library.rootName" })} / {item.name}
        </span>
        {savedAt ? (
          <span className="ms-auto shrink-0 text-ui-xs text-foreground-subtlest">
            {intl.formatMessage(
              { id: "library.autosavedAt" },
              { time: savedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) },
            )}
          </span>
        ) : null}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="ghost" size="icon-sm" aria-label={intl.formatMessage({ id: "library.entryMenu" })}>
              <EllipsisIcon className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => onAddToTask(item)}>
              <ListPlusIcon className="size-3.5" />
              {intl.formatMessage({ id: "library.addToTask" })}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onOpenExternal(item)}>
              <ExternalLinkIcon className="size-3.5" />
              {intl.formatMessage({ id: "library.preview.openExternal" })}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onCopyLink(item)}>
              <Link2Icon className="size-3.5" />
              {intl.formatMessage({ id: "library.preview.copyLink" })}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="min-h-0 flex-1 overflow-hidden">
        <LibraryPreviewProvider item={item} saveText={saveText}>
          <LibraryFileViewer />
        </LibraryPreviewProvider>
      </div>
    </div>
  );
}
```

同时修改 `LibraryPreviewContext.tsx`：

```tsx
export interface LibraryPreviewContextValue {
  // ...已有字段
  readonly saveText?: (content: string) => Promise<void>;
}

export function LibraryPreviewProvider({
  item,
  saveText,
  children,
}: {
  item: LibraryItem;
  saveText?: (content: string) => Promise<void>;
  children: ReactNode;
}) {
  // ...
  const value = useMemo<LibraryPreviewContextValue>(
    () => ({
      // ...已有字段
      saveText,
    }),
    [item, resource, saveText],
  );
  // ...
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `pnpm vitest run packages/ui/test/libraryPreviewPane.test.ts --project unit`
Expected: PASS。

---

## Task 12: Markdown 编辑、旧 UI 清理与验证

**Files:**
- Create: `packages/ui/src/library/preview/viewers/MarkdownEditor.tsx`
- Create: `packages/ui/src/library/preview/useMarkdownAutosave.ts`
- Modify: `packages/ui/src/library/preview/viewers/MarkdownViewer.tsx`
- Modify: `packages/ui/src/library/LibraryPreviewPane.tsx`（把 `saveText` 传入 `MarkdownViewer`）
- Modify: `packages/ui/package.json`
- Modify: `packages/ui/src/styles.css`
- Delete: 旧资料库 UI 文件
- Test: `packages/ui/test/markdownAutosave.test.ts`

**Interfaces:**
- Consumes: CodeMirror 6、`onSaveText`。
- Produces: `MarkdownEditor({ initialValue, onChange, onSave })`、`useMarkdownAutosave({ value, delayMs, onSave })`。

- [ ] **Step 0: 安装 CodeMirror 依赖**

在 `packages/ui/package.json` 的 `dependencies` 中加入：

```json
    "codemirror": "^6.0.2",
    "@codemirror/lang-markdown": "^6.3.4"
```

Run: `pnpm install`

- [ ] **Step 1: 写自动保存测试**

```ts
// packages/ui/test/markdownAutosave.test.ts
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useMarkdownAutosave } from "@/library/preview/useMarkdownAutosave.js";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("useMarkdownAutosave", () => {
  it("saves after the debounce window", async () => {
    const onSave = vi.fn(async () => undefined);
    const { result, rerender } = renderHook(
      ({ value }) => useMarkdownAutosave({ value, delayMs: 800, onSave }),
      { initialProps: { value: "a" } },
    );
    rerender({ value: "ab" });
    await act(async () => {
      vi.advanceTimersByTime(799);
    });
    expect(onSave).not.toHaveBeenCalled();
    await act(async () => {
      vi.advanceTimersByTime(1);
    });
    expect(onSave).toHaveBeenCalledWith("ab");
    expect(result.current.lastSavedValue).toBe("ab");
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm vitest run packages/ui/test/markdownAutosave.test.ts --project unit`
Expected: FAIL，模块不存在。

- [ ] **Step 3: 实现自动保存**

```ts
// packages/ui/src/library/preview/useMarkdownAutosave.ts
import { useCallback, useEffect, useRef, useState } from "react";

export function useMarkdownAutosave({
  value,
  delayMs,
  onSave,
}: {
  value: string;
  delayMs: number;
  onSave: (value: string) => Promise<void>;
}) {
  const [lastSavedValue, setLastSavedValue] = useState<string | null>(null);
  const lastSavedRef = useRef<string | null>(null);
  const valueRef = useRef(value);
  const onSaveRef = useRef(onSave);
  valueRef.current = value;
  onSaveRef.current = onSave;

  const saveNow = useCallback(async (next: string) => {
    if (lastSavedRef.current === next) return;
    await onSaveRef.current(next);
    lastSavedRef.current = next;
    setLastSavedValue(next);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (lastSavedRef.current !== value) void saveNow(value);
    }, delayMs);
    return () => clearTimeout(timer);
  }, [delayMs, saveNow, value]);

  // 离开预览态时把未落盘内容立即保存，避免防抖窗口内丢改动。
  useEffect(() => {
    return () => {
      const current = valueRef.current;
      if (lastSavedRef.current !== current) void onSaveRef.current(current);
    };
  }, []);

  return { lastSavedValue, saveNow };
}
```

- [ ] **Step 4: 实现 Markdown 编辑器**

```tsx
// packages/ui/src/library/preview/viewers/MarkdownEditor.tsx
import { useEffect, useRef } from "react";
import { basicSetup } from "codemirror";
import { markdown } from "@codemirror/lang-markdown";
import { EditorState } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";

export function MarkdownEditor({
  initialValue,
  onChange,
  onSave,
}: {
  initialValue: string;
  onChange(value: string): void;
  onSave(): void;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const initialValueRef = useRef(initialValue);
  const onChangeRef = useRef(onChange);
  const onSaveRef = useRef(onSave);
  onChangeRef.current = onChange;
  onSaveRef.current = onSave;

  // 只在挂载时创建编辑器；切换文件时由父组件用 key 重新挂载，避免每次输入重建 EditorView。
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const view = new EditorView({
      parent: host,
      state: EditorState.create({
        doc: initialValueRef.current,
        extensions: [
          basicSetup,
          markdown(),
          EditorView.lineWrapping,
          EditorView.updateListener.of((update) => {
            if (update.docChanged) onChangeRef.current(update.state.doc.toString());
          }),
          keymap.of([
            {
              key: "Mod-s",
              preventDefault: true,
              run: () => {
                onSaveRef.current();
                return true;
              },
            },
          ]),
        ],
      }),
    });
    return () => view.destroy();
  }, []);

  return <div ref={hostRef} className="h-full overflow-auto bg-background p-4 text-ui-base" />;
}
```

- [ ] **Step 5: 在 MarkdownViewer 中接入编辑模式**

把 `MarkdownViewer` 改为：

```tsx
// packages/ui/src/library/preview/viewers/MarkdownViewer.tsx
import { useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeHighlight from "rehype-highlight";
import rehypeKatex from "rehype-katex";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import { BookOpenIcon, PencilIcon } from "lucide-react";
import "katex/dist/katex.min.css";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { Button } from "@/components/ui/button.js";
import { MarkdownEditor } from "@/library/preview/viewers/MarkdownEditor.js";
import { useMarkdownAutosave } from "@/library/preview/useMarkdownAutosave.js";

const schema = {
  ...defaultSchema,
  tagNames: [
    ...(defaultSchema.tagNames ?? []),
    "math", "semantics", "mrow", "msup", "msub", "msubsup", "mi", "mn", "mo",
    "mfrac", "msqrt", "mroot", "munder", "mover", "munderover", "mtable", "mtr",
    "mtd", "mspace", "mtext", "mstyle", "mpadded", "mphantom", "annotation",
  ],
  attributes: {
    ...defaultSchema.attributes,
    span: [...(defaultSchema.attributes?.span ?? []), "className", "style", "aria-hidden"],
    code: [...(defaultSchema.attributes?.code ?? []), "className"],
  },
};

export function normalizeMarkdownInput(input: string): string {
  let text = input.replace(/(.)\1{200,}/gu, (match, char: string) => `${char.repeat(200)}…[${match.length - 200} chars omitted]`);
  text = text.replace(/\\\[([\s\S]*?)\\\]/gu, (_, body: string) => `$$${body}$$`);
  text = text.replace(/\\\(([\s\S]*?)\\\)/gu, (_, body: string) => `$${body}$`);
  text = text.replace(/^(.+)\n---(\n|$)/gmu, (_, paragraph: string, tail: string) => `${paragraph}\n\n---${tail}`);
  return text;
}

export function MarkdownViewer({
  text,
  fileName,
  onSave,
}: {
  text: string;
  fileName: string;
  onSave?: (content: string) => Promise<void>;
}) {
  const { intl } = useQuinIntl();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(text);
  const { saveNow } = useMarkdownAutosave({
    value: draft,
    delayMs: 800,
    onSave: onSave ?? (async () => undefined),
  });
  const content = useMemo(() => normalizeMarkdownInput(draft), [draft]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      {onSave ? (
        <div className="flex shrink-0 items-center justify-end border-b border-border px-3 py-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              if (editing) void saveNow(draft);
              setEditing((value) => !value);
            }}
          >
            {editing ? <BookOpenIcon className="size-3.5" /> : <PencilIcon className="size-3.5" />}
            {editing ? intl.formatMessage({ id: "library.preview.previewMode" }) : intl.formatMessage({ id: "library.edit" })}
          </Button>
        </div>
      ) : null}
      {editing ? (
        <MarkdownEditor initialValue={draft} onChange={setDraft} onSave={() => void saveNow(draft)} />
      ) : (
        <div className="library-markdown min-h-0 flex-1 overflow-auto bg-background px-6 py-5" data-file-name={fileName}>
          <ReactMarkdown
            remarkPlugins={[remarkGfm, remarkBreaks, remarkMath]}
            rehypePlugins={[rehypeSanitize, rehypeKatex, rehypeHighlight]}
            components={{
              a: ({ href, children }) => (
                <a href={href} target="_blank" rel="noreferrer noopener">
                  {children}
                </a>
              ),
            }}
          >
            {content}
          </ReactMarkdown>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 6: 把保存回调传入查看器**

在 `LibraryFileViewer.tsx` 中，Markdown 分支改为：

```tsx
        <MarkdownViewer
          key={preview.item.id}
          text={preview.text ?? ""}
          fileName={preview.item.name}
          onSave={preview.item.ext === "md" || preview.item.ext === "markdown" ? preview.saveText : undefined}
        />
```

确认 `LibraryPreviewContext.tsx` 已包含 Task 11b 加入的 `saveText?: (content: string) => Promise<void>` 与 provider 参数；若未加则补上。`LibraryPreviewPane` 已把 `saveText={saveText}` 传给 provider。

- [ ] **Step 7: 移除 Tiptap 依赖**

从 `packages/ui/package.json` 移除：
```json
    "@tiptap/core": "3.31.4",
    "@tiptap/extension-code-block-lowlight": "3.31.4",
    "@tiptap/extension-color": "3.31.4",
    "@tiptap/extension-image": "3.31.4",
    "@tiptap/extension-list": "3.31.4",
    "@tiptap/extension-text-style": "3.31.4",
    "@tiptap/markdown": "3.31.4",
    "@tiptap/pm": "3.31.4",
    "@tiptap/react": "3.31.4",
    "@tiptap/starter-kit": "3.31.4"
```

Run: `pnpm install`

- [ ] **Step 8: 删除旧 UI 文件**

保留 `LibraryAddLinkDialog.tsx` 与 `libraryTaskBridge.ts`，删除：

```bash
rm packages/ui/src/library/LibraryCodeBlockToolbar.tsx
rm packages/ui/src/library/LibraryEditorBlockHandle.tsx
rm packages/ui/src/library/LibraryEditorOutline.tsx
rm packages/ui/src/library/LibraryEditorToolbar.tsx
rm packages/ui/src/library/LibraryEntryRow.tsx
rm packages/ui/src/library/LibraryItemLists.tsx
rm packages/ui/src/library/LibraryLocalAssetsPage.tsx
rm packages/ui/src/library/LibraryMarkdownEditor.tsx
rm packages/ui/src/library/LibrarySearchDialog.tsx
rm packages/ui/src/library/LibrarySlashMenuPlugin.tsx
rm packages/ui/src/library/LibraryTiptapImage.ts
rm packages/ui/src/library/libraryPresentation.ts
rm packages/ui/src/library/useLibraryActions.ts
```

- [ ] **Step 9: 清理旧样式与文案**

Run:
```bash
rg -n "quin-library-editor|library-editor-scroll" packages/ui/src/styles.css
```
删除这两个选择器起始的完整样式块。然后新增：

```css
.library-markdown {
  color: var(--color-foreground);
  font-size: var(--text-ui-base);
  line-height: 1.7;
}
.library-markdown h1,
.library-markdown h2,
.library-markdown h3 {
  margin: 1.2em 0 0.6em;
  font-weight: 600;
  line-height: 1.3;
}
.library-markdown h1 { font-size: 1.6em; }
.library-markdown h2 { font-size: 1.35em; }
.library-markdown h3 { font-size: 1.15em; }
.library-markdown p { margin: 0.7em 0; }
.library-markdown ul,
.library-markdown ol { margin: 0.7em 0; padding-inline-start: 1.6em; }
.library-markdown blockquote {
  margin: 0.8em 0;
  border-inline-start: 3px solid var(--color-border);
  padding-inline-start: 1em;
  color: var(--color-foreground-subtle);
}
.library-markdown code {
  border-radius: 4px;
  background: var(--color-surface);
  padding: 0.1em 0.35em;
  font-family: var(--font-mono);
  font-size: 0.92em;
}
.library-markdown pre {
  overflow: auto;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: var(--color-surface);
  padding: 12px 14px;
}
.library-markdown pre code { background: transparent; padding: 0; }
.library-markdown a { color: var(--color-primary); text-decoration: underline; }
.library-markdown img { max-width: 100%; border-radius: 6px; }
.library-markdown table { width: 100%; border-collapse: collapse; }
.library-markdown th,
.library-markdown td { border: 1px solid var(--color-border); padding: 6px 10px; }
```

在 `zh-CN.ts` / `en-US.ts` 中补齐新 key（至少）：

```ts
  "library.nav.search": "搜索",
  "library.nav.recent": "最近",
  "library.nav.localArtifacts": "本地产物",
  "library.section.myFiles": "我的资料",
  "library.section.teamSpace": "团队空间",
  "library.teamSpace.unavailable": "团队空间暂不可用",
  "library.favorites": "我的收藏",
  "library.fileType.document": "文档",
  "library.fileType.spreadsheet": "表格",
  "library.fileType.presentation": "演示",
  "library.fileType.pdf": "PDF",
  "library.fileType.image": "图片",
  "library.fileType.video": "视频",
  "library.fileType.audio": "音频",
  "library.fileType.website": "网页",
  "library.fileType.markdown": "Markdown",
  "library.fileType.code": "代码",
  "library.fileType.archive": "压缩包",
  "library.fileType.other": "其他",
  "library.col.author": "更新人",
  "library.selection.count": "已选 {count} 项",
  "library.preview.videoUnsupported": "当前环境无法播放该视频",
  "library.preview.previewMode": "预览",
```

删除旧 key：`library.editor.*`、`library.slash.*`、`library.codeBlock.*`、`library.outline.*`、`library.undo`、`library.redo`、`library.tab.*`。

- [ ] **Step 10: 运行验证**

Run:
```bash
pnpm vitest run \
  packages/ui/test/libraryFileTypeDetector.test.ts \
  packages/ui/test/libraryPreviewLimits.test.ts \
  packages/ui/test/libraryMagicBytes.test.ts \
  packages/ui/test/libraryFileIcon.test.ts \
  packages/ui/test/libraryFileCategory.test.ts \
  packages/services/test/libraryFavorites.test.ts \
  packages/services/test/mediaPreviewService.test.ts \
  packages/ui/test/libraryViewModel.test.ts \
  packages/ui/test/libraryNavColumn.test.ts \
  packages/ui/test/libraryToolbar.test.ts \
  packages/ui/test/libraryFileList.test.ts \
  packages/ui/test/libraryMainView.test.ts \
  packages/ui/test/libraryFileViewer.test.ts \
  packages/ui/test/libraryMarkdownViewer.test.ts \
  packages/ui/test/libraryImageViewer.test.ts \
  packages/ui/test/libraryCsv.test.ts \
  packages/ui/test/libraryPreviewPane.test.ts \
  packages/ui/test/markdownAutosave.test.ts \
  --project unit
```
Expected: 全部 PASS。

Run: `pnpm typecheck`
Expected: 0 errors（`packages/desktop` 的 6 个基线既有错误除外，见仓库已知债）。

---

## Task 13: WorkBuddy 菜单与悬浮工具栏

**Files:**
- Create: `packages/ui/src/library/LibraryEntryContextMenu.tsx`
- Create: `packages/ui/src/library/preview/viewers/MarkdownSelectionToolbar.tsx`
- Create: `packages/ui/src/library/preview/viewers/MarkdownCodeBlock.tsx`
- Modify: `packages/ui/src/library/LibraryNavColumn.tsx`
- Modify: `packages/ui/src/library/LibraryFileRow.tsx`
- Modify: `packages/ui/src/library/preview/viewers/MarkdownEditor.tsx`
- Modify: `packages/ui/src/library/preview/viewers/MarkdownViewer.tsx`
- Modify: `packages/ui/src/library/LibraryPreviewPane.tsx`
- Test: `packages/ui/test/libraryEntryContextMenu.test.ts`
- Test: `packages/ui/test/libraryMarkdownCodeBlock.test.ts`

**Interfaces:**
- Consumes: `components/ui/context-menu.tsx`、CodeMirror `EditorView`。
- Produces:
  - `LibraryEntryContextMenu({ children, folderOptions, onAction })`
  - `MarkdownSelectionToolbar({ view, onAiEdit, onCopyLink, onComment })`
  - `MarkdownCodeBlock({ children })`

- [ ] **Step 1: 写右键菜单测试**

```tsx
// packages/ui/test/libraryEntryContextMenu.test.ts
// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { LibraryEntryContextMenu } from "@/library/LibraryEntryContextMenu.js";

afterEach(cleanup);

function renderMenu() {
  const onAction = vi.fn();
  render(
    createElement(
      QuinIntlProvider,
      { initialLocale: "zh-CN" },
      createElement(
        LibraryEntryContextMenu,
        {
          folderOptions: [{ id: "fld_root", label: "我的资料", depth: 0 }],
          onAction,
        },
        createElement("button", { type: "button" }, "报告.md"),
      ),
    ),
  );
  fireEvent.contextMenu(screen.getByText("报告.md"));
  return { onAction };
}

describe("LibraryEntryContextMenu", () => {
  it("shows WorkBuddy file actions", () => {
    renderMenu();
    for (const label of ["添加到任务", "重命名", "分享", "复制链接", "移动到", "删除"]) {
      expect(screen.getByText(label)).toBeTruthy();
    }
  });

  it("forwards share and delete", () => {
    const { onAction } = renderMenu();
    fireEvent.click(screen.getByText("分享"));
    expect(onAction).toHaveBeenCalledWith("share");
    fireEvent.contextMenu(screen.getByText("报告.md"));
    fireEvent.click(screen.getByText("删除"));
    expect(onAction).toHaveBeenCalledWith("delete");
  });
});
```

- [ ] **Step 2: 写代码块工具栏测试**

```tsx
// packages/ui/test/libraryMarkdownCodeBlock.test.ts
// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { MarkdownViewer } from "@/library/preview/viewers/MarkdownViewer.js";

afterEach(cleanup);

describe("MarkdownCodeBlock", () => {
  it("renders language, line numbers, wrap and copy controls", () => {
    render(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(MarkdownViewer, {
          text: "```java\nint a = 1;\nint b = 2;\n```",
          fileName: "a.md",
        }),
      ),
    );
    expect(screen.getByText("java")).toBeTruthy();
    expect(screen.getByRole("button", { name: "行号" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "自动换行" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "复制代码" })).toBeTruthy();
  });
});
```

- [ ] **Step 3: 运行测试确认失败**

Run: `pnpm vitest run packages/ui/test/libraryEntryContextMenu.test.ts packages/ui/test/libraryMarkdownCodeBlock.test.ts --project unit`
Expected: FAIL，组件不存在。

- [ ] **Step 4: 实现右键菜单**

```tsx
// packages/ui/src/library/LibraryEntryContextMenu.tsx
import type { ReactNode } from "react";
import {
  FolderInputIcon,
  Link2Icon,
  ListPlusIcon,
  PencilIcon,
  Share2Icon,
  Trash2Icon,
} from "lucide-react";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "@/components/ui/context-menu.js";

export type LibraryEntryMenuAction =
  | "addToTask"
  | "rename"
  | "share"
  | "copyLink"
  | "move"
  | "delete";

export interface LibraryEntryContextMenuProps {
  children: ReactNode;
  folderOptions: ReadonlyArray<{ id: string; label: string; depth: number }>;
  onAction(action: LibraryEntryMenuAction, targetFolderId?: string): void;
}

export function LibraryEntryContextMenu({
  children,
  folderOptions,
  onAction,
}: LibraryEntryContextMenuProps) {
  const { intl } = useQuinIntl();
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem onSelect={() => onAction("addToTask")}>
          <ListPlusIcon />
          {intl.formatMessage({ id: "library.addToTask" })}
        </ContextMenuItem>
        <ContextMenuItem onSelect={() => onAction("rename")}>
          <PencilIcon />
          {intl.formatMessage({ id: "library.menu.rename" })}
        </ContextMenuItem>
        <ContextMenuItem onSelect={() => onAction("share")}>
          <Share2Icon />
          {intl.formatMessage({ id: "library.menu.share" })}
        </ContextMenuItem>
        <ContextMenuItem onSelect={() => onAction("copyLink")}>
          <Link2Icon />
          {intl.formatMessage({ id: "library.preview.copyLink" })}
        </ContextMenuItem>
        <ContextMenuSub>
          <ContextMenuSubTrigger>
            <FolderInputIcon />
            {intl.formatMessage({ id: "library.menu.moveTo" })}
          </ContextMenuSubTrigger>
          <ContextMenuSubContent>
            {folderOptions.map((folder) => (
              <ContextMenuItem
                key={folder.id}
                onSelect={() => onAction("move", folder.id)}
              >
                {folder.label}
              </ContextMenuItem>
            ))}
          </ContextMenuSubContent>
        </ContextMenuSub>
        <ContextMenuSeparator />
        <ContextMenuItem variant="destructive" onSelect={() => onAction("delete")}>
          <Trash2Icon />
          {intl.formatMessage({ id: "library.menu.delete" })}
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}
```

- [ ] **Step 5: 把右键菜单接入左栏与列表行**

在 `LibraryNavColumn` 的 props 增加：

```ts
  folderOptions: ReadonlyArray<{ id: string; label: string; depth: number }>;
  onOpenItem(item: LibraryItem): void;
  onEntryAction(entry: LibraryEntry, action: LibraryEntryMenuAction, targetFolderId?: string): void;
```

在 `renderFolder` 内、子文件夹之后渲染该文件夹直属文件：

```tsx
{tree?.items
  .filter((item) => item.parentId === folder.id)
  .map((item) => (
    <LibraryEntryContextMenu
      key={item.id}
      folderOptions={folderOptions}
      onAction={(action, targetFolderId) =>
        onEntryAction({ kind: "item", ...item }, action, targetFolderId)
      }
    >
      <button
        type="button"
        className="flex h-8 w-full items-center gap-2 rounded-lg ps-8 pe-2 text-left text-ui-base text-foreground-subtle hover:bg-surface-hover hover:text-foreground"
        onClick={() => onOpenItem(item)}
      >
        <LibraryFileIcon fileName={item.name} size={14} />
        <span className="min-w-0 truncate">{item.name}</span>
      </button>
    </LibraryEntryContextMenu>
  ))}
```

在根目录文件夹之后渲染根级文件（同样结构，`ps-3`）。从 `LibraryMainView` 传入 `folderOptions`、`onOpenItem={openPreview}`、`onEntryAction`。

在 `LibraryFileRow` 中把整行包进 `LibraryEntryContextMenu`，并把 `Share2Icon` 分享项加入行内 `⋯` 菜单；`LibraryFileRowAction` 增加 `"share"`，Task 8 的 `handleAction` 增加：

```ts
        case "share":
          void platform.writeClipboardText?.(`file://${item.originalPath}`);
          toast(intl.formatMessage({ id: "library.menu.shareCopied" }));
          break;
```

- [ ] **Step 6: 实现 Markdown 悬浮工具栏**

```tsx
// packages/ui/src/library/preview/viewers/MarkdownSelectionToolbar.tsx
import type { ReactNode } from "react";
import type { EditorView } from "@codemirror/view";
import {
  BoldIcon,
  CodeIcon,
  CopyIcon,
  CopyPlusIcon,
  Heading1Icon,
  Heading2Icon,
  Heading3Icon,
  Heading4Icon,
  Heading5Icon,
  Heading6Icon,
  IndentDecreaseIcon,
  IndentIncreaseIcon,
  ItalicIcon,
  Link2Icon,
  ListChecksIcon,
  ListIcon,
  ListOrderedIcon,
  MessageSquareIcon,
  PilcrowIcon,
  QuoteIcon,
  ScissorsIcon,
  SparklesIcon,
  Trash2Icon,
} from "lucide-react";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { Button } from "@/components/ui/button.js";

export interface MarkdownSelectionToolbarProps {
  view: EditorView | null;
  onAiEdit(text: string): void;
  onCopyLink(): void;
  onComment(): void;
}

function selectionText(view: EditorView): string {
  const range = view.state.selection.main;
  return view.state.sliceDoc(range.from, range.to);
}

function replaceSelection(view: EditorView, text: string): void {
  const range = view.state.selection.main;
  view.dispatch({
    changes: { from: range.from, to: range.to, insert: text },
    selection: { anchor: range.from + text.length },
  });
  view.focus();
}

function wrapSelection(view: EditorView, before: string, after: string): void {
  const range = view.state.selection.main;
  const selected = view.state.sliceDoc(range.from, range.to);
  const text = `${before}${selected || "文本"}${after}`;
  replaceSelection(view, text);
}

function prefixLines(view: EditorView, prefix: string): void {
  const range = view.state.selection.main;
  const lineStart = view.state.doc.lineAt(range.from).from;
  const lineEnd = view.state.doc.lineAt(range.to).to;
  const block = view.state.sliceDoc(lineStart, lineEnd);
  const next = block
    .split("\n")
    .map((line) => (line.startsWith(prefix) ? line.slice(prefix.length) : `${prefix}${line}`))
    .join("\n");
  view.dispatch({
    changes: { from: lineStart, to: lineEnd, insert: next },
    selection: { anchor: lineStart + next.length },
  });
  view.focus();
}

function clearBlockPrefix(view: EditorView): void {
  const range = view.state.selection.main;
  const lineStart = view.state.doc.lineAt(range.from).from;
  const lineEnd = view.state.doc.lineAt(range.to).to;
  const block = view.state.sliceDoc(lineStart, lineEnd);
  const next = block
    .split("\n")
    .map((line) => line.replace(/^(#{1,6}\s+|>\s+|[-*]\s+|\d+\.\s+|-\s+\[[ x]\]\s+)/u, ""))
    .join("\n");
  view.dispatch({
    changes: { from: lineStart, to: lineEnd, insert: next },
    selection: { anchor: lineStart + next.length },
  });
  view.focus();
}

function indentLines(view: EditorView, delta: 1 | -1): void {
  const range = view.state.selection.main;
  const lineStart = view.state.doc.lineAt(range.from).from;
  const lineEnd = view.state.doc.lineAt(range.to).to;
  const block = view.state.sliceDoc(lineStart, lineEnd);
  const next = block
    .split("\n")
    .map((line) => (delta > 0 ? `  ${line}` : line.replace(/^ {1,2}/u, "")))
    .join("\n");
  view.dispatch({
    changes: { from: lineStart, to: lineEnd, insert: next },
    selection: { anchor: lineStart + next.length },
  });
  view.focus();
}

function duplicateSelection(view: EditorView): void {
  const range = view.state.selection.main;
  const selected = view.state.sliceDoc(range.from, range.to);
  replaceSelection(view, `${selected}\n${selected}`);
}

function deleteSelection(view: EditorView): void {
  const range = view.state.selection.main;
  view.dispatch({ changes: { from: range.from, to: range.to, insert: "" } });
  view.focus();
}

function ToolbarButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick(): void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

export function MarkdownSelectionToolbar({
  view,
  onAiEdit,
  onCopyLink,
  onComment,
}: MarkdownSelectionToolbarProps) {
  const { intl } = useQuinIntl();
  if (!view) return null;
  const run = (fn: (target: EditorView) => void) => () => fn(view);
  return (
    <div className="absolute end-3 top-3 z-20 flex max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-0.5 rounded-lg border border-popover-border bg-menu p-1 shadow-md">
      <ToolbarButton label="正文" onClick={run(clearBlockPrefix)}>
        <PilcrowIcon className="size-3.5" />
      </ToolbarButton>
      {[1, 2, 3, 4, 5, 6].map((level) => {
        const Icon = [Heading1Icon, Heading2Icon, Heading3Icon, Heading4Icon, Heading5Icon, Heading6Icon][level - 1]!;
        return (
          <ToolbarButton key={level} label={`H${level}`} onClick={run((target) => prefixLines(target, `${"#".repeat(level)} `))}>
            <Icon className="size-3.5" />
          </ToolbarButton>
        );
      })}
      <ToolbarButton label={intl.formatMessage({ id: "library.editor.bold" })} onClick={run((target) => wrapSelection(target, "**", "**"))}>
        <BoldIcon className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton label={intl.formatMessage({ id: "library.editor.italic" })} onClick={run((target) => wrapSelection(target, "*", "*"))}>
        <ItalicIcon className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton label={intl.formatMessage({ id: "library.editor.bulletList" })} onClick={run((target) => prefixLines(target, "- "))}>
        <ListIcon className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton label={intl.formatMessage({ id: "library.editor.numberList" })} onClick={run((target) => prefixLines(target, "1. "))}>
        <ListOrderedIcon className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton label="任务列表" onClick={run((target) => prefixLines(target, "- [ ] "))}>
        <ListChecksIcon className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton label={intl.formatMessage({ id: "library.editor.quote" })} onClick={run((target) => prefixLines(target, "> "))}>
        <QuoteIcon className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton label={intl.formatMessage({ id: "library.editor.code" })} onClick={run((target) => wrapSelection(target, "`", "`"))}>
        <CodeIcon className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton label="AI 编辑" onClick={() => onAiEdit(selectionText(view))}>
        <SparklesIcon className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton label={intl.formatMessage({ id: "library.editor.indent" })} onClick={run((target) => indentLines(target, 1))}>
        <IndentIncreaseIcon className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton label={intl.formatMessage({ id: "library.editor.outdent" })} onClick={run((target) => indentLines(target, -1))}>
        <IndentDecreaseIcon className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton label={intl.formatMessage({ id: "library.preview.copyLink" })} onClick={onCopyLink}>
        <Link2Icon className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton label="创建副本" onClick={run(duplicateSelection)}>
        <CopyPlusIcon className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton label="复制" onClick={() => void navigator.clipboard.writeText(selectionText(view))}>
        <CopyIcon className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton label="剪切" onClick={() => {
        void navigator.clipboard.writeText(selectionText(view));
        deleteSelection(view);
      }}>
        <ScissorsIcon className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton label="删除" onClick={run(deleteSelection)}>
        <Trash2Icon className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton label="评论" onClick={onComment}>
        <MessageSquareIcon className="size-3.5" />
      </ToolbarButton>
    </div>
  );
}
```

> Markdown 源码态不支持「对齐」；WorkBuddy 的对齐子菜单在本实现中不渲染，避免出现无效操作。

- [ ] **Step 7: 接入 MarkdownEditor**

在 `MarkdownEditor` 中增加：

```tsx
const [view, setView] = useState<EditorView | null>(null);
```

创建 `EditorView` 后 `setView(view)`；卸载时 `setView(null)`。返回值改为：

```tsx
return (
  <div className="relative h-full">
    <div ref={hostRef} className="h-full overflow-auto bg-background p-4 text-ui-base" />
    <MarkdownSelectionToolbar
      view={view}
      onAiEdit={onAiEdit}
      onCopyLink={onCopyLink}
      onComment={onComment}
    />
  </div>
);
```

props 增加：

```ts
  onAiEdit(text: string): void;
  onCopyLink(): void;
  onComment(): void;
```

在 `MarkdownViewer` 中传入：

```tsx
<MarkdownEditor
  initialValue={draft}
  onChange={setDraft}
  onSave={() => void saveNow(draft)}
  onAiEdit={(text) => {
    void navigator.clipboard.writeText(text);
    onToast?.("已复制选中内容，可在对话中粘贴使用");
  }}
  onCopyLink={() => onCopyLink?.()}
  onComment={() => onToast?.("评论功能暂不可用")}
/>
```

`MarkdownViewer` props 增加 `onCopyLink?: () => void`、`onToast?: (message: string) => void`。在 `LibraryPreviewContextValue` 增加：

```ts
  readonly copyLink?: () => void;
  readonly toast?: (message: string) => void;
```

`LibraryPreviewProvider` 增加同名可选 props 并放入 value；`LibraryPreviewPane` 传入：

```tsx
<LibraryPreviewProvider
  item={item}
  saveText={saveText}
  copyLink={() => onCopyLink(item)}
  toast={(message) => toast(message)}
>
```

`LibraryFileViewer` 的 Markdown 分支传入：

```tsx
<MarkdownViewer
  key={preview.item.id}
  text={preview.text ?? ""}
  fileName={preview.item.name}
  onSave={preview.item.ext === "md" || preview.item.ext === "markdown" ? preview.saveText : undefined}
  onCopyLink={preview.copyLink}
  onToast={preview.toast}
/>
```

- [ ] **Step 8: 实现代码块工具栏**

```tsx
// packages/ui/src/library/preview/viewers/MarkdownCodeBlock.tsx
import { Children, useState, type ReactElement, type ReactNode } from "react";
import { CheckIcon, CopyIcon, ListOrderedIcon, SparklesIcon, MessageSquareIcon, WrapTextIcon } from "lucide-react";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { Button } from "@/components/ui/button.js";
import { cn } from "@/components/lib/utils.js";

function readCodeMeta(children: ReactNode): { language: string; code: string } {
  const child = Children.toArray(children)[0];
  if (!child || typeof child !== "object" || !("props" in child)) {
    return { language: "text", code: "" };
  }
  const props = (child as ReactElement<{ className?: string; children?: ReactNode }>).props;
  const match = /language-([\w-]+)/u.exec(props.className ?? "");
  const code = typeof props.children === "string" ? props.children : "";
  return { language: match?.[1] ?? "text", code: code.replace(/\n$/u, "") };
}

export function MarkdownCodeBlock({ children }: { children: ReactNode }) {
  const { intl } = useQuinIntl();
  const [showLineNumbers, setShowLineNumbers] = useState(true);
  const [wrap, setWrap] = useState(false);
  const [copied, setCopied] = useState(false);
  const { language, code } = readCodeMeta(children);
  return (
    <div className="my-4 overflow-hidden rounded-lg border border-border">
      <div className="flex items-center gap-1 border-b border-border bg-surface px-2 py-1">
        <span className="text-ui-xs font-medium text-foreground-subtle">{language}</span>
        <div className="ms-auto flex items-center gap-0.5">
          <Button type="button" variant="ghost" size="icon-xs" aria-label="行号" title="行号" onClick={() => setShowLineNumbers((value) => !value)}>
            <ListOrderedIcon className="size-3.5" />
          </Button>
          <Button type="button" variant="ghost" size="icon-xs" aria-label="自动换行" title="自动换行" onClick={() => setWrap((value) => !value)}>
            <WrapTextIcon className="size-3.5" />
          </Button>
          <Button type="button" variant="ghost" size="icon-xs" aria-label="复制代码" title="复制代码" onClick={() => {
            void navigator.clipboard.writeText(code);
            setCopied(true);
            setTimeout(() => setCopied(false), 1200);
          }}>
            {copied ? <CheckIcon className="size-3.5" /> : <CopyIcon className="size-3.5" />}
          </Button>
        </div>
      </div>
      <div className="flex max-h-[70vh] overflow-auto">
        {showLineNumbers ? (
          <pre aria-hidden="true" className="shrink-0 select-none border-e border-border bg-surface/60 px-2 py-3 text-end font-mono text-ui-xs leading-6 text-foreground-subtlest">
            {code.split("\n").map((_, index) => `${index + 1}\n`).join("")}
          </pre>
        ) : null}
        <pre className={cn("min-w-0 flex-1 p-3", wrap && "whitespace-pre-wrap break-words")}>
          {children}
        </pre>
      </div>
    </div>
  );
}
```

在 `MarkdownViewer` 的 `components` 中加入：

```tsx
pre: ({ children }) => <MarkdownCodeBlock>{children}</MarkdownCodeBlock>,
```

- [ ] **Step 9: 补齐预览顶栏分享/固定**

在 `LibraryPreviewPane` 顶栏增加：

```tsx
<Button type="button" variant="ghost" size="icon-sm" aria-label="固定" title="固定" onClick={() => setPinned((value) => !value)}>
  <PinIcon className={pinned ? "size-4 text-primary" : "size-4"} />
</Button>
<Button type="button" variant="ghost" size="icon-sm" aria-label="分享" title="分享" onClick={() => onCopyLink(item)}>
  <Share2Icon className="size-4" />
</Button>
```

增加本地状态 `const [pinned, setPinned] = useState(false);`。`onCopyLink` 已从主视图传入；分享与复制链接复用同一动作。

- [ ] **Step 10: 补充文案**

在 `zh-CN.ts` / `en-US.ts` 增加：

```ts
  "library.menu.share": "分享",
  "library.menu.shareCopied": "分享链接已复制",
  "library.editor.bold": "加粗",
  "library.editor.italic": "斜体",
  "library.editor.bulletList": "项目符号列表",
  "library.editor.numberList": "编号列表",
  "library.editor.quote": "引用",
  "library.editor.code": "行内代码",
  "library.editor.indent": "增加缩进",
  "library.editor.outdent": "减少缩进",
```

- [ ] **Step 11: 运行测试**

Run:
```bash
pnpm vitest run \
  packages/ui/test/libraryEntryContextMenu.test.ts \
  packages/ui/test/libraryMarkdownCodeBlock.test.ts \
  --project unit
```
Expected: PASS。

Run: `pnpm typecheck`
Expected: 0 errors（基线既有错误除外）。

---

## Self-Review

**规格覆盖检查：**

- 文件类型识别 / 体积阈值 / 魔数嗅探 → Task 1。
- lucide 图标 / 12 项筛选 → Task 2。
- 收藏、最近打开、索引迁移 → Task 3。
- 本地文件 URL 读取 → Task 4。
- 列表分组 / 筛选 / 排序 → Task 5。
- WorkBuddy 内部左栏 + 工具栏 → Task 6。
- 列表行 / 多选 → Task 7。
- 主视图（左栏 + 列表态 / 预览态） → Task 8。
- 预览上下文 / 资源读取 / 分发器 → Task 9。
- 文本 / Markdown / 代码 → Task 10。
- 图片 / PDF / Office / 媒体 / HTML → Task 11。
- 预览态容器 → Task 11b。
- Markdown 编辑 + 旧 UI 清理 → Task 12。
- WorkBuddy 文件右键菜单、Markdown 悬浮工具栏、代码块工具栏、预览顶栏分享/固定 → Task 13。
- 云文件、配额、腾讯文档 SDK、分享矩阵、Miora/Ardot、团队空间后端 → 设计文档 §12 非目标；分享/评论以本地复制链接或提示降级，不伪造云端能力。
- WorkBuddy 的 WYSIWYG 编辑器内核不可用：格式工具栏作用于 CodeMirror 源码编辑态；渲染态提供代码块工具栏与只读操作。

**类型一致性检查：**

- `LibraryItem.favorite` 在 Task 3 定义，后续所有测试 fixture 均已包含。
- `LibraryPreviewContextValue` 在 Task 9 定义；Task 11b 追加可选 `saveText`，Task 12 的 MarkdownViewer 使用该字段。
- `LibraryFileGroup` 在 Task 5 定义，Task 7/8 使用。
- `LibraryFileRowAction` 在 Task 7 定义，Task 8 使用。
- `resolveLibraryFileIcon` / `LibraryFileIcon` 在 Task 2 定义，Task 7/11b 使用。

**已知执行注意点：**

- `useLibraryCommands` 已改为接受 `ILibraryService | null` 并在每个命令内早退；`LibraryMainView` 直接传入 `library`。
- `LibraryFileList` 的 `onOpenFolder(group.key)` 中 `group.key` 可能是 `"root"`，Task 8 已处理。
- `PreviewPaneOfficeXlsxContent` 的 `isDark` 用 `document.documentElement.classList.contains("dark")` 获取；如需响应主题切换，后续可改为 `useTheme()`。
- `ImageViewer` 的旋转/镜像按钮文案目前用中文硬编码，执行时迁入 i18n key；测试只断言按钮存在。
