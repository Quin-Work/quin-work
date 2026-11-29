// 插件安装审批的宿主侧交互：发起一次「装/启用这个官方插件」的确认卡片，等客户端应答。
//
// 上游 `apps/zcode-cli/packages/bootstrap/src/zcode-protocol/plugin-install-interaction.ts`。
//
// 契约（三处缺一不可，全在下面的实现里）：
// - 先登记后发布：卡片动作只认 `install` 选项，未知/迟到应答绝不能批准安装；
// - 交互 id 由 (sessionId, toolCallId) 决定：同一工具调用重复派发复用同一张卡，
//   旧卡不会被第二张覆盖成「已批准」；
// - 无论验收/跳过/取消，finally 都要发 `plugin_install_resolved`：卡片不能悬在
//   pendingInteractions 里——它挡着后续交互的渲染，也挡着工具收口。
import {
  createSessionEvent,
  SessionEventType,
  type PluginDiscoveryCandidate,
  type PluginDiscoveryContext,
  type SessionId,
  type TraceId,
  type TurnId,
} from "@quin/contracts";
import {
  boundPluginLocalizedText,
  pluginInstallRequestPayloadSchema,
} from "@quin/shared/quin-protocol-v4";
import type { QuinProtocolAgentServerContext } from "./server-types.js";

/** 先登记再发布；卡片动作只认 install，未知/迟到应答绝不能批准。 */
export async function confirmPluginInstall(
  server: QuinProtocolAgentServerContext,
  plugin: PluginDiscoveryCandidate,
  reason: string,
  context: PluginDiscoveryContext,
): Promise<boolean> {
  context.signal.throwIfAborted();
  if (!context.emitEvent) throw new Error("plugin_install_interaction_unavailable");
  const interactionId = `plugin-install:${context.sessionId}:${context.toolCallId}`;
  const request = pluginInstallRequestPayloadSchema.parse({
    kind: "pluginInstall",
    pluginId: plugin.pluginId,
    name: plugin.name,
    displayName: plugin.displayName,
    displayNameI18n: boundPluginLocalizedText(plugin.displayNameI18n),
    description: plugin.description,
    descriptionI18n: boundPluginLocalizedText(plugin.descriptionI18n),
    icon: plugin.icon,
    reason,
    // 候选上的 action 可能为 none（已装已启用），走到这里说明端口已判过；缺省按 install
    // 只影响卡片文案，真正的写盘动作由端口在应答后重新解析目录决定。
    action: plugin.action === "enable" ? "enable" : "install",
    scope: plugin.scope,
    toolCallId: context.toolCallId,
  });
  let answer!: (accepted: boolean) => void;
  let rejectAnswer!: (error: unknown) => void;
  const response = new Promise<boolean>((resolve, reject) => {
    answer = resolve;
    rejectAnswer = reject;
  });
  // 发布失败/取消可能先于 await response；提前挂拒绝处理，避免未处理 Promise rejection。
  void response.catch(() => undefined);
  const unregister = server.v4Interactions.register(
    interactionId,
    (value) =>
      answer(
        value.optionId === "install" && value.action !== "decline" && value.action !== "cancel",
      ),
    { sessionId: context.sessionId, kind: "pluginInstall" },
  );
  const abort = () =>
    rejectAnswer(context.signal.reason ?? new Error("Plugin installation cancelled"));
  context.signal.addEventListener("abort", abort, { once: true });
  let decision: "install" | "skip" | "cancel" = "cancel";
  const emit = (
    type:
      | typeof SessionEventType.PluginInstallRequested
      | typeof SessionEventType.PluginInstallResolved,
    payload: unknown,
  ) =>
    context.emitEvent!(
      createSessionEvent(type, context.sessionId as SessionId, payload, {
        turnId: context.turnId as TurnId | undefined,
        traceId: context.traceId as TraceId,
      }),
    );
  try {
    await emit(SessionEventType.PluginInstallRequested, { interactionId, request });
    context.signal.throwIfAborted();
    const accepted = await response;
    decision = accepted ? "install" : "skip";
    return accepted;
  } finally {
    unregister();
    context.signal.removeEventListener("abort", abort);
    await emit(SessionEventType.PluginInstallResolved, {
      interactionId,
      pluginId: plugin.pluginId,
      toolCallId: context.toolCallId,
      decision,
      turnId: context.turnId,
    });
  }
}
