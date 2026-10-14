import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import { useToolArtifactVideoLoader } from "@/hooks/useToolArtifactVideoLoader.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import {
  CANVAS_VIDEO_REASON_MESSAGE_IDS,
  type CanvasVideoUnavailableReason,
  type CanvasVideoUrl,
} from "@/app-shell/canvas/toolArtifactVideoSource.js";
import { logger } from "@/logger.js";

/**
 * 画布上的视频节点（PRD-Quin-Work.md FR-20.7）。
 *
 * 三条硬要求都落在这一处：
 * - **默认不自动播放**：只有用户点了播放按钮才 `play()`；
 * - **默认不预加载**：`preload="metadata"`——浏览器最多读元数据与首帧，不拉整段；
 * - **播放中不阻塞画布交互**：播放前覆盖层只占它自己那块，画布的拖动/框选照旧（pointerdown
 *   冒泡到画布表面）；开始播放后才交出 `controls`，让原生控件（进度、音量、全屏）能用。
 *
 * 拿不到可播放来源时**照实说原因**（远端会话 / 没有预览服务 / 只给了内联 base64 / 准备失败）：
 * 一句"加载失败"会让排障的人只能重启试试。
 */

export interface CanvasVideoNodeProps {
  /** 产物 uri（`quin-artifact://…`）。 */
  uri: string;
  /** 缩略图下方的说明（种类 · 时间）。 */
  caption: string;
  scope: { readonly workspaceIdentity?: string; readonly workspacePath: string };
}

type VideoState =
  | { readonly kind: "loading" }
  | { readonly kind: "ready"; readonly url: string }
  | { readonly kind: "unavailable"; readonly reason: CanvasVideoUnavailableReason };

export interface CanvasVideoPlayerProps {
  /** 缩略图下方的说明；瓦片这类窄框里不传。 */
  caption?: string;
  /** 取可播放 URL；调用方决定走哪条路（产物 uri / 本地路径）。 */
  load: (sourceKey: string) => Promise<CanvasVideoUrl>;
  /** 取值标识（uri 或本地路径）：换一个来源就重新准备一次。 */
  sourceKey: string;
}

/**
 * 视频播放器本体（画布节点与产物瓦片共用）。
 *
 * 与 `CanvasVideoNode` 的分工：那个负责"工具产物 → 取 URL"那一段接线，这里只管
 * **播放这件事**：状态机（准备中 / 可播 / 拿不到，以及为什么拿不到）+ 不自动播放的覆盖层。
 */
export function CanvasVideoPlayer({ caption, load, sourceKey }: CanvasVideoPlayerProps) {
  const { intl } = useQuinIntl();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<VideoState>({ kind: "loading" });
  const [started, setStarted] = useState(false);

  useEffect(() => {
    let disposed = false;
    setState({ kind: "loading" });
    setStarted(false);
    load(sourceKey)
      .then((result) => {
        if (disposed) return;
        setState(
          result.kind === "ready"
            ? { kind: "ready", url: result.url }
            : { kind: "unavailable", reason: result.reason },
        );
      })
      .catch((error: unknown) => {
        if (disposed) return;
        // 兜底：判据层已经把所有已知失败映射成原因，走到这里说明是没预料到的异常。
        logger.warn("[canvas] 准备视频播放失败", error);
        setState({ kind: "unavailable", reason: "prepare_failed" });
      });
    return () => {
      disposed = true;
    };
  }, [load, sourceKey]);

  if (state.kind !== "ready") {
    return (
      <div
        className="flex h-full w-full items-center justify-center px-2 text-center text-ui-sm text-foreground-subtlest"
        data-canvas-video-state={state.kind}
      >
        {state.kind === "loading"
          ? intl.formatMessage({ id: "canvas.video.loading" })
          : intl.formatMessage({ id: CANVAS_VIDEO_REASON_MESSAGE_IDS[state.reason] })}
      </div>
    );
  }

  return (
    <figure className="flex h-full w-full flex-col">
      <div className="relative min-h-0 flex-1">
        {/* eslint-disable-next-line jsx-a11y/media-has-caption -- 生成视频没有字幕轨，说明由 caption 承担 */}
        <video
          ref={videoRef}
          className="h-full w-full object-contain"
          controls={started}
          data-canvas-video="true"
          playsInline
          preload="metadata"
          src={state.url}
        />
        {started ? null : (
          <button
            aria-label={intl.formatMessage({ id: "canvas.video.play" })}
            className="absolute inset-0 grid place-items-center bg-black/20 transition-colors hover:bg-black/30"
            data-canvas-video-play="true"
            onClick={() => {
              setStarted(true);
              // `play()` 返回 Promise：被自动播放策略或解码问题拒掉时不要变成未处理拒绝。
              void videoRef.current?.play().catch((error: unknown) => {
                logger.warn("[canvas] 视频播放被拒绝", error);
              });
            }}
            type="button"
          >
            <span className="grid size-10 place-items-center rounded-full bg-background/90 shadow-sm">
              <Play aria-hidden="true" className="size-4" />
            </span>
          </button>
        )}
      </div>
      {caption === undefined ? null : (
        <figcaption className="truncate px-2 py-1 text-ui-sm text-foreground-subtle">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

export function CanvasVideoNode({ caption, scope, uri }: CanvasVideoNodeProps) {
  const loadVideo = useToolArtifactVideoLoader(scope.workspacePath, scope.workspaceIdentity);
  return <CanvasVideoPlayer caption={caption} load={loadVideo} sourceKey={uri} />;
}

