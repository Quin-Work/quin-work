import { IQuinAgentService, type IBotsService, type ServiceCollection } from "@quin/services";
import { createTopicResourceRelayChannel } from "@quin/services/node";
import type { WindowHostAttachmentScope, QuinTopicResourceRelayRequest } from "@quin/shared";

/** 反向请求必须属于发起它的物理连接，并仍绑定当前 logical session，不能只比较文件路径。 */
export function createWindowTopicResourceRelay(deps: {
  getPeerServices?(): ServiceCollection | undefined;
  /**
   * Source Server 连接的 services 是远端 accessor 而不是本地 ServiceCollection，
   * 只能按集合内的 agent service 引用比对；两条路径不能同时给出。
   */
  getPeerAgentService?(): IQuinAgentService | undefined;
  resolveServices(scope: WindowHostAttachmentScope): ServiceCollection;
  getBots(): IBotsService | undefined;
}) {
  const resolve = (
    request: Pick<
      QuinTopicResourceRelayRequest,
      "remoteSessionId" | "workspaceIdentity" | "workspacePath"
    >,
  ) => {
    const resolved = deps.resolveServices({
      kind: "remote",
      remoteSessionId: request.remoteSessionId,
      workspaceIdentity: request.workspaceIdentity,
      workspacePath: request.workspacePath,
    });
    const peerAgent = deps.getPeerAgentService?.();
    const peerServices = deps.getPeerServices?.();
    const matches = peerAgent
      ? resolved.get(IQuinAgentService) === peerAgent
      : Boolean(peerServices) && resolved === peerServices;
    if (!matches) throw new Error("Topic resource source connection mismatch");
    const bots = deps.getBots();
    if (!bots?.readTopicResource || !bots.validateTopicResource)
      throw new Error("Desktop topic resource service unavailable");
    return bots;
  };
  return createTopicResourceRelayChannel({
    reply: (request) => {
      if (!request.remoteSessionId || !request.workspaceIdentity)
        throw new Error("Remote channel reply scope missing");
      const bots = resolve({
        ...request,
        remoteSessionId: request.remoteSessionId,
        workspaceIdentity: request.workspaceIdentity,
      });
      if (!bots.replyToChannel) throw new Error("Bot channel reply unavailable");
      return bots.replyToChannel(request);
    },
    validate: (request, signal) => resolve(request).validateTopicResource!({ ...request, signal }),
    read: (request, signal) => resolve(request).readTopicResource!({ ...request, signal }),
  });
}
