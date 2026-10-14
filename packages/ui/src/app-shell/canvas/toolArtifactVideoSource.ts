import type { V4AttachmentPreviewSourceResult } from "@quin/shared/quin-protocol-v4";
import type { MediaPreviewPreparation } from "@quin/services";

/**
 * 画布上的**视频节点**（PRD-Quin-Work.md FR-20.7）的取源决策。
 *
 * 视频不能像图片那样"读回字节再 `blob:` 播放"：一段 200 MB 的生成视频整段拉进渲染进程
 * 会让窗口失去响应，而画布上可能同时铺着几段。所以这里走的是**流式**那条路——
 * 宿主把文件路径交给 main 授权后，由 `quin-media://` 协议按 Range 读（这也是附件视频
 * 在会话里的播法，见 `agentConversationTransport` 的 `attachmentPreviewSourceV4` 分支）。
 *
 * 两步各自是一次"判别联合 → 判别联合"的映射，两步都在这里，且都是纯函数：
 * 渲染层的 hook 只负责调服务，组件只负责画；**失败原因要能分辨**（远端会话、宿主没有预览
 * 服务、只给了内联 base64、准备过程报错）——一句"加载失败"会让排障的人无从下手。
 */

export type CanvasVideoUnavailableReason =
  /** 这个宿主没有媒体预览服务（例如 Web 端）。 */
  | "no_service"
  /** 宿主只提供分块读取（远端会话）：视频不整段下载。 */
  | "not_local"
  /** 宿主只给了内联 base64：视频这么大一块不该内联。 */
  | "inline_only"
  /** 授权 / 取 URL 的过程本身失败了。 */
  | "prepare_failed";

export type CanvasVideoSource =
  | { readonly kind: "prepare"; readonly path: string }
  | { readonly kind: "unavailable"; readonly reason: CanvasVideoUnavailableReason };

export type CanvasVideoUrl =
  | { readonly kind: "ready"; readonly url: string }
  | { readonly kind: "unavailable"; readonly reason: CanvasVideoUnavailableReason };

/**
 * 第一步：宿主给的"预览来源" → 是拿本地路径，还是没戏。
 *
 * `null` 表示调用没成功（服务缺失或被拒）：同样算"没戏"，但原因要与"远端"分开。
 */
export function planCanvasVideoSource(
  preview: V4AttachmentPreviewSourceResult | null,
): CanvasVideoSource {
  if (preview === null) return { kind: "unavailable", reason: "no_service" };
  if (preview.kind === "chunked") return { kind: "unavailable", reason: "not_local" };
  return { kind: "prepare", path: preview.path };
}

/** 第二步：媒体预览服务的准备结果 → 可播放的 URL。{@link planCanvasVideoSource} 的姊妹。 */
export function resolveCanvasVideoUrl(
  preparation: MediaPreviewPreparation | { readonly kind: "failed" },
): CanvasVideoUrl {
  if (preparation.kind === "failed") return { kind: "unavailable", reason: "prepare_failed" };
  if (preparation.kind === "inline") return { kind: "unavailable", reason: "inline_only" };
  return { kind: "ready", url: preparation.url };
}

/** 每种不可用原因各自的文案键：分开说，才知道该去修什么。 */
export const CANVAS_VIDEO_REASON_MESSAGE_IDS: Readonly<Record<CanvasVideoUnavailableReason, string>> =
  {
    inline_only: "canvas.video.unavailable.inline",
    no_service: "canvas.video.unavailable.service",
    not_local: "canvas.video.unavailable.remote",
    prepare_failed: "canvas.video.unavailable.prepare",
  };
