import { useMemo } from "react";
import { MessageResponse } from "@/components/ai-elements/message.js";
import {
  artifactFileBadge,
  buildPresetLabels,
  isArtifactPresetKind,
} from "@/app-shell/workflow-artifacts/artifactPresentation.js";
import { ArtifactPresetBody } from "@/app-shell/workflow-artifacts/ArtifactPresetBody.js";
import { artifactPresetFieldPaths } from "@/app-shell/workflow-artifacts/presets/spec.js";
import { cn } from "@/components/lib/utils.js";
import {
  ArtifactSheetGlyph,
  type WorkflowCompletionArtifact,
} from "@/components/workflow-timeline/WorkflowArtifactTile.js";
import { useWorkflowRunArtifactBytes } from "@/hooks/useWorkflowRunArtifactBytes.js";
import { useWorkflowRunArtifactData } from "@/hooks/useWorkflowRunArtifactData.js";
import { useServices } from "@/hooks/useServices.js";
import { useLocalPathVideoLoader } from "@/hooks/useLocalPathVideoLoader.js";
import { CanvasVideoPlayer } from "@/app-shell/canvas/CanvasVideoNode.js";
import { SandboxedHtmlArtifactBody } from "@/app-shell/workflow-artifacts/SandboxedHtmlArtifactBody.js";
import { useLuanIntl } from "@/i18n/IntlProvider.js";
import type { Theme } from "@/useTheme.js";

/**
 * 产物瓦片的预览区（侧板画廊同用）：产物**本身**的缩略。
 *
 * - markdown / 纯文本：文档开头按 2× 宽排版再 `scale(0.5)`——是内容的缩略，不是把界面字号调小；
 * - CSV：前几行的迷你表格；
 * - 图片：渲染本身；
 * - chart / table / metrics / board：`ArtifactPresetBody` compact，按自然尺寸在框里居中，随 report
 *   条目实时长；
 * - 其余（PDF / 二进制 / 超大文件）：纸页字形 + 扩展名徽字。
 *
 * 两处框同一档、同一画法：交付物行的框（160 × 100）与侧板画廊的瓦片框（130–180px 一列）。没有更小
 * 的档——预览要么读得清，要么不画。
 *
 * 字节还没到时整块留空白（不闪骨架屏，也不先画一张字形再换掉）。字节走与产物 tab 同一条
 * 分块读取（journal-backed，冷恢复也在）；上限之外不读——卡是转录的一部分，不该为一份 20 MiB
 * 的产物拉整条链路。
 */
const TEXT_PREVIEW_MAX_BYTES = 256 * 1024;
const IMAGE_PREVIEW_MAX_BYTES = 4 * 1024 * 1024;
/**
 * HTML 的字节上限：比文档缩略宽得多，因为它要**在框里渲染整份页面**（FR-20.8）。
 * 两兆对一份报告页绰绰有余，而画布上可能同时铺几张——上限是给"同时"留的余地。
 */
const HTML_PREVIEW_MAX_BYTES = 2 * 1024 * 1024;
/** 文档缩略只解码开头这么多字节：一屏缩略装不下更多，整份解码是白算。 */
const TEXT_DECODE_BYTES = 8 * 1024;
const TEXT_PREVIEW_CHARS = 1_600;
const CSV_PREVIEW_ROWS = 6;
const CSV_PREVIEW_COLUMNS = 5;
const CSV_CELL_MAX_CHARS = 28;

type PreviewMode = "markdown" | "csv" | "text" | "image" | "video" | "html";

/**
 * 预览形态的判定（导出给用例：这是一处"看着像就不再往下查"的判据，值得被钉住）。
 *
 * 视频**不走字节上限那条路**：它由播放器按 Range 流式取（FR-20.7），所以这里不看 `bytes`，
 * 只看 content type——这也是唯一一处与图片/文本不同的判据。
 *
 * HTML 有自己的一档上限（2 MiB）：它要在框里渲染整份页面（FR-20.8），
 * 用文档缩略那档 256 KiB 会把正常大小的报告页挡在外面。
 */
