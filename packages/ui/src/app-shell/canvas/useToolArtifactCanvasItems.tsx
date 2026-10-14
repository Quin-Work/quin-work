import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ToolArtifactListItem } from "@luan/shared";
import { useLuanIntl } from "@/i18n/IntlProvider.js";
import { useLocaleFormatters } from "@/i18n/formatters.js";
import { logger } from "@/logger.js";
import { useToolArtifactsService } from "@/hooks/useToolArtifactsService.js";
import { useToolArtifactImageReader } from "@/hooks/useToolArtifactImageReader.js";
import type { CanvasArtifactItem } from "@/app-shell/canvas/canvasArtifactItem.js";
import { CanvasVideoNode } from "@/app-shell/canvas/CanvasVideoNode.js";
import { CanvasFileCard } from "@/app-shell/canvas/CanvasFileCard.js";
import { isHtmlArtifact } from "@/app-shell/canvas/canvasArtifactSize.js";
import type { CanvasDocNodeKind } from "@/app-shell/canvas/canvasArtifactItem.js";
import { SandboxedHtmlArtifactBody } from "@/app-shell/workflow-artifacts/SandboxedHtmlArtifactBody.js";
import {
  toToolArtifactCanvasItems,
  type ToolArtifactCanvasMeta,
} from "@/app-shell/canvas/toolArtifactCanvasItems.js";

/**
 * 工具产物 → 画布条目（PRD-Luan-Work.md FR-20 的"清单"那一步）。
 *
 * 三条刻意的边界：
 *
 * 1. **只在画布可见时轮询**：产物由**另一个进程**（Agent 运行时）写盘，没有推送通道，
 *    所以只能问；但"看不见的面板还在每 5 秒查一次盘"是纯浪费——`enabled` 由宿主按
 *    「面板可见 且 是该 tab」给出（与 developer-tools 分支同一个判据）；
 * 2. **拿不到服务就不是空清单**：`service` 缺席（远端 Host / Web / 无 Provider）时返回空数组
 *    但把 `available: false` 一并带出，画布据此不显示"还没有产物"的空态——
 *    那会把"读不到"说成"没生成过"；
 * 3. **读字节失败要说出来**：单张图读不到时那块显示"读不到"，不让它变成空白格
 *   （空白会被读成"模型没出图"）。
 */

const POLL_INTERVAL_MS = 5_000;

export interface ToolArtifactCanvasItemsResult {
  items: readonly CanvasArtifactItem[];
  /** 清单服务是否可用（false = 当前宿主读不到清单）。 */
  available: boolean;
}

