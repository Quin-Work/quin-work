import type { WindowHostAttachmentScope } from "@quin/shared";

/** 群控制复用已验证 attachment，不能由 RPC 调用方声明另一条远程会话。 */
export function bindBotGroupTaskScope<T extends object>(
  params: T,
  scope: WindowHostAttachmentScope,
): T {
  // 只有 remote attachment 有工作区与会话身份；local / source-settings 不绑定任何远程字段。
  return scope.kind === "remote"
    ? {
        ...params,
        workspacePath: scope.workspacePath,
        workspaceIdentity: scope.workspaceIdentity,
        remoteSessionId: scope.remoteSessionId,
      }
    : params;
}