export function previewModeFor(artifact: {
  kind: WorkflowCompletionArtifact["kind"];
  contentType?: string;
  bytes?: number;
}): PreviewMode | undefined {
  const contentType = artifact.contentType?.split(";")[0]?.trim() ?? "";
  const bytes = artifact.bytes;
  if (contentType.startsWith("video/")) return "video";
  if (contentType === "text/html") {
    return bytes !== undefined && bytes > HTML_PREVIEW_MAX_BYTES ? undefined : "html";
  }
  if (artifact.kind === "markdown" || contentType === "text/markdown") {
    return bytes !== undefined && bytes > TEXT_PREVIEW_MAX_BYTES ? undefined : "markdown";
  }
  if (contentType.startsWith("image/")) {
    return bytes !== undefined && bytes > IMAGE_PREVIEW_MAX_BYTES ? undefined : "image";
  }
  if (bytes !== undefined && bytes > TEXT_PREVIEW_MAX_BYTES) return undefined;
  if (contentType === "text/csv") return "csv";
  if (contentType === "text/plain" || contentType === "application/json") return "text";
  return undefined;
}

/** 最小的 CSV 读法：只认逗号与成对引号，够画一张缩略；不是解析器。 */
export function csvPreviewRows(text: string): string[][] {
  const rows: string[][] = [];
  for (const line of text.split(/\r?\n/u)) {
    if (line.trim().length === 0) continue;
    const cells: string[] = [];
    let cell = "";
    let quoted = false;
    for (const char of line) {
      if (char === '"') quoted = !quoted;
      else if (char === "," && !quoted) {
        cells.push(cell);
        cell = "";
      } else cell += char;
    }
    cells.push(cell);
    rows.push(
      cells.slice(0, CSV_PREVIEW_COLUMNS).map((value) => {
        const trimmed = value.trim();
        return trimmed.length > CSV_CELL_MAX_CHARS
          ? `${trimmed.slice(0, CSV_CELL_MAX_CHARS)}…`
          : trimmed;
      }),
    );
    if (rows.length >= CSV_PREVIEW_ROWS) break;
  }
  return rows;
}

function decodeHead(bytes: Uint8Array): string {
  return new TextDecoder()
    .decode(bytes.subarray(0, TEXT_DECODE_BYTES))
    .slice(0, TEXT_PREVIEW_CHARS);
}

/**
 * 整份解码（HTML 用；大小由 `previewModeFor` 的 2 MiB 上限保证）。
 *
 * 与 `decodeHead` 分开而不是加一个参数：那一个的语义是"缩略"，这一个的语义是"整份"，
 * 合成一个函数之后，读代码的人再也看不出哪一处是有意截断的。
 */
function decodeAll(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes);
}

/** 空白占位：字节在路上。测试与调用方据它区分「还没到」与「画不了」。 */
function Pending() {
  return <span className="absolute inset-0" data-testid="workflow-artifact-preview-pending" />;
}

/** 文档缩略底部渐隐到面板色：截断的文档看起来是「还有」，不是「断了」。看板与图片不要它。 */
function Fade() {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[28%]"
      style={{ background: "linear-gradient(to bottom, transparent, var(--color-panel))" }}
    />
  );
}