export function useToolArtifactCanvasItems(params: {
  enabled: boolean;
  /** 打开文件（既有 code-viewer）；缺省时文件卡片不可点（FR-20.11）。 */
  onOpenFile?: ((target: { readonly kind: "file" | "pdf" | "pptx"; readonly path: string }) => void) | undefined;
  workspaceIdentity?: string;
  workspacePath: string;
}): ToolArtifactCanvasItemsResult {
  const { enabled, onOpenFile, workspaceIdentity, workspacePath } = params;
  const { intl } = useLuanIntl();
  const service = useToolArtifactsService();
  const [artifacts, setArtifacts] = useState<readonly ToolArtifactListItem[]>([]);
  const [failed, setFailed] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    if (!service) return;
    try {
      // 作用域是 workspace（Host 侧再换成该工作区的会话集合），不是 `scopeKey`：
      // 后者是面板的 key，拿它当会话名会让目录永远不存在。
      const listed = await service.list({ workspaceIdentity, workspacePath });
      if (!mountedRef.current) return;
      setArtifacts(listed);
      setFailed(false);
    } catch (error) {
      if (!mountedRef.current) return;
      // 读取失败与"没有产物"必须分开：这里只记日志并保留上一份清单，
      // 不把界面清空（清空会被读成"产物没了"）。
      setFailed(true);
      logger.warn("[canvas] 读取工具产物清单失败", error);
    }
  }, [service, workspaceIdentity, workspacePath]);

  useEffect(() => {
    if (!enabled) return;
    void refresh();
    const timer = setInterval(() => void refresh(), POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [enabled, refresh]);

  const items = useMemo(
    () =>
      buildToolArtifactCanvasItems(
        artifacts,
        { workspaceIdentity, workspacePath },
        (kind) => intl.formatMessage({ id: `canvas.toolArtifact.${kind}` }),
        onOpenFile === undefined ? {} : { onOpenFile },
      ),
    [artifacts, intl, onOpenFile, workspaceIdentity, workspacePath],
  );

  return { available: Boolean(service) && !failed, items };
}

/**
 * 映射 + 渲染。单独抽出来是为了让 hook 的依赖清晰：
 * `render` 里要读字节，所以它必须拿到 reader（服务与 workspace 身份在 hook 里）。
 */
function buildToolArtifactCanvasItems(
  artifacts: readonly ToolArtifactListItem[],
  scope: { workspaceIdentity?: string; workspacePath: string },
  label: (kind: ToolArtifactCanvasMeta["kind"]) => string,
  options: {
    onOpenFile?: ((target: { readonly kind: "file" | "pdf" | "pptx"; readonly path: string }) => void) | undefined;
  } = {},
): CanvasArtifactItem[] {
  return toToolArtifactCanvasItems(artifacts).map((meta) => ({
    ...meta,
    // 画布条目标题：种类名（i18n 由调用方给）；时间在缩略图下方的 caption 里。
    title: label(meta.kind),
    // 句柄（FR-20.27）：工具产物只有 uri（`luan-artifact://…`），agent 走附件读链路取它。
    // `docKind` 是写画布文档时的**稳定种类**（label 会随语言变，不能当键用）。
    source: {
      docKind: docKindFor(meta),
      kindLabel: label(meta.kind),
      mimeType: meta.contentType,
      sizeBytes: meta.bytes,
      sourceSessionId: meta.sessionId,
      uri: meta.uri,
    },
    render: () => (
      <ToolArtifactTile
        meta={meta}
        {...(options.onOpenFile === undefined ? {} : { onOpenFile: options.onOpenFile })}
        scope={scope}
      />
    ),
  }));
}

/**
 * 打开时用哪个查看器（FR-20.10）：PDF 走 PDF 查看器、PPTX 走 PPTX 查看器、其余走代码查看器。
 * 只认这两种：其余 Office 格式在既有链里不走 code-viewer，硬塞会打开一个空白标签页。
 */
function openKindFor(contentType: string): "file" | "pdf" | "pptx" {
  const mime = contentType.split(";")[0]?.trim().toLowerCase() ?? "";
  if (mime === "application/pdf") return "pdf";
  if (mime.includes("presentationml")) return "pptx";
  return "file";
}

/** 工具产物 → 画布文档的节点种类（HTML 单独认：它不走 `file` 卡片那条渲染路）。 */
function docKindFor(meta: ToolArtifactCanvasMeta): CanvasDocNodeKind {
  if (isHtmlArtifact(meta.contentType)) return "html";
  return meta.kind === "image" ? "image" : meta.kind === "video" ? "video" : "file";
}

function ToolArtifactTile({
  meta,
  onOpenFile,
  scope,
}: {
  meta: ToolArtifactCanvasMeta;
  /** 打开文件（既有 code-viewer）；缺省时文件卡片不可点（FR-20.11）。 */
  onOpenFile?: ((target: { readonly kind: "file" | "pdf" | "pptx"; readonly path: string }) => void) | undefined;
  scope: { workspaceIdentity?: string; workspacePath: string };
}) {
  const { intl } = useLuanIntl();
  const formatters = useLocaleFormatters();
  const readBytes = useToolArtifactImageReader(scope.workspacePath, scope.workspaceIdentity);
  const [src, setSrc] = useState<string | null>(null);
  const [html, setHtml] = useState<string | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  // HTML 产物要在框里渲染整页（FR-20.8）：它要的是文本，不是 object URL。
  const isHtml = isHtmlArtifact(meta.contentType);

  useEffect(() => {
    let disposed = false;
    let objectUrl: string | null = null;
    if (!readBytes) {
      setState("failed");
      return;
    }
    readBytes(meta.uri)
      .then((bytes) => {
        if (disposed) return;
        if (!bytes) {
          setState("failed");
          return;
        }
        if (isHtml) {
          setHtml(new TextDecoder().decode(bytes));
          setState("ready");
          return;
        }
        // 复制进大小精确的 ArrayBuffer：Blob 对 buffer 类型的要求比 Uint8Array 的泛型更窄。
        const copy = new Uint8Array(bytes.byteLength);
        copy.set(bytes);
        objectUrl = URL.createObjectURL(new Blob([copy.buffer], { type: meta.contentType }));
        setSrc(objectUrl);
        setState("ready");
      })
      .catch((error: unknown) => {
        if (disposed) return;
        setState("failed");
        logger.warn("[canvas] 读取工具产物字节失败", error);
      });
    return () => {
      disposed = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [isHtml, meta.contentType, meta.uri, readBytes]);

  const label = `${intl.formatMessage({ id: `canvas.toolArtifact.${meta.kind}` })} · ${formatters.time(meta.mtimeMs)}`;

  // 视频走流式那条路（FR-20.7）：不读字节、不预加载、点播放才开始。
  if (meta.kind === "video") {
    return <CanvasVideoNode caption={label} scope={scope} uri={meta.uri} />;
  }

  // 非可视文件走**文件卡片**（FR-20.11）：以前它们会被塞进 `<img>`，结果是一张坏图。
  if (meta.kind === "file" && !isHtml) {
    return (
      <CanvasFileCard
        {...(onOpenFile === undefined ? {} : { onOpen: onOpenFile })}
        mimeType={meta.contentType}
        name={meta.uri.split("/").pop() ?? meta.uri}
        openKind={openKindFor(meta.contentType)}
        origin={meta.sessionId}
        sizeBytes={meta.bytes}
      />
    );
  }

  if (state === "failed") {
    return (
      <div className="flex h-full w-full items-center justify-center text-ui-sm text-foreground-subtlest">
        {intl.formatMessage({ id: "canvas.toolArtifact.unreadable" })}
      </div>
    );
  }
  if (state === "ready" && isHtml && html !== null) {
    return <SandboxedHtmlArtifactBody html={html} />;
  }
  if (state === "loading" || !src) {
    return (
      <div className="flex h-full w-full items-center justify-center text-ui-sm text-foreground-subtle">
        {intl.formatMessage({ id: "canvas.toolArtifact.loading" })}
      </div>
    );
  }
  return (
    <figure className="flex h-full w-full flex-col">
      <img src={src} alt={label} className="min-h-0 w-full flex-1 object-contain" />
      <figcaption className="truncate px-2 py-1 text-ui-sm text-foreground-subtle">{label}</figcaption>
    </figure>
  );
}
