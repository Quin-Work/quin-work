import { useCallback } from "react";
import { useServices } from "@/hooks/useServices.js";
import {
  resolveCanvasVideoUrl,
  type CanvasVideoUrl,
} from "@/app-shell/canvas/toolArtifactVideoSource.js";

/**
 * 「本地路径 → 可播放 URL」的渲染层入口（PRD-Luan-Work.md FR-20.7）。
 *
 * 给**已经有路径**的调用方用（workflow 产物的 `sourcePath`）：只剩一跳——
 * `mediaPreviewService.prepare` 让 main 授权该路径并铸出 `luan-media://` 流地址。
 *
 * 为什么不能自己拼 URL：`luan-media://` 协议只放行 main 侧**登记过**的路径
 *（见 `localMediaPreviewProtocol` 的路径登记表），绕过授权拼出来的 URL 会被拒——
 * 那是对的，渲染进程不该能凭一个字符串读任意文件。
 */

export type LocalPathVideoLoader = (path: string) => Promise<CanvasVideoUrl>;

export function useLocalPathVideoLoader(): LocalPathVideoLoader {
  const { mediaPreviewService } = useServices();

  return useCallback<LocalPathVideoLoader>(
    async (path) => {
      if (!mediaPreviewService) return { kind: "unavailable", reason: "no_service" };
      try {
        const preparation = await mediaPreviewService.prepare({
          expectedKind: "video",
          path,
        });
        return resolveCanvasVideoUrl(preparation);
      } catch {
        return { kind: "unavailable", reason: "prepare_failed" };
      }
    },
    [mediaPreviewService],
  );
}
