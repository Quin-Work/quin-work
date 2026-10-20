import { lazy, Suspense, type ReactNode } from "react";
import { useLibraryPreview } from "@/library/preview/LibraryPreviewContext.js";
import {
  LibraryViewerBinaryUnsupported,
  LibraryViewerEmpty,
  LibraryViewerError,
  LibraryViewerLoading,
  LibraryViewerOversized,
  LibraryViewerUnsupported,
} from "@/library/preview/states/LibraryViewerStates.js";
import type { DetectedFileType } from "@/library/preview/types.js";

const TextViewer = lazy(() =>
  import("@/library/preview/viewers/TextViewer.js").then((module) => ({
    default: module.TextViewer,
  })),
);

const MarkdownViewer = lazy(() =>
  import("@/library/preview/viewers/MarkdownViewer.js").then((module) => ({
    default: module.MarkdownViewer,
  })),
);

const HtmlViewer = lazy(() =>
  import("@/library/preview/viewers/HtmlViewer.js").then((module) => ({
    default: module.HtmlViewer,
  })),
);

const CodeViewer = lazy(() =>
  import("@/library/preview/viewers/CodeViewer.js").then((module) => ({
    default: module.CodeViewer,
  })),
);

const ImageViewer = lazy(() =>
  import("@/library/preview/viewers/ImageViewer.js").then((module) => ({
    default: module.ImageViewer,
  })),
);

const PdfViewer = lazy(() =>
  import("@/library/preview/viewers/PdfViewer.js").then((module) => ({
    default: module.PdfViewer,
  })),
);

const DocxViewer = lazy(() =>
  import("@/library/preview/viewers/DocxViewer.js").then((module) => ({
    default: module.DocxViewer,
  })),
);

const SheetViewer = lazy(() =>
  import("@/library/preview/viewers/SheetViewer.js").then((module) => ({
    default: module.SheetViewer,
  })),
);

const CsvSheetViewer = lazy(() =>
  import("@/library/preview/viewers/CsvSheetViewer.js").then((module) => ({
    default: module.CsvSheetViewer,
  })),
);

const PptxViewer = lazy(() =>
  import("@/library/preview/viewers/PptxViewer.js").then((module) => ({
    default: module.PptxViewer,
  })),
);

const VideoViewer = lazy(() =>
  import("@/library/preview/viewers/VideoViewer.js").then((module) => ({
    default: module.VideoViewer,
  })),
);

const AudioViewer = lazy(() =>
  import("@/library/preview/viewers/AudioViewer.js").then((module) => ({
    default: module.AudioViewer,
  })),
);

const UnsupportedViewer = lazy(() =>
  import("@/library/preview/viewers/UnsupportedViewer.js").then((module) => ({
    default: module.UnsupportedViewer,
  })),
);

/** 预览器种类。 */
export type LibraryViewerKind =
  | "markdown"
  | "html"
  | "text"
  | "code"
  | "image"
  | "video"
  | "audio"
  | "pdf"
  | "docx"
  | "sheet"
  | "csv"
  | "pptx"
  | "unsupported";

/**
 * 纯函数：根据检测结果与已读取到的资源形态决定使用哪个查看器。
 *
 * 扩展名优先于 contentType：Markdown 在检测层归 document，HTML 归 code，
 * 只看 contentType 会漏掉这两条分支。资源形态（文本 / 二进制 / URL）不满足
 * 对应查看器要求时回落到 `unsupported`，由分发器展示统一兜底。
 */
export function resolveLibraryViewerKind(
  detected: DetectedFileType,
  hasText: boolean,
  hasBytes: boolean,
  hasUrl: boolean,
): LibraryViewerKind {
  const extension = detected.extension;

  if (extension === "md" || extension === "markdown" || extension === "mdx") {
    return hasText ? "markdown" : "unsupported";
  }
  if (
    extension === "html" ||
    extension === "htm" ||
    extension === "xhtml" ||
    extension === "mhtml"
  ) {
    return hasText ? "html" : "unsupported";
  }
  if (extension === "pdf") return hasUrl ? "pdf" : "unsupported";
  if (extension === "docx") return hasBytes ? "docx" : "unsupported";
  if (extension === "xlsx" || extension === "xls") return hasBytes ? "sheet" : "unsupported";
  if (extension === "csv" || extension === "tsv") return hasText ? "csv" : "unsupported";
  if (extension === "pptx") return hasBytes ? "pptx" : "unsupported";

  switch (detected.contentType) {
    case "snapshot":
      return hasUrl ? "image" : "unsupported";
    case "video":
      return hasUrl ? "video" : "unsupported";
    case "audio":
      return hasUrl ? "audio" : "unsupported";
    case "code":
      // wasm 归入 code 但内容是二进制，读取层不会产出文本。
      return hasText ? "code" : "unsupported";
    case "document":
      return hasText ? "text" : "unsupported";
    default:
      return "unsupported";
  }
}

