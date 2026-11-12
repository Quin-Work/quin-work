import { createMessagePortServiceConnection } from "@quin/client";
import { InternalChannels } from "@quin/shared";
import { registerSourceSettingsServices } from "@quin/ui";

/**
 * 数据同步：接收 main 转进来的 source-settings MessagePort，建立目标设备的配置面服务连接。
 *
 * 端口由 preload 从 `InternalChannels.SourceSettingsServicePort` 转发到 window；
 * 这里把它包成 IServiceAccessor 并登记到 sourceSettingsServiceStore，
 * 数据同步弹窗据此拿到「目标设备」那一侧的技能/MCP/插件服务。
 */
export function handleSourceSettingsServicePortMessage(event: MessageEvent): boolean {
  if (
    typeof event.data !== "object" ||
    event.data === null ||
    !("type" in event.data) ||
    event.data.type !== InternalChannels.SourceSettingsServicePort
  ) {
    return false;
  }
  const sourceServerId =
    "sourceServerId" in event.data && typeof event.data.sourceServerId === "string"
      ? event.data.sourceServerId
      : "";
  const attachmentId =
    "attachmentId" in event.data && typeof event.data.attachmentId === "string"
      ? event.data.attachmentId
      : "";
  const port = event.ports[0];
  if (!sourceServerId || !attachmentId || !port) {
    port?.close();
    return true;
  }
  const connection = createMessagePortServiceConnection(port);
  const release = registerSourceSettingsServices({
    sourceServerId,
    attachmentId,
    services: connection.services,
    dispose: connection.dispose,
  });
  port.addEventListener("close", release, { once: true });
  return true;
}
