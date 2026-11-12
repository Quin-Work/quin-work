// @vitest-environment node

import { describe, expect, it } from "vitest";
import { derivePairingDisplayStatus } from "@/web-remote-control/domain/presentation.js";

describe("derivePairingDisplayStatus", () => {
  it("未开启时映射为 idle（灰点 / 未开启）", () => {
    expect(derivePairingDisplayStatus({ state: "idle" })).toEqual({ status: "idle" });
  });

  it("启动中映射为 starting", () => {
    expect(derivePairingDisplayStatus({ state: "starting" })).toEqual({ status: "starting" });
  });

  it("启动失败时把原因带进 error", () => {
    expect(derivePairingDisplayStatus({ state: "error", message: "boom" })).toEqual({
      status: "error",
      error: "boom",
    });
  });

  it("已就绪但手机未连接时映射为 running（橙点 / 等待手机连接）", () => {
    const result = derivePairingDisplayStatus({
      state: "ready",
      url: "http://192.168.1.2:5174/?token=abc",
      altUrls: [],
      loopbackOnly: false,
      remoteConnected: false,
      remoteDevice: "Windows x86_64",
    });

    expect(result.status).toBe("running");
    expect(result.qrUrl).toBe("http://192.168.1.2:5174/?token=abc");
    expect(result.connectUrl).toBe(result.qrUrl);
    expect(result.mobileConnected).toBeUndefined();
  });

  it("手机已连接时映射为 active 并带上设备标识", () => {
    const result = derivePairingDisplayStatus({
      state: "ready",
      url: "http://192.168.1.2:5174/?token=abc",
      altUrls: [],
      loopbackOnly: false,
      remoteConnected: true,
      remoteDevice: "Windows x86_64",
    });

    expect(result.status).toBe("active");
    expect(result.mobileConnected).toBe(true);
    expect(result.mobileDeviceInfo?.name).toBe("Windows x86_64");
  });
});
