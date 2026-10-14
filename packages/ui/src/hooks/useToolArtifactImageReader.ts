import { useCallback } from "react";
import { useServices } from "./useServices.js";
import { readToolArtifactBytes } from "@/app-shell/canvas/toolArtifactBytes.js";

/**
 * 「按 uri 读回工具产物字节」的渲染层入口（PRD-Quin-Work.md FR-20 的画布要画这些图）。
 *
 * 为什么不用 `readAttachment`（V4 会话传输）：那条链路在 `V4ConversationProvider` 内，
 * 而画布 tab 是**不在**该 provider 里的宿主（「四·补一百八十五之三」那个崩溃的同一个结构事实）。
 * 这里走的是服务层那份等价物 `quinAgentService.attachmentReadV4`——形状逐字一致
 *（`{dataBase64, mediaType, nextOffset, totalBytes}`，同样分块）。
 *
 * 返回的函数对调用方只暴露"artifacts + uri"，其余（分块大小、循环、上限）都收在
 * `readToolArtifactBytes` 里；拿不到服务时返回 null，调用方据此不读、显示"读不到"。
 */
export function useToolArtifactImageReader(
  workspacePath: string,
  workspaceIdentity?: string,
): ((uri: string) => Promise<Uint8Array | null>) | null {
  const { quinAgentService } = useServices();

  return useCallback(
    async (uri: string): Promise<Uint8Array | null> => {
      const result = await readToolArtifactBytes(
        ({ limit, offset }) =>
          quinAgentService.attachmentReadV4({
            limit,
            offset,
            ref: uri,
            sessionId: sessionIdFromUri(uri),
            workspacePath,
            ...(workspaceIdentity ? { workspaceIdentity } : {}),
          }),
        { limit: TOOL_ARTIFACT_CHUNK_BYTES, uri },
      );
      return result.ok ? result.bytes : null;
    },
    [quinAgentService, workspaceIdentity, workspacePath],
  );
}

/** 产物 uri 的会话段：`quin-artifact://<sessionId>/<artifactId>`（与 shared 的构造器对偶）。 */
function sessionIdFromUri(uri: string): string {
  const withoutScheme = uri.replace(/^quin-artifact:\/\//u, "");
  const [sessionId = ""] = withoutScheme.split("/");
  try {
    return decodeURIComponent(sessionId);
  } catch {
    return sessionId;
  }
}

/** 与协议上限一致的分块大小（≤ 512 KiB）；写死比让调用方各自填更安全。 */
const TOOL_ARTIFACT_CHUNK_BYTES = 512 * 1024;
