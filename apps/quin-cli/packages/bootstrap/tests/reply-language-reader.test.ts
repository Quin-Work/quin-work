import { describe, expect, it } from "vitest";
import type { QuinProtocolMethod } from "@quin/shared";
import { createReplyLanguageReader } from "../src/quin-protocol/workspace-model-runtime.js";
import type { QuinProtocolAgentServerContext } from "../src/quin-protocol/server-types.js";

// 回复语言的独立反向请求（docs/i18n/agent-reply-language.md）：Host 从内存同步应答，
// 单独的方法与 2s 短超时让这次读取的耗时可控；只做传输，失败原样抛给 core（core 跳过本次公告）。

function createContext(respond: (language: string | null) => unknown) {
  const calls: Array<{
    method: QuinProtocolMethod;
    params: unknown;
    options?: { signal?: AbortSignal; timeoutMs?: number };
  }> = [];
  const context = {
    requestClient: async (
      method: QuinProtocolMethod,
      params: unknown,
      _schema: unknown,
      options?: { signal?: AbortSignal; timeoutMs?: number },
    ) => {
      calls.push({ method, params, options });
      return respond("简体中文");
    },
  } as unknown as QuinProtocolAgentServerContext;
  return { calls, context };
}

const traceContext = {
  traceId: "trace-reply-language",
  spanId: "span-reply-language",
} as never;

describe("reply language reader", () => {
  it("requests session/readReplyLanguage with the session and a short timeout", async () => {
    const { calls, context } = createContext((language) => ({ language }));
    const read = createReplyLanguageReader(context);

    await expect(read({ sessionId: "sess_1" as never, traceContext })).resolves.toBe("简体中文");

    expect(calls).toHaveLength(1);
    expect(calls[0]?.method).toBe("session/readReplyLanguage");
    expect(calls[0]?.params).toEqual({ sessionId: "sess_1" });
    expect(calls[0]?.options?.timeoutMs).toBe(2_000);
  });

  it("maps an unset language to null", async () => {
    const { context } = createContext(() => ({ language: null }));
    const read = createReplyLanguageReader(context);

    await expect(read({ sessionId: "sess_1" as never, traceContext })).resolves.toBeNull();
  });

  it("passes the caller signal through and rethrows transport failures", async () => {
    const controller = new AbortController();
    const context = {
      requestClient: async (
        _method: QuinProtocolMethod,
        _params: unknown,
        _schema: unknown,
        options?: { signal?: AbortSignal },
      ) => {
        expect(options?.signal).toBe(controller.signal);
        throw new Error("host disconnected");
      },
    } as unknown as QuinProtocolAgentServerContext;
    const read = createReplyLanguageReader(context);

    await expect(
      read({ sessionId: "sess_1" as never, signal: controller.signal, traceContext }),
    ).rejects.toThrow("host disconnected");
  });
});
