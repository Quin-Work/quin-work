import { ChannelClient, ChannelServer, createQueuePair, ProxyChannel } from "@luan/rpc";
import { describe, expect, it } from "vitest";
import { ILuanAgentService } from "#src/agent-runtime/luanAgent.js";
import {
  LUAN_AGENT_MCP_STATUS_MODE_UNSUPPORTED_ERROR_CODE,
  LuanAgentMcpStatusModeUnsupportedError,
} from "#src/agent-runtime/luanAgentErrors.js";

describe("Luan Work Agent RPC errors", () => {
  it("preserves the MCP status-only unsupported code across ChannelClient RPC", async () => {
    const [serverProtocol, clientProtocol] = createQueuePair();
    const server = new ChannelServer(serverProtocol, "test");
    const client = new ChannelClient(clientProtocol);
    server.registerChannel(
      ILuanAgentService.channelName,
      ProxyChannel.fromService({
        async listMcpServerStatuses() {
          throw new LuanAgentMcpStatusModeUnsupportedError();
        },
      }),
    );
    const service = ProxyChannel.toService<ILuanAgentService>(
      client.getChannel(ILuanAgentService.channelName),
    );

    try {
      await expect(
        service.listMcpServerStatuses({
          mcpServers: [],
          mode: "status",
          workspacePath: "/tmp/workspace",
        }),
      ).rejects.toMatchObject({
        code: LUAN_AGENT_MCP_STATUS_MODE_UNSUPPORTED_ERROR_CODE,
        name: "LuanAgentMcpStatusModeUnsupportedError",
      });
    } finally {
      client.dispose();
      server.dispose();
    }
  });
});
