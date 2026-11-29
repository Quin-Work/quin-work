import { describe, expect, it, vi } from "vitest";
import { V4_WIRE_PROTOCOL_VERSION } from "@quin/shared/quin-protocol-v4";
import { createAgentConversationTransport } from "../src/v4/agentConversationTransport.js";

type CapabilityState = "on" | "off" | "legacy";

function setupAgent(capability: CapabilityState) {
  const conversationInputPredictionV4 = vi.fn(
    async (params: { requestId?: string }) =>
      ({
        decision: "show" as const,
        candidates: [{ text: " 再跑一次", confidence: 0.9 }],
        topConfidence: 0.9,
        ...(params.requestId !== undefined ? { requestId: params.requestId } : {}),
      }),
  );
  const service = {
    helloConversationV4: vi.fn(async () => ({
      kind: "hello" as const,
      protocolVersion: V4_WIRE_PROTOCOL_VERSION,
      connectionId: "host-rpc-1",
      clientMode: "desktop-continuous" as const,
      deliveryProfile: "continuous" as const,
      serverTime: 1,
      capabilities: {
        nativeDialogs: true,
        localTerminal: true,
        binaryFrames: false,
        compression: "none" as const,
        // legacy = 老 Host 根本没有这个字段。
        ...(capability === "legacy" ? {} : { inputPrediction: capability === "on" }),
      },
      auth: {},
    })),
    initializeConversationV4: vi.fn(async () => {}),
    conversationInputPredictionV4,
  };
  const transport = createAgentConversationTransport(
    service as unknown as Parameters<typeof createAgentConversationTransport>[0],
    { workspacePath: "/ws/quin" },
  );
  return { transport, conversationInputPredictionV4 };
}

describe("createAgentConversationTransport.inputPrediction", () => {
  it("hello 宣告 capability 时转发到 service，并补齐 workspace 参数", async () => {
    const { transport, conversationInputPredictionV4 } = setupAgent("on");
    const result = await transport.inputPrediction({
      sessionId: "s-1",
      revision: 3,
      draft: "跑",
      requestId: "prediction-1",
    });

    expect(conversationInputPredictionV4).toHaveBeenCalledTimes(1);
    expect(conversationInputPredictionV4.mock.calls[0]![0]).toMatchObject({
      workspacePath: "/ws/quin",
      sessionId: "s-1",
      revision: 3,
      draft: "跑",
      requestId: "prediction-1",
    });
    expect(result.decision).toBe("show");
  });

  it("能力位为 false 时不发 RPC，直接回 unavailable", async () => {
    const { transport, conversationInputPredictionV4 } = setupAgent("off");
    const result = await transport.inputPrediction({
      sessionId: "s-1",
      revision: 3,
      requestId: "prediction-1",
    });

    expect(conversationInputPredictionV4).not.toHaveBeenCalled();
    expect(result).toEqual({
      decision: "unavailable",
      candidates: [],
      topConfidence: 0,
      requestId: "prediction-1",
    });
  });

  it("老 Host 缺字段（等价 false）时同样不发起", async () => {
    const { transport, conversationInputPredictionV4 } = setupAgent("legacy");
    const result = await transport.inputPrediction({ sessionId: "s-1", revision: 0 });

    expect(conversationInputPredictionV4).not.toHaveBeenCalled();
    expect(result.decision).toBe("unavailable");
    expect(result.requestId).toBeUndefined();
  });
});
