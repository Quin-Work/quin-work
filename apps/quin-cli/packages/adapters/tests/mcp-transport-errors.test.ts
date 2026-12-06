/**
 * MCP 传输错误分类：决定「重连后能不能重试一次」。
 * 判据必须来自结构化字段（HTTP 状态/错误码），不能靠错误文本猜——否则服务端的
 * JSON-RPC 业务错误、响应丢失、HTTP 500 都会被误当成断连而重放工具调用。
 */
import { describe, expect, it } from "vitest";
import { ProtocolError, SdkError, SdkErrorCode, SdkHttpError } from "@modelcontextprotocol/client";
import { classifyTransportError, isRetryableCallError } from "../src/mcp/transport-errors.js";

function httpError(code: SdkErrorCode, status: number, text?: string): SdkHttpError {
  return new SdkHttpError(code, `HTTP ${status}`, {
    status,
    ...(text === undefined ? {} : { text }),
  });
}

describe("classifyTransportError", () => {
  it("带 session 的 POST 404 判为会话过期", () => {
    const error = httpError(SdkErrorCode.ClientHttpNotImplemented, 404);
    expect(classifyTransportError(error, { sessionId: "session-1" })).toBe("session_expired");
    expect(classifyTransportError(error, { sessionId: undefined })).toBe("other");
  });

  it("正文表示会话不存在的 400 判为会话过期，其它 400 不是", () => {
    const expired = httpError(
      SdkErrorCode.ClientHttpNotImplemented,
      400,
      "Mcp-Session-Id header is required",
    );
    expect(classifyTransportError(expired, { sessionId: "session-1" })).toBe("session_expired");
    const badRequest = httpError(SdkErrorCode.ClientHttpNotImplemented, 400, "invalid arguments");
    expect(classifyTransportError(badRequest, { sessionId: "session-1" })).toBe("other");
  });

  it("GET 事件流打开失败只说明不提供推送流，连接仍可用", () => {
    const error = httpError(SdkErrorCode.ClientHttpFailedToOpenStream, 405);
    expect(classifyTransportError(error, { sessionId: "session-1" })).toBe("stream_open_failed");
  });

  it("非 SDK HTTP 错误一律 other", () => {
    expect(classifyTransportError(new Error("boom"), { sessionId: "session-1" })).toBe("other");
  });
});

describe("isRetryableCallError", () => {
  it("只对 Streamable HTTP 重试", () => {
    const closed = new SdkError(SdkErrorCode.ConnectionClosed, "Connection closed");
    expect(isRetryableCallError(closed, { type: "http", hadSessionId: true })).toBe(true);
    expect(isRetryableCallError(closed, { type: "stdio", hadSessionId: true })).toBe(false);
    expect(isRetryableCallError(closed, { type: "sse", hadSessionId: true })).toBe(false);
  });

  it("会话过期的 404 要求调用开始时已有 session ID", () => {
    const notFound = httpError(SdkErrorCode.ClientHttpNotImplemented, 404);
    expect(isRetryableCallError(notFound, { type: "http", hadSessionId: true })).toBe(true);
    // 无状态 server 的 404 是普通错误，重试只会重复失败。
    expect(isRetryableCallError(notFound, { type: "http", hadSessionId: false })).toBe(false);
  });

  it("HTTP 500 与响应丢失不重试", () => {
    const serverError = httpError(SdkErrorCode.ClientHttpNotImplemented, 500);
    expect(isRetryableCallError(serverError, { type: "http", hadSessionId: true })).toBe(false);
    expect(
      isRetryableCallError(new Error("Not connected"), { type: "http", hadSessionId: true }),
    ).toBe(false);
  });

  it("JSON-RPC -32000 只在消息表示连接关闭时重试", () => {
    expect(
      isRetryableCallError(new ProtocolError(-32_000, "Connection closed"), {
        type: "http",
        hadSessionId: true,
      }),
    ).toBe(true);
    // 服务端自己报的 -32000 Not connected 是业务错误，不能重放调用。
    expect(
      isRetryableCallError(new ProtocolError(-32_000, "Not connected"), {
        type: "http",
        hadSessionId: true,
      }),
    ).toBe(false);
    expect(
      isRetryableCallError(new ProtocolError(-32_601, "Connection closed"), {
        type: "http",
        hadSessionId: true,
      }),
    ).toBe(false);
  });
});
