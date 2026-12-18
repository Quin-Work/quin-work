import { describe, expect, it } from "vitest";
import type { Logger } from "@quin/contracts";
import {
  toWellFormedModelRequest,
  type AiSdkModelTextRequest,
} from "../src/model/runner.js";

/** 只关心 messages / tools / responseJsonSchema，其余字段用最小桩。 */
function request(overrides: Record<string, unknown>): AiSdkModelTextRequest {
  return { messages: [], ...overrides } as unknown as AiSdkModelTextRequest;
}

function recordingLogger(): { logger: Logger; calls: Array<Record<string, unknown>> } {
  const calls: Array<Record<string, unknown>> = [];
  const logger = {
    debug: () => {},
    info: () => {},
    warn: (_message: string, context?: Record<string, unknown>) => {
      calls.push(context ?? {});
    },
    error: () => {},
  } as unknown as Logger;
  return { logger, calls };
}

describe("toWellFormedModelRequest", () => {
  it("把消息文本里的孤立代理项替换为 U+FFFD 并保留其余字段", () => {
    const broken = `前${String.fromCharCode(0xd83d)}后`;
    const { logger, calls } = recordingLogger();
    const result = toWellFormedModelRequest(
      request({ messages: [{ role: "user", content: broken }] }),
      logger,
    );

    expect((result.messages as Array<{ content: string }>)[0]?.content).toBe("前�后");
    expect(calls).toHaveLength(1);
    expect(calls[0]?.event).toBe("model.request.lone_surrogate_sanitized");
    expect(calls[0]?.replacedStrings).toBe(1);
  });

  it("没有孤立代理项时原样返回同一对象（不产生副本）", () => {
    const input = request({ messages: [{ role: "user", content: "正常文本 😀" }] });
    const { logger, calls } = recordingLogger();

    expect(toWellFormedModelRequest(input, logger)).toBe(input);
    expect(calls).toHaveLength(0);
  });

  it("只在改动路径上产生新对象，未改动的分支保持引用", () => {
    const cleanMessage = { role: "assistant", content: "干净" };
    const input = request({
      messages: [cleanMessage, { role: "user", content: `${String.fromCharCode(0xdc00)}坏` }],
    });

    const result = toWellFormedModelRequest(input);
    const messages = result.messages as Array<{ content: string }>;

    expect(result).not.toBe(input);
    expect(messages[0]).toBe(cleanMessage);
    expect(messages[1]?.content).toBe("�坏");
  });

  it("清洗工具描述与输入 schema 里的字符串", () => {
    const bad = `${String.fromCharCode(0xd83d)}`;
    const input = request({
      tools: [
        {
          name: "read_file",
          description: `说明${bad}`,
          inputSchema: { type: "object", properties: { note: { const: `值${bad}` } } },
        },
      ],
    });

    const result = toWellFormedModelRequest(input);
    const tool = (result.tools as Array<Record<string, unknown>>)[0];

    expect(tool?.description).toBe("说明�");
    expect(JSON.stringify(tool?.inputSchema)).toContain("�");
  });
});
