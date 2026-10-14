/**
 * 分享页预览失败时的日志（从 `ConversationShareLandingPage.tsx` 抽出来）。
 *
 * 单独成文件是因为**页面与状态页都要用它**：放在任一组件文件里都会让另一方反向 import，
 * 那会形成组件之间的循环依赖（架构门禁 forbidCycles 会红）。
 */

import type { ConversationSharePreviewClientError } from "./conversationSharePreviewClient.js";
import type { ConversationSharePreviewErrorKind } from "./conversationSharePreviewClient.js";

export function logPreviewLoadFailure(
  stage: "anonymous" | "authenticated",
  error: unknown,
  kind: ConversationSharePreviewErrorKind,
): void {
  const clientError = error as Partial<ConversationSharePreviewClientError> | null;
  console.warn("[conversation-share-web]", "preview_load_failed", {
    stage,
    kind,
    errorName: error instanceof Error ? error.name : typeof error,
    status: typeof clientError?.status === "number" ? clientError.status : undefined,
    code: typeof clientError?.code === "number" ? clientError.code : undefined,
  });
}