/** 统一给懒加载查看器包一层 Suspense。 */
function withSuspense(children: ReactNode) {
  return <Suspense fallback={<LibraryViewerLoading />}>{children}</Suspense>;
}

export function LibraryFileViewer() {
  const preview = useLibraryPreview();

  if (preview.status === "loading") return <LibraryViewerLoading />;
  if (preview.status === "error") return <LibraryViewerError message={preview.error} />;
  if (preview.status === "empty") {
    const extension = preview.detected.extension;
    if (extension === "md" || extension === "markdown") {
      return withSuspense(
        <MarkdownViewer
          key={preview.item.id}
          text=""
          fileName={preview.item.name}
          onSave={preview.saveText}
          resolveImageSrc={preview.resolveAsset}
          onCopyLink={preview.copyLink}
          openExternalUrl={preview.openExternalUrl}
          {...(preview.writeAsset ? { writeAsset: preview.writeAsset } : {})}
          {...(preview.aiEdit ? { onAiEdit: preview.aiEdit } : {})}
          onToast={preview.toast}
          updatedAt={preview.item.updatedAt}
        />,
      );
    }
    return <LibraryViewerEmpty />;
  }
  if (preview.status === "oversized") return <LibraryViewerOversized limit={preview.oversizedLimit} />;
  if (preview.status === "unsupported") return <LibraryViewerUnsupported />;

  const kind = resolveLibraryViewerKind(
    preview.detected,
    preview.text !== null,
    preview.bytes !== null,
    preview.url !== null,
  );

  switch (kind) {
    case "markdown":
      return withSuspense(
        <MarkdownViewer
          key={preview.item.id}
          text={preview.text ?? ""}
          fileName={preview.item.name}
          onSave={
            preview.item.ext === "md" || preview.item.ext === "markdown"
              ? preview.saveText
              : undefined
          }
          resolveImageSrc={preview.resolveAsset}
          onCopyLink={preview.copyLink}
          openExternalUrl={preview.openExternalUrl}
          {...(preview.writeAsset ? { writeAsset: preview.writeAsset } : {})}
          {...(preview.aiEdit ? { onAiEdit: preview.aiEdit } : {})}
          onToast={preview.toast}
          updatedAt={preview.item.updatedAt}
        />,
      );
    case "html":
      return withSuspense(<HtmlViewer text={preview.text ?? ""} fileName={preview.item.name} />);
    case "code":
      return withSuspense(
        <CodeViewer text={preview.text ?? ""} fileName={preview.item.name} />,
      );
    case "text":
      return withSuspense(
        <TextViewer text={preview.text ?? ""} fileName={preview.item.name} />,
      );
    case "image":
      return withSuspense(<ImageViewer url={preview.url ?? ""} fileName={preview.item.name} />);
    case "video":
      return withSuspense(<VideoViewer url={preview.url ?? ""} fileName={preview.item.name} />);
    case "audio":
      return withSuspense(<AudioViewer url={preview.url ?? ""} fileName={preview.item.name} />);
    case "pdf":
      return withSuspense(<PdfViewer url={preview.url ?? ""} />);
    case "docx":
      if (!preview.bytes) break;
      return withSuspense(
        <DocxViewer
          bytes={preview.bytes}
          fileName={preview.item.name}
          onOpenExternal={preview.openExternalUrl}
        />,
      );
    case "sheet":
      if (!preview.bytes) break;
      return withSuspense(
        <SheetViewer
          bytes={preview.bytes}
          fileName={preview.item.name}
          isDark={readIsDarkTheme()}
          onOpenExternal={preview.openExternalUrl}
        />,
      );
    case "csv":
      return withSuspense(
        <CsvSheetViewer text={preview.text ?? ""} fileName={preview.item.name} />,
      );
    case "pptx":
      if (!preview.bytes) break;
      return withSuspense(
        <PptxViewer
          bytes={preview.bytes}
          fileName={preview.item.name}
          onOpenExternal={preview.openExternalUrl}
        />,
      );
    default:
      break;
  }

  // wasm 等在检测层归入 code、但只有二进制内容的格式，保留专用提示。
  if (preview.detected.extension === "wasm") return <LibraryViewerBinaryUnsupported />;

  // 未接入的格式若还有可渲染文本（如图表源码），回落为纯文本而不是直接报不支持。
  if (preview.text !== null) {
    return withSuspense(<TextViewer text={preview.text} fileName={preview.item.name} />);
  }

  return withSuspense(<UnsupportedViewer fileName={preview.item.name} />);
}

/** 表格查看器需要提前知道主题，避免 react-xlsx 首帧白底闪烁。 */
function readIsDarkTheme(): boolean {
  return typeof document !== "undefined" && document.documentElement.classList.contains("dark");
}
