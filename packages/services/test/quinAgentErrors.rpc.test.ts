import { ChannelClient, ChannelServer, createQueuePair, ProxyChannel } from "@quin/rpc";
import { describe, expect, it } from "vitest";
import { IQuinAgentService } from "#src/agent-runtime/quinAgent.js";
import {
  QUIN_AGENT_MCP_STATUS_MODE_UNSUPPORTED_ERROR_CODE,
  QuinAgentMcpStatusModeUnsupportedError,
} from "#src/agent-runtime/quinAgentErrors.js";

describe("Quin Work Agent RPC errors", () => {
  it("preserves the MCP status-only unsupported code across ChannelClient RPC", async () => {
    const [serverProtocol, clientProtocol] = createQueuePair();
    const server = new ChannelServer(serverProtocol, "test");
    const client = new ChannelClient(clientProtocol);
    server.registerChannel(
      IQuinAgentService.channelName,
      ProxyChannel.fromService({
        async listMcpServerStatuses() {
          throw new QuinAgentMcpStatusModeUnsupportedError();
        },
      }),
    );
    const service = ProxyChannel.toService<IQuinAgentService>(
      client.getChannel(IQuinAgentService.channelName),
    );

    try {
      await expect(
        service.listMcpServerStatuses({
          mcpServers: [],
          mode: "status",
          workspacePath: "/tmp/workspace",
        }),
      ).rejects.toMatchObject({
        code: QUIN_AGENT_MCP_STATUS_MODE_UNSUPPORTED_ERROR_CODE,
        name: "QuinAgentMcpStatusModeUnsupportedError",
      });
    } finally {
      client.dispose();
      server.dispose();
    }
  });
});
