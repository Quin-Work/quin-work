// 上游 a4b44451 packages/shared/src/web-remote-relay/contract.ts 的回归测试（Quin 侧补充）。
// 本文件只校验 contract 层（wire schema 与错误分类）；退避/心跳口径的用例在 domain 层同目录，
// 避免 contract 层反向依赖 domain（architecture-policy 的 layer-direction）。
import { describe, expect, it } from "vitest";
import {
  WEB_REMOTE_CONTROL_RELAY_V2_HTTP,
  WEB_REMOTE_CONTROL_RELAY_V2_WS_PATH,
  WebRemoteControlV2ConnectionError,
  parseWebRemoteControlRelayV2HttpResponse,
  parseWebRemoteControlRelayV2IncomingMessage,
  parseWebRemoteControlRelayV2OutgoingMessage,
} from "./contract.js";

describe("relay V2 wire contract", () => {
  it("只接受严格字段的入站消息，未知字段整帧丢弃", () => {
    expect(
      parseWebRemoteControlRelayV2IncomingMessage({
        type: "auth_ack",
        device_sid: "sid-1",
        pair_status: "matched",
      }),
    ).toMatchObject({ type: "auth_ack", pair_status: "matched" });
    // strictObject：多余字段不能静默通过，否则畸形帧会被当成合法 ACK。
    expect(
      parseWebRemoteControlRelayV2IncomingMessage({
        type: "auth_ack",
        device_sid: "sid-1",
        pair_status: "matched",
        injected: 1,
      }),
    ).toBeNull();
    expect(parseWebRemoteControlRelayV2IncomingMessage({ type: "data" })).toBeNull();
  });

  it("出站消息只允许 auth_init / pair_status_query / data 三种", () => {
    expect(
      parseWebRemoteControlRelayV2OutgoingMessage({ type: "pair_status_query" }),
    ).toMatchObject({ type: "pair_status_query" });
    expect(parseWebRemoteControlRelayV2OutgoingMessage({ type: "auth_ack" })).toBeNull();
  });

  it("HTTP 响应区分成功与业务错误码，未知字段向后兼容", () => {
    const ok = parseWebRemoteControlRelayV2HttpResponse("list", {
      code: 0,
      msg: "ok",
      data: [
        {
          device_sid: "sid-1",
          device_mid: "mid-1",
          online: true,
          created_at: 1_700_000_000,
          meta: { name: "desk", platform: "win32" },
          future_field: "ignored",
        },
      ],
    });
    expect(ok).toMatchObject({ code: 0 });
    expect(parseWebRemoteControlRelayV2HttpResponse("list", { code: 400, msg: "bad" })).toMatchObject(
      { code: 400 },
    );
    // code=0 但 data 形状不对，不能当成空列表放过去。
    expect(parseWebRemoteControlRelayV2HttpResponse("list", { code: 0, msg: "ok", data: [{}] })).toBeNull();
  });

  it("HTTP 路径与错误分类是固定契约", () => {
    expect(WEB_REMOTE_CONTROL_RELAY_V2_HTTP.token).toEqual({
      method: "POST",
      path: "/api/v1/remote/token",
    });
    expect(WEB_REMOTE_CONTROL_RELAY_V2_WS_PATH).toBe("/api/v1/remote/ws2");
    const error = new WebRemoteControlV2ConnectionError("relay-unavailable", true);
    // 只暴露分类，不携带服务端正文或 URL。
    expect(error.message).toBe("relay-unavailable");
    expect(error.retryable).toBe(true);
  });
});
