import { useEffect, useMemo, useState } from "react";
import type { IServiceAccessor, LibraryItem } from "@quin/services";
import { detectFileType } from "@/library/preview/fileTypeDetector.js";
import { sniffBlobForTextContent } from "@/library/preview/magicBytes.js";
import { resolveOversized } from "@/library/preview/previewLimits.js";
import {
  applySniffedType,
  readFullPreviewText,
  readSnapshotHead,
  SNIFF_HEAD_BYTES,
  sniffSnapshotPatch,
  sniffTextPatch,
} from "@/library/preview/resourceSniff.js";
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

/**
 * 可直接按文本读取的扩展名。
 * HTML/Markdown 在 `fileTypeDetector` 里分别归到 code/document，但预览读取时仍是文本。
 */
const TEXT_EXTENSIONS: ReadonlySet<string> = new Set([
  "md", "markdown", "mdx", "txt", "log", "csv", "tsv",
  "json", "jsonl", "yaml", "yml", "toml", "ini", "env", "xml", "xhtml",
  "html", "htm", "mhtml", "css", "scss", "less", "styl",
  "js", "mjs", "cjs", "jsx", "ts", "tsx", "vue", "svelte", "astro",
  "py", "java", "go", "php", "rb", "rs", "cs", "kt", "c", "cpp", "h", "hpp",
  "m", "swift", "dart", "lua", "r", "graphql", "gql", "proto",
  "sh", "bash", "zsh", "fish", "bat", "cmd", "ps1", "dockerfile",
  "sql", "diff", "patch", "wxml", "wxss", "scala", "ex", "exs", "erl",
  "pas", "vb", "asm",
]);

/** wasm 虽归入 code，但内容为二进制，必须走 arrayBuffer。 */
function isTextLike(detected: DetectedFileType): boolean {
  if (detected.contentType === "code" && detected.extension !== "wasm") return true;
  // README / LICENSE / Dockerfile 等无扩展名文件在检测层可预览（document），
  // 预览读取必须按文本处理，否则会进入「不支持」分支。
  if (detected.extension === "") return detected.contentType !== "snapshot";
  return TEXT_EXTENSIONS.has(detected.extension);
}

function decodeBase64(dataBase64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(dataBase64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

function toArrayBuffer(bytes: Uint8Array<ArrayBuffer>): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
}

function toDataUrl(mediaType: string, dataBase64: string): string {
  return `data:${mediaType};base64,${dataBase64}`;
}

/** 二进制转 base64；分块拼接避免大文件触发参数上限。 */
function bytesToBase64(bytes: Uint8Array<ArrayBuffer>): string {
  let binary = "";
  const CHUNK_SIZE = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += CHUNK_SIZE) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + CHUNK_SIZE));
  }
  return btoa(binary);
}

type ResourcePatch = Partial<LibraryResourceState> & { status: LibraryViewerStatus };

/**
 * 对已读入的二进制做一次魔数/文本嗅探，纠正误扩展名。
 *
 * 只在二进制读取分支调用一次；返回 null 表示内容与声明一致，沿用原读取结果。
 * - 实际是文本/代码：解码文本并切换到对应扩展名；
 * - 实际是 SVG：转成 `data:image/svg+xml;base64,...` 交给图片查看器；
 * - 其他情况：至少更新 detected，同时保留原始 bytes。
 */
