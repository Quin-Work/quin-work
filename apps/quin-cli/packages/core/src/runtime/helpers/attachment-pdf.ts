import { READ_PDF_NATIVE_MAX_PAGES } from "@quin/contracts";
import { PdfDocumentPortError, traceContextToLogContext } from "../deps.js";
import type { Logger, PdfDocumentPort, ToolArtifactStorePort, TraceContext } from "../deps.js";
import { base64PayloadByteLength, isStrictBase64Payload } from "./attachment-data-url.js";

export const PDF_INPUT_MAX_BYTES = 20 * 1024 * 1024;

export function parseInlinePdfDataUrl(
  dataUrl: string,
): { mediaType: "application/pdf"; sizeBytes: number; bytes: Buffer } | undefined {
  const commaIndex = dataUrl.indexOf(",");
  if (dataUrl.slice(0, "data:".length).toLowerCase() !== "data:" || commaIndex < 0) {
    return undefined;
  }
  const headerParts = dataUrl.slice("data:".length, commaIndex).split(";");
  const mediaType = headerParts.shift()?.trim().toLowerCase();
  const payload = dataUrl.slice(commaIndex + 1);
  if (
    mediaType !== "application/pdf" ||
    headerParts.at(-1)?.trim().toLowerCase() !== "base64" ||
    !isStrictBase64Payload(payload)
  ) {
    return undefined;
  }
  const bytes = Buffer.from(payload, "base64");
  if (!isPdfBytes(bytes)) return undefined;
  return {
    mediaType: "application/pdf",
    sizeBytes: base64PayloadByteLength(payload),
    bytes,
  };
}

export function isPdfBytes(bytes: Uint8Array): boolean {
  return (
    bytes.byteLength >= 5 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  );
}

export type PdfAttachmentPageCountOptions = {
  abortSignal?: AbortSignal;
  attachmentIndex?: number;
  artifactStore?: ToolArtifactStorePort;
  logger?: Logger;
  pdfDocumentPort?: PdfDocumentPort;
  traceContext: TraceContext;
};

export type PdfAttachmentPageCountTarget =
  | { kind: "local_path"; filePath: string }
  | { kind: "artifact"; uri: string };

/**
 * 附件 PDF 的页数，供请求前判断能否整份发送，来源与 Read 工具相同（pdfinfo）。
 * 取不到时返回 undefined，调用方照常整份发送（fail-open）：未配置端口、pdfinfo 缺失或对
 * 加密/损坏文件失败，都不能让此前可发送的 PDF 附件失败。取消按取消上抛。
 */
export async function readPdfAttachmentPageCount(
  target: PdfAttachmentPageCountTarget,
  options: PdfAttachmentPageCountOptions,
): Promise<number | undefined> {
  if (!options.pdfDocumentPort) return undefined;
  const filePath = await resolvePdfPageCountFile(target, options);
  if (filePath === undefined) return undefined;
  try {
    const pageCount = await options.pdfDocumentPort.getPageCount(
      { filePath, trace: options.traceContext },
      { signal: options.abortSignal },
    );
    if (pageCount !== undefined && Number.isSafeInteger(pageCount) && pageCount > 0) {
      logPdfPageLimitExceeded(options, target.kind, pageCount);
      return pageCount;
    }
    logPdfPageCountUnavailable(options, target.kind, "pdfinfo");
    return undefined;
  } catch (error) {
    if (isPdfPageCountCancelled(error, options.abortSignal)) throw error;
    logPdfPageCountUnavailable(options, target.kind, "pdfinfo", error);
    return undefined;
  }
}

/** 页数未知时不写 pageCount 字段，而不是写成 undefined。 */
export function pdfPageCountField(pageCount: number | undefined): { pageCount?: number } {
  return pageCount === undefined ? {} : { pageCount };
}

function isPdfPageCountCancelled(error: unknown, abortSignal: AbortSignal | undefined): boolean {
  return error instanceof PdfDocumentPortError
    ? error.code === "cancelled"
    : Boolean(abortSignal?.aborted);
}

async function resolvePdfPageCountFile(
  target: PdfAttachmentPageCountTarget,
  options: PdfAttachmentPageCountOptions,
): Promise<string | undefined> {
  if (target.kind === "local_path") return target.filePath;
  const artifactStore = options.artifactStore;
  if (!artifactStore?.ensureMediaAttachmentPath) return undefined;
  try {
    const result = await artifactStore.ensureMediaAttachmentPath({
      mediaType: "application/pdf",
      uri: target.uri,
    });
    if (result.status === "ready" && result.path.trim()) return result.path;
    logPdfPageCountUnavailable(options, target.kind, "ensure_path");
    return undefined;
  } catch (error) {
    if (isPdfPageCountCancelled(error, options.abortSignal)) throw error;
    logPdfPageCountUnavailable(options, target.kind, "ensure_path", error);
    return undefined;
  }
}

function logPdfPageCountUnavailable(
  options: PdfAttachmentPageCountOptions,
  kind: PdfAttachmentPageCountTarget["kind"],
  stage: "pdfinfo" | "ensure_path",
  error?: unknown,
): void {
  options.logger?.warn("PDF attachment page count unavailable; the PDF will be sent whole", {
    ...traceContextToLogContext(options.traceContext),
    attachmentIndex: options.attachmentIndex,
    error: error === undefined ? undefined : error instanceof Error ? error.message : String(error),
    event: "turn.attachment.pdf_page_count_unavailable",
    kind,
    module: "core.runtime",
    stage,
  });
}

function logPdfPageLimitExceeded(
  options: PdfAttachmentPageCountOptions,
  kind: PdfAttachmentPageCountTarget["kind"],
  pageCount: number,
): void {
  if (pageCount <= READ_PDF_NATIVE_MAX_PAGES) return;
  options.logger?.info("PDF attachment exceeds the whole-input page limit", {
    ...traceContextToLogContext(options.traceContext),
    attachmentIndex: options.attachmentIndex,
    event: "turn.attachment.pdf_page_limit_exceeded",
    kind,
    limit: READ_PDF_NATIVE_MAX_PAGES,
    module: "core.runtime",
    pageCount,
  });
}
