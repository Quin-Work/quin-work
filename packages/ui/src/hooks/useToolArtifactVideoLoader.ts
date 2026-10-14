import { useCallback } from "react";
import { useServices } from "@/hooks/useServices.js";
import {
  planCanvasVideoSource,
  resolveCanvasVideoUrl,
  type CanvasVideoUrl,
} from "@/app-shell/canvas/toolArtifactVideoSource.js";

/**
 * 「按 uri 取视频的可播放 URL」的渲染层入口（PRD-Luan-Work.md FR-20.7）。
 *
 * 两跳，与附件视频在会话里完全同一条路：
 *
 * 1. `luanAgentService.attachmentPreviewSourceV4` 问宿主要**本地路径**
 *    （`luan-artifact://<sessionId>/<artifactId>` 就是这里的 ref，与图片那条读字节的链路同一个 ref 空间）；
 * 2. `mediaPreviewService.prepare` 让 main 授权该路径并铸出 `luan-media://` 流地址。
 *
 * 判据与失败原因全在 `toolArtifactVideoSource.ts`（纯函数、有测试），这里只管"调服务"。
 * 服务缺失（Web 端 / 远端 workspace）不是异常：返回 `no_service`，界面照实说。
 */

/** 与图片那条链路同一份 uri 解析：`luan-artifact://<sessionId>/<artifactId>`。 */
function sessionIdFromUri(uri: string): string {
  const withoutScheme = uri.replace(/^luan-artifact:\/\//u, "");
  const [sessionId = ""] = withoutScheme.split("/");
  try {
    return decodeURIComponent(sessionId);
  } catch {
    return sessionId;
  }
}

export type CanvasVideoLoader = (uri: string) => Promise<CanvasVideoUrl>;

export function useToolArtifactVideoLoader(
  workspacePath: string,
  workspaceIdentity?: string,
): CanvasVideoLoader {
  const { luanAgentService, mediaPreviewService } = useServices();

  return useCallback<CanvasVideoLoader>(
    async (uri) => {
      if (!mediaPreviewService) return { kind: "unavailable", reason: "no_service" };
      let preview: Awaited<ReturnType<typeof luanAgentService.attachmentPreviewSourceV4>> | null = null;
      try {
        preview = await luanAgentService.attachmentPreviewSourceV4({
          ref: uri,
          sessionId: sessionIdFromUri(uri),
          workspacePath,
          ...(workspaceIdentity ? { workspaceIdentity } : {}),
        });
      } catch {
        // 取来源失败（会话已不在、产物被清掉、远端拒绝）：如实归到"这个宿主给不了本地路径"。
        return { kind: "unavailable", reason: "no_service" };
      }

      const plan = planCanvasVideoSource(preview);
      if (plan.kind === "unavailable") return plan;
      try {
        const preparation = await mediaPreviewService.prepare({
          expectedKind: "video",
          path: plan.path,
        });
        return resolveCanvasVideoUrl(preparation);
      } catch {
        return { kind: "unavailable", reason: "prepare_failed" };
      }
    },
    [luanAgentService, mediaPreviewService, workspaceIdentity, workspacePath],
  );
}