export function WorkflowArtifactTilePreview({
  artifact,
  runId,
  sessionId,
  theme,
}: {
  artifact: WorkflowCompletionArtifact;
  sessionId: string;
  runId: string;
  theme: Theme;
}) {
  const { intl } = useLuanIntl();
  const { mediaPreviewService } = useServices();
  const loadVideo = useLocalPathVideoLoader();
  const preset = isArtifactPresetKind(artifact.kind);
  const mode = preset ? undefined : previewModeFor(artifact);
  const bytesState = useWorkflowRunArtifactBytes({
    sessionId,
    runId,
    artifactId: artifact.id,
    version: artifact.version ?? 1,
    // 视频不读字节：由播放器按 Range 流式取。
    enabled: mode !== undefined && mode !== "video",
  });
  // 看板只让 CLI 取 spec 点名的字段；spec 还没到或画不了时不取数——预览此时本来也画不出图。
  const fields = useMemo(
    () =>
      isArtifactPresetKind(artifact.kind)
        ? artifactPresetFieldPaths(artifact.kind, artifact.spec)
        : undefined,
    [artifact.kind, artifact.spec],
  );
  const dataState = useWorkflowRunArtifactData({
    sessionId,
    runId,
    artifactId: artifact.id,
    ...(artifact.itemCount === undefined ? {} : { itemCount: artifact.itemCount }),
    enabled: fields !== undefined,
    ...(fields === undefined ? {} : { fields }),
  });
  const labels = useMemo(
    () => buildPresetLabels((descriptor, values) => intl.formatMessage(descriptor, values)),
    [intl],
  );
  const text = useMemo(
    () =>
      bytesState.bytes !== null && (mode === "markdown" || mode === "csv" || mode === "text")
        ? decodeHead(bytesState.bytes)
        : undefined,
    [bytesState.bytes, mode],
  );
  const rows = useMemo(
    () => (mode === "csv" && text !== undefined ? csvPreviewRows(text) : []),
    [mode, text],
  );

  const badge = artifact.kind === "file" ? artifactFileBadge(artifact) : undefined;
  const glyph = <ArtifactSheetGlyph {...(badge === undefined ? {} : { badge })} />;

  if (preset) {
    // spec 只有 journal 带得回来；还没到时安静留白，不闪一句「无法渲染」。到了但坏了才说。
    if (artifact.spec === undefined) return <Pending />;
    return (
      <div
        className="absolute inset-0 flex flex-col overflow-hidden p-2.5 [justify-content:safe_center]"
        data-preview-mode="preset"
        data-testid="workflow-artifact-preview-body"
      >
        <ArtifactPresetBody
          artifact={{ kind: artifact.kind, spec: artifact.spec }}
          compact
          invalidLabel={intl.formatMessage({
            id: "chat.toolCall.workflow.run.artifacts.presetInvalid",
          })}
          items={dataState.items}
          labels={labels}
        />
      </div>
    );
  }

  if (mode === undefined) return glyph;

  // 视频：宿主没有媒体预览服务（Web）时退回纸页字形，而不是在窄框里喊一句"不支持"。
  if (mode === "video") {
    const path = artifact.sourcePath?.trim();
    if (!path || !mediaPreviewService) return glyph;
    return (
      <div
        className="absolute inset-0 overflow-hidden"
        data-preview-mode="video"
        data-testid="workflow-artifact-preview-body"
      >
        <CanvasVideoPlayer load={loadVideo} sourceKey={path} />
      </div>
    );
  }

  if (bytesState.loading || (bytesState.bytes === null && bytesState.error === null)) {
    return <Pending />;
  }
  if (bytesState.error !== null) return glyph;

  if (mode === "html") {
    // 沙箱 iframe（FR-6.15 那份**唯一**的 sandbox 常量）：不含 allow-same-origin，
    // 文档落到不透明源——脚本能跑，但跨不过同源边界。整份页面在框里渲染，
    // 源码视图与「在浏览器打开」由那个组件自己提供（FR-20.8 的降级路径）。
    //
    // 已知取舍：iframe 会吃掉指针事件，所以**拖动要靠这个条目的标题栏**（那是普通 DOM，
    // pointerdown 照旧冒泡到画布表面）；源码视图同样可拖。页面内部要能点、能滚，这是必须付的代价。
    return bytesState.bytes === null ? (
      glyph
    ) : (
      <div
        className="absolute inset-0 overflow-hidden"
        data-preview-mode="html"
        data-testid="workflow-artifact-preview-body"
      >
        <SandboxedHtmlArtifactBody html={decodeAll(bytesState.bytes)} />
      </div>
    );
  }

  if (mode === "image") {
    return bytesState.objectUrl === null ? (
      glyph
    ) : (
      <img
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
        data-preview-mode="image"
        data-testid="workflow-artifact-preview-body"
        src={bytesState.objectUrl}
      />
    );
  }

  if (mode === "csv") {
    return (
      <>
        <div
          className="wf-preview-doc"
          data-preview-mode="csv"
          data-testid="workflow-artifact-preview-body"
        >
          <table className="w-full border-collapse font-mono text-ui-caption tabular-nums">
            <tbody>
              {rows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {row.map((cell, cellIndex) => (
                    <td
                      className={cn(
                        "whitespace-nowrap border-b py-1.5 pe-3 text-foreground",
                        rowIndex === 0
                          ? "border-border font-sans text-ui-sm font-medium uppercase tracking-wide text-foreground-subtlest"
                          : "border-[var(--color-workflow-rule)]",
                      )}
                      key={cellIndex}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Fade />
      </>
    );
  }

  return (
    <>
      <div
        className="wf-preview-doc"
        data-preview-mode={mode}
        data-testid="workflow-artifact-preview-body"
      >
        {mode === "markdown" ? (
          // markdown 必须**传 theme**（渲染器按 theme 选代码块配色）。
          <MessageResponse className="w-full min-w-0 break-words text-foreground" theme={theme}>
            {text ?? ""}
          </MessageResponse>
        ) : (
          <pre className="m-0 whitespace-pre-wrap break-words font-mono text-ui-caption text-foreground">
            {text ?? ""}
          </pre>
        )}
      </div>
      <Fade />
    </>
  );
}
