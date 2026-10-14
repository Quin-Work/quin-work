import { FileText } from "lucide-react";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { formatBytes } from "@/feedback/feedbackSubmissionJob.js";

/**
 * 文件卡片节点（PRD-Quin-Work.md FR-20.11）。
 *
 * 非可视文件（代码、二进制、压缩包）在画布上**不该假装成图片**：以前它们会走 `<img>`，
 * 结果是一张坏图。这里改成一个卡片——图标、文件名、类型、大小、来源，够看清"这是什么"，
 * 有工作区路径时点一下就在既有的 code-viewer 里打开。
 *
 * 三条刻意的取舍：
 * - **没有路径就不做成可点的**：点一下没反应（或打开一个空标签页）比"不可点"更让人困惑；
 *   出处（会话/产物 uri）照样显示出来，用户至少知道它从哪来。
 * - **大小是格式化后的字符串**（`formatBytes`）：卡片上不需要精确字节数，需要"大概多大"。
 * - **不显示缩略图**：为二进制文件生成缩略图既贵又没有信息量。
 */

/**
 * 打开文件时的目标形态（FR-20.10 的"复用既有预览"）：
 * 卡片本身只负责"这是什么"，怎么打开由既有查看器决定——PDF 走 PDF 查看器、PPTX 走 PPTX 查看器、
 * 其余走代码查看器。**不在画布里重画一遍预览**，那是同一份东西的第二个实现。
 */
export type CanvasFileOpenKind = "file" | "pdf" | "pptx";

export interface CanvasFileCardProps {
  /** 文件名（画布上的标题）。 */
  readonly name: string;
  readonly mimeType?: string | undefined;
  readonly sizeBytes?: number | undefined;
  /** 工作区内的绝对路径；有它才可点开。 */
  readonly path?: string | undefined;
  /** 来源描述（会话 id 或产物 uri）。 */
  readonly origin?: string | undefined;
  readonly onOpen?: ((target: { readonly kind: CanvasFileOpenKind; readonly path: string }) => void) | undefined;
  /** 打开时用哪个查看器（默认代码查看器）。 */
  readonly openKind?: CanvasFileOpenKind | undefined;
}

export function CanvasFileCard({
  name,
  mimeType,
  onOpen,
  openKind = "file",
  origin,
  path,
  sizeBytes,
}: CanvasFileCardProps) {
  const { intl } = useQuinIntl();
  const extension = name.includes(".") ? name.split(".").pop()?.toLowerCase() ?? "" : "";
  const details = [
    // 类型优先显示 MIME 的主类型（`text/plain` → `text`）；没有 MIME 就用扩展名。
    mimeType?.split(";")[0]?.trim() || extension || undefined,
    sizeBytes === undefined ? undefined : formatBytes(sizeBytes),
    origin,
  ].filter((entry): entry is string => entry !== undefined && entry !== "");

  const body = (
    <>
      <FileText aria-hidden="true" className="size-6 shrink-0 text-foreground-subtle" />
      <span className="flex min-w-0 flex-col items-start">
        <span className="w-full truncate text-ui-sm text-foreground">{name}</span>
        <span className="w-full truncate text-ui-xs text-foreground-subtlest">
          {details.join(" · ")}
        </span>
      </span>
    </>
  );

  if (path === undefined || onOpen === undefined) {
    return (
      <div
        className="flex h-full w-full items-center gap-2 px-3 py-2"
        data-canvas-file-card="static"
      >
        {body}
      </div>
    );
  }

  return (
    <button
      className="flex h-full w-full items-center gap-2 px-3 py-2 text-start transition-colors hover:bg-surface-hover"
      data-canvas-file-card="open"
      onClick={() => onOpen({ kind: openKind, path })}
      title={intl.formatMessage({
        id: openKind === "pdf" ? "canvas.fileCard.openPdf" : "canvas.fileCard.open",
      })}
      type="button"
    >
      {body}
    </button>
  );
}
