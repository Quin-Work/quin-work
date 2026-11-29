import { describe, expect, it, vi } from "vitest";
import { HostMessageTypes, HostResponseTypes } from "@quin/shared";
import { createHostProviderProvisioningStatus } from "../src/provider-provisioning-status/hostProviderProvisioningStatus.js";

type LaneRequest = {
  type: string;
  requestId: string;
  sourceServerId: string;
  action: "read" | "wait" | "retry";
};

function setup(postMessage: (message: unknown) => void = vi.fn()) {
  const bridge = createHostProviderProvisioningStatus(postMessage);
  const requests = () =>
    (postMessage as unknown as { mock: { calls: [LaneRequest][] } }).mock.calls.map(
      ([message]) => message,
    );
  return { bridge, requests };
}

describe("Host 侧 Provider Provisioning lane 桥", () => {
  it("getStatus 按 waitForIdle 发 read / wait，retry 发 retry", async () => {
    const { bridge, requests } = setup();

    void bridge.service.getStatus({ sourceServerId: "server-1" });
    void bridge.service.getStatus({ sourceServerId: "server-1", waitForIdle: true });
    void bridge.service.retry({ sourceServerId: "server-1" });

    const sent = requests();
    expect(sent).toHaveLength(3);
    expect(sent.map((request) => request.type)).toEqual([
      HostResponseTypes.ProviderProvisioningLaneRequest,
      HostResponseTypes.ProviderProvisioningLaneRequest,
      HostResponseTypes.ProviderProvisioningLaneRequest,
    ]);
    expect(sent.map((request) => request.action)).toEqual(["read", "wait", "retry"]);
    expect(sent.every((request) => request.sourceServerId === "server-1")).toBe(true);
    expect(new Set(sent.map((request) => request.requestId)).size).toBe(3);
  });

  it("按 requestId 把结果交回对应等待项", async () => {
    const { bridge, requests } = setup();
    const first = bridge.service.getStatus({ sourceServerId: "server-1" });
    const second = bridge.service.retry({ sourceServerId: "server-1" });
    const [firstRequest, secondRequest] = requests();

    expect(
      bridge.handleResult({
        type: HostMessageTypes.ProviderProvisioningLaneResult,
        requestId: secondRequest!.requestId,
        status: { lane: "none" },
      }),
    ).toBe(true);
    await expect(second).resolves.toEqual({ lane: "none" });

    bridge.handleResult({
      type: HostMessageTypes.ProviderProvisioningLaneResult,
      requestId: firstRequest!.requestId,
      status: { lane: "present", running: true },
    });
    await expect(first).resolves.toEqual({ lane: "present", running: true });
  });

  it("未知 requestId 返回 false，不制造等待项", () => {
    const { bridge } = setup();

    expect(
      bridge.handleResult({
        type: HostMessageTypes.ProviderProvisioningLaneResult,
        requestId: "unknown",
        status: { lane: "none" },
      }),
    ).toBe(false);
  });

  it("投递失败时拒绝且不留下永久 pending 的等待项", async () => {
    const postMessage = vi.fn((_message: unknown) => {
      throw new Error("parentPort unavailable");
    });
    const { bridge, requests } = setup(postMessage);

    await expect(bridge.service.getStatus({ sourceServerId: "server-1" })).rejects.toThrow(
      "parentPort unavailable",
    );
    // 请求已被回收：同一 requestId 的迟到结果不会被误认。
    expect(
      bridge.handleResult({
        type: HostMessageTypes.ProviderProvisioningLaneResult,
        requestId: requests()[0]!.requestId,
        status: { lane: "none" },
      }),
    ).toBe(false);
  });
});