async function sniffBinaryPatch(
  bytes: Uint8Array<ArrayBuffer>,
  declared: DetectedFileType,
): Promise<ResourcePatch | null> {
  const sniffed = await sniffBlobForTextContent(new Blob([bytes]), declared.contentType);
  if (!sniffed) return null;
  const detected = applySniffedType(declared, sniffed);
  if (sniffed.actualType === "code") {
    return {
      status: "ready",
      detected,
      text: new TextDecoder().decode(bytes),
      bytes: null,
      url: null,
      mediaType: null,
    };
  }
  if (sniffed.actualType === "snapshot" && sniffed.actualExtension === "svg") {
    return {
      status: "ready",
      detected,
      text: null,
      bytes: null,
      url: toDataUrl("image/svg+xml", bytesToBase64(bytes)),
      mediaType: "image/svg+xml",
    };
  }
  return { status: "ready", detected, text: null, bytes: toArrayBuffer(bytes), url: null };
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

function toErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function createInitialState(detected: DetectedFileType): LibraryResourceState {
  return {
    status: "loading",
    detected,
    text: null,
    bytes: null,
    url: null,
    mediaType: null,
    error: null,
    oversizedLimit: null,
  };
}

/**
 * 读取当前资料库条目的预览资源：文本、二进制、本地 URL 或 data URL。
 *
 * 关键约束：
 * - 空文件 / 超限 / 不支持的格式在发起任何读取之前就进入终态；
 * - 文本走 `fetch(localUrl).text()`，二进制走 `arrayBuffer()`；
 * - 仅文本 / 二进制的 fetch 失败才回退 `readBinaryPreview`，图片、音视频与 PDF 不回退；
 * - PDF 只把本地 URL 或 data URL 交给查看器，由协议层按 Range 拉取，绝不整档读入；
 * - 读取被取消（组件卸载 / 条目切换）后不再回退读取。
 */
export function useLibraryResource(
  item: LibraryItem,
  services: IServiceAccessor,
): LibraryResourceState {
  const detected = useMemo(() => {
    // 新建文档的名称可能不带扩展名（如「未命名文档」），此时用条目自身的 ext 兜底，
    // 否则会被当成无扩展名 document，Markdown/CSV 预览器都不会命中。
    const byName = detectFileType(item.name);
    if (byName.extension || !item.ext) return byName;
    return detectFileType(`${item.name}.${item.ext}`);
  }, [item.ext, item.name]);
  const [state, setState] = useState<LibraryResourceState>(() => createInitialState(detected));

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    setState(createInitialState(detected));

    const set = (next: Partial<LibraryResourceState> & { status: LibraryViewerStatus }) => {
      if (!cancelled) setState((current) => ({ ...current, ...next }));
    };

    if (!detected.isPreviewable) {
      set({ status: "unsupported" });
      return () => controller.abort();
    }

    if (item.size <= 0) {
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

    const fail = (error: unknown) => {
      // 取消/卸载触发的 AbortError 不是读取失败，不能写 error 态。
      if (cancelled || controller.signal.aborted || isAbortError(error)) return;
      set({ status: "error", error: toErrorMessage(error) });
    };

    /**
     * fetch(quin-media://) 在旧 Electron / 远程环境可能不可用时的回退通道。
     * 只服务于文本 / 二进制读取分支；图片、音视频与 PDF 不得回退成 bytes（避免假成功）。
     */
    const fallbackToBinaryPreview = async (cause: unknown) => {
      try {
        const fileService = services.fileService;
        if (!fileService) throw cause;
        const preview = await fileService.readBinaryPreview({ path: item.originalPath });
        if (cancelled) return;
        const bytes = decodeBase64(preview.dataBase64);
        if (isTextLike(detected)) {
          const text = new TextDecoder().decode(bytes);
          set(sniffTextPatch(text, detected) ?? { status: "ready", text });
        } else {
          const patch = await sniffBinaryPatch(bytes, detected);
          set(patch ?? { status: "ready", bytes: toArrayBuffer(bytes) });
        }
      } catch (fallbackError) {
        // 回退也失败时报告回退通道的错误，便于定位真实原因。
        fail(fallbackError);
      }
    };

    /** 通过 quin-media:// 读取文本或二进制，仅此分支在 fetch 失败时走回退。 */
    const readFetchedPreview = async (url: string) => {
      try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error(`读取文件失败：HTTP ${response.status}`);
        if (isTextLike(detected)) {
          const text = await response.text();
          set(sniffTextPatch(text, detected) ?? { status: "ready", text, url });
        } else {
          const bytes = new Uint8Array(await response.arrayBuffer());
          const patch = await sniffBinaryPatch(bytes, detected);
          set(patch ?? { status: "ready", bytes: toArrayBuffer(bytes), url });
        }
      } catch (error) {
        // 取消/卸载触发的 AbortError 不是读取失败，不能再走回退通道。
        if (cancelled || controller.signal.aborted || isAbortError(error)) return;
        await fallbackToBinaryPreview(error);
      }
    };

    const run = async () => {
      const mediaPreview = services.mediaPreviewService;
      const fileService = services.fileService;
      if (!mediaPreview || !fileService) throw new Error("预览服务不可用");

      if (detected.contentType === "snapshot") {
        const prepared = await mediaPreview.prepareFile({ path: item.originalPath });
        if (prepared.kind !== "inline") {
          // 普通图片仍使用原 URL；只有头部嗅探发现伪装内容时才改写资源形态。
          const head = await readSnapshotHead(
            prepared.url,
            item.size,
            controller.signal,
          );
          if (!head) {
            set({ status: "ready", url: prepared.url, mediaType: prepared.mediaType });
            return;
          }
          const readText = () =>
            head.complete
              ? Promise.resolve(new TextDecoder().decode(head.bytes))
              : readFullPreviewText(prepared.url, item.size, controller.signal);
          const patch = await sniffSnapshotPatch({
            headBytes: head.bytes,
            declared: detected,
            readText,
            originalUrl: prepared.url,
            originalMediaType: prepared.mediaType,
          });
          set(patch ?? { status: "ready", url: prepared.url, mediaType: prepared.mediaType });
          return;
        }
        // prepareFile 的 inline 结果统一标记为 octet-stream，图片需要真实 MIME 才能展示。
        const preview = await fileService.readMediaPreview({ path: item.originalPath });
        const bytes = decodeBase64(preview.dataBase64);
        const originalUrl = toDataUrl(preview.mediaType, preview.dataBase64);
        const patch = await sniffSnapshotPatch({
          headBytes: bytes.slice(0, SNIFF_HEAD_BYTES),
          declared: detected,
          readText: async () => new TextDecoder().decode(bytes),
          originalUrl,
          originalMediaType: preview.mediaType,
        });
        set(
          patch ?? {
            status: "ready",
            url: originalUrl,
            mediaType: preview.mediaType,
          },
        );
        return;
      }

      if (detected.contentType === "video" || detected.contentType === "audio") {
        const prepared = await mediaPreview.prepare({
          path: item.originalPath,
          expectedKind: detected.contentType,
        });
        if (prepared.kind !== "inline") {
          set({ status: "ready", url: prepared.url, mediaType: prepared.mediaType });
          return;
        }
        set({
          status: "ready",
          url: toDataUrl(prepared.mediaType, prepared.dataBase64),
          mediaType: prepared.mediaType,
        });
        return;
      }

      const prepared = await mediaPreview.prepareFile({ path: item.originalPath });
      const isPdf = detected.extension === "pdf";
      if (prepared.kind !== "inline") {
        // PDF 直接交给 pdf.js，由协议层按 Range 拉取，避免整档读入。
        if (isPdf) {
          set({ status: "ready", url: prepared.url });
          return;
        }
        await readFetchedPreview(prepared.url);
        return;
      }

      // PDF inline 同样不整档解码：直接以 data URL 交给 PDF 查看器。
      if (isPdf) {
        set({
          status: "ready",
          url: toDataUrl("application/pdf", prepared.dataBase64),
          mediaType: "application/pdf",
        });
        return;
      }

      const bytes = decodeBase64(prepared.dataBase64);
      if (prepared.mediaType.startsWith("text/") || isTextLike(detected)) {
        const text = new TextDecoder().decode(bytes);
        set(sniffTextPatch(text, detected) ?? { status: "ready", text });
      } else {
        const patch = await sniffBinaryPatch(bytes, detected);
        set(patch ?? { status: "ready", bytes: toArrayBuffer(bytes) });
      }
    };

    // 快照 / 媒体 / 预览服务缺失等错误直接进入 error，不回退读取。
    run().catch(fail);

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [detected, item.id, item.originalPath, item.size, services.fileService, services.mediaPreviewService]);

  return state;
}
