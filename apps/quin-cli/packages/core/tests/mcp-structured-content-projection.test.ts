// @vitest-environment node
/**
 * MCP 结果投影：优先模型可见 content，空内容才回退 structuredContent。
 *
 * 背景（2026-08-19 产品反馈）：CUA 等成功结果携带 structuredContent: undefined
 * 的空键时，通用 bridge 仍追加 "Structured content:\n"（stringify(undefined)
 * 为空串），模型每次都看到一段无信息量的尾巴。
 *
 * 双写修复：content 已经是服务端给模型的表示，只要它有可见块就不再叠加
 * structuredContent；producer 把错误恢复详情写进 content，应用侧读 structuredContent。
 */
import { describe, expect, it } from "vitest";

import { registerMcpTools } from "../src/mcp/index.js";
import { createToolRegistry } from "../src/tool/registry.js";
import type { McpPort } from "@quin/shared";

describe("formatMcpToolResult structuredContent projection", () => {
  // 最小 mock port（与 mcp-tool-bridge.test.ts 的 createMockMcpPort 同形）；
  // 本用例组只消费 registerMcpTools 的 descriptor→entry 注册，port 不被调用。
  const createMockMcpPort = (): McpPort =>
    ({
      connectConfiguredServers: async () => ({ statuses: {}, tools: [] }),
      connectServer: async () => ({
        status: "connected",
        transport: "stdio",
        toolCount: 1,
        updatedAt: "now",
      }),
      disconnectServer: async () => undefined,
      status: async () => ({}),
      listTools: async () => [],
      callTool: async () => ({ content: [] }),
      close: async () => {},
    }) as McpPort;

  function structuredToolEntry() {
    const registry = createToolRegistry();
    registerMcpTools(registry, createMockMcpPort(), [
      {
        serverName: "modern",
        toolName: "structured",
        inputSchema: { type: "object" },
      },
    ]);
    return registry.get("mcp__modern__structured");
  }

  it("undefined 值不投影（CUA 成功结果空尾巴修复）", () => {
    const entry = structuredToolEntry();
    expect(
      entry?.formatModelContent?.({
        content: [{ type: "text", text: '{"pid":18067}' }],
        structuredContent: undefined,
      }),
    ).toBe('{"pid":18067}');
  });

  it("null / 空对象 / 空数组值同样不投影", () => {
    const entry = structuredToolEntry();
    for (const empty of [null, {}, []]) {
      expect(
        entry?.formatModelContent?.({
          content: [{ type: "text", text: "ok" }],
          structuredContent: empty,
        }),
      ).toBe("ok");
    }
  });

  // 双写修复：content 是服务端给模型的表示，有可见块时不再叠加 structuredContent。
  it("错误结果同样优先 content", () => {
    expect(
      structuredToolEntry()?.formatModelContent?.({
        content: [{ type: "text", text: "blocked" }],
        isError: true,
        structuredContent: { action_sent: true, request_delivery_state: "possibly_sent" },
      }),
    ).toBe("MCP tool returned an error:\nblocked");
  });

  // 没有可见块（含空文本块被丢弃）时回退结构化结果；false/0 这类有值标量同样要投影。
  it.each([null, {}, [], false, 0, "result", [1, 2]])("空 content 回退 JSON 值 %j", (structuredContent) => {
    expect(
      structuredToolEntry()?.formatModelContent?.({
        content: [{ type: "text", text: "" }],
        structuredContent,
      }),
    ).toBe(`Structured content:\n${JSON.stringify(structuredContent, null, 2)}`);
  });
});
