import { describe, expect, it } from "vitest";
import type { Model, ToolSearchCandidate } from "@quin/contracts";
import {
  buildToolExposure,
  buildToolSearchAnnouncement,
  resolveToolSearchMode,
} from "../src/tool/search/exposure.js";
import { collectDiscoveredTools } from "../src/tool/search/history.js";
import { searchTools } from "../src/tool/search/search.js";
import { createToolRegistry } from "../src/tool/registry.js";
import { toolSearchToolEntry } from "../src/tool/handlers/tool-search.js";
import { deferredToolCallEntry } from "../src/tool/handlers/deferred-tool-call.js";
import { todoWriteToolEntry } from "../src/tool/handlers/todo.js";
import { webFetchToolEntry } from "../src/tool/handlers/webfetch.js";
import type { RuntimeMessageEntry } from "../src/agent/message-history.js";
import { createTestRuntimeModel } from "./test-runtime-model.js";

const catalog: ToolSearchCandidate[] = [
  { name: "Read", aliases: ["read_file"], deferred: false, description: "Read files" },
  { name: "WebFetch", deferred: true, description: "Fetch content from a URL" },
  {
    name: "mcp__slack__send_message",
    deferred: true,
    description: "Send messages",
    mcp: { serverName: "slack", toolName: "send_message" },
  },
  { name: "mcp__slack__search", deferred: true, description: "Search messages" },
  { name: "mcp__comms__send", deferred: true, description: "Send to slack" },
];

function testModel(
  propertyOverrides: { supportsToolCall?: boolean } = {},
  requestCapabilities?: Model["requestCapabilities"],
): Model {
  return createTestRuntimeModel({
    generateText: async () => ({ finishReason: "stop", text: "" }),
    propertyOverrides,
    ...(requestCapabilities === undefined ? {} : { requestCapabilities }),
  });
}

function exposedTools(mode: "off" | "local" | "auto") {
  const registry = createToolRegistry();
  [toolSearchToolEntry, deferredToolCallEntry, todoWriteToolEntry, webFetchToolEntry].forEach(
    (entry) => registry.register(entry),
  );
  return { registry, tools: registry.toContracts(), mode };
}

describe("ToolSearch 检索", () => {
  it("select: 支持规范名与兼容别名，且不截断显式选择", () => {
    expect(searchTools("select:WebFetch,read_file,WebFetch,missing", catalog, 1)).toEqual([
      "WebFetch",
      "Read",
    ]);
    expect(searchTools("select:send_message", catalog)).toEqual(["mcp__slack__send_message"]);
  });

  it("关键词检索按名称/描述/必需词打分", () => {
    expect(searchTools("slack send", catalog)).toContain("mcp__slack__send_message");
    expect(searchTools("+search slack", catalog)).toEqual(["mcp__slack__search"]);
    expect(searchTools("+absent slack", catalog)).toEqual([]);
  });
});

describe("ToolSearch 模式解析（协议声明决定 off/local/native）", () => {
  it("off 恒为 off，未声明能力时 auto/local 落到 local", () => {
    const model = testModel();
    expect(resolveToolSearchMode(model, "off")).toBe("off");
    expect(resolveToolSearchMode(model, "auto")).toBe("local");
    expect(resolveToolSearchMode(model, "local")).toBe("local");
    expect(resolveToolSearchMode(model)).toBe("off");
  });

  it("native 只校验协议：未声明或不支持时报协议错误，支持即放行", () => {
    // 未声明能力（旧 Model 实现）与 OpenAI 系协议：按上游口径报协议不符。
    expect(() => resolveToolSearchMode(testModel(), "native")).toThrow(
      /requires an Anthropic Messages provider/,
    );
    expect(
      () =>
        resolveToolSearchMode(
          testModel({}, { toolSearch: { protocolSupported: false, defaultEnabled: false } }),
          "native",
        ),
    ).toThrow(/requires an Anthropic Messages provider/);
    // 协议支持即进入 native：deferLoading 注入与 provider 侧执行已接线。
    expect(
      resolveToolSearchMode(
        testModel({}, { toolSearch: { protocolSupported: true, defaultEnabled: false } }),
        "native",
      ),
    ).toBe("native");
  });

  it("auto 只在「协议支持且默认开启」时落到 native，否则保持 local", () => {
    const nativeCapable = testModel(
      {},
      { toolSearch: { protocolSupported: true, defaultEnabled: true } },
    );
    expect(resolveToolSearchMode(nativeCapable, "auto")).toBe("native");
    // 协议支持但未声明默认开启：不越过产品默认值，仍走 local。
    const protocolOnly = testModel(
      {},
      { toolSearch: { protocolSupported: true, defaultEnabled: false } },
    );
    expect(resolveToolSearchMode(protocolOnly, "auto")).toBe("local");
    expect(resolveToolSearchMode(protocolOnly, "local")).toBe("local");
  });

  it("未声明或声明不支持时 local 行为与迁移前一致", () => {
    const undeclared = testModel();
    const unsupported = testModel({}, { toolSearch: { protocolSupported: false, defaultEnabled: false } });
    for (const model of [undeclared, unsupported]) {
      expect(resolveToolSearchMode(model, "auto")).toBe("local");
      expect(resolveToolSearchMode(model, "local")).toBe("local");
      expect(resolveToolSearchMode(model, "off")).toBe("off");
    }
  });

  it("不支持工具调用的 provider 下 local 报错、auto 降级 off", () => {
    const model = testModel({ supportsToolCall: false });
    expect(() => resolveToolSearchMode(model, "local")).toThrow(/supports tool calls/);
    expect(resolveToolSearchMode(model, "auto")).toBe("off");
  });
});

describe("ToolSearch off 回归（迁移前行为）", () => {
  it("off 时控制工具不可见、无 deferLoading、历史原样、无公告", () => {
    const { registry, tools, mode } = exposedTools("off");
    const entries: RuntimeMessageEntry[] = [
      {
        message: {
          role: "tool",
          toolName: "ToolSearch",
          toolCallId: "legacy",
          content: [{ type: "tool_reference", toolName: "WebFetch" }],
        },
      },
    ];
    const exposure = buildToolExposure({ mode, model: testModel(), tools, registry, entries });

    expect(exposure.enabled).toBe(false);
    expect(exposure.reason).toBe("provider_disabled");
    expect(exposure.tools.map((tool) => tool.name).sort()).toEqual(["TodoWrite", "WebFetch"]);
    for (const tool of exposure.tools) expect(tool.deferLoading).toBeUndefined();
    // 迁移前历史里不可能有引用块；若残留（local 会话改用 off 打开），必须移除而不是交给 provider。
    expect(exposure.entries[0]).toMatchObject({
      message: {
        content: [{ type: "text", text: "[Tool references removed - tool search not enabled]" }],
      },
    });
    // 普通历史在 off 下逐条保持原对象（零拷贝、零改写）。
    const plain: RuntimeMessageEntry[] = [
      { message: { role: "user", content: "hello" } },
      { message: { role: "tool", toolName: "Read", toolCallId: "r1", content: "file" } },
    ];
    const plainExposure = buildToolExposure({
      mode,
      model: testModel(),
      tools,
      registry,
      entries: plain,
    });
    expect(plainExposure.entries).toEqual(plain);
    expect(
      buildToolSearchAnnouncement({ mode, model: testModel(), tools, registry, entries }),
    ).toBeUndefined();
  });
});

describe("ToolSearch local 暴露", () => {
  it("只暴露控制入口与常驻工具，并按目录生成公告", () => {
    const { registry, tools, mode } = exposedTools("local");
    const exposure = buildToolExposure({ mode, model: testModel(), tools, registry, entries: [] });

    expect(exposure.enabled).toBe(true);
    expect(exposure.context.mode).toBe("local");
    // local 换名：与 provider 侧执行的 canonical ToolSearch 区分。
    expect(exposure.tools.map((tool) => tool.name).sort()).toEqual([
      "DeferredToolCall",
      "LocalToolSearch",
      "WebFetch",
    ]);
    const search = exposure.tools.find((tool) => tool.name === "LocalToolSearch");
    expect(search?.description).toContain("DeferredToolCall");

    const announcement = buildToolSearchAnnouncement({
      mode,
      model: testModel(),
      tools,
      registry,
      entries: [],
    });
    expect(announcement?.kind).toBe("attachment");
    expect(announcement?.content).toContain("TodoWrite");
    expect(announcement?.content).toContain("LocalToolSearch");
    expect(announcement?.metadata.toolSearchAnnouncement?.addedNames).toEqual(["TodoWrite"]);
  });

  it("历史里 canonical 名的搜索调用在 local 请求投影中改名为 LocalToolSearch", () => {
    const { registry, tools, mode } = exposedTools("local");
    const entries: RuntimeMessageEntry[] = [
      {
        message: {
          role: "tool",
          toolName: "ToolSearch",
          toolCallId: "legacy-native",
          content: [{ type: "tool_reference", toolName: "TodoWrite" }],
        },
      },
    ];
    const projected = buildToolExposure({ mode, model: testModel(), tools, registry, entries })
      .entries[0]!;
    if (projected.kind === "attachment") throw new Error("unreachable");
    expect(projected.message.toolName).toBe("LocalToolSearch");
  });

  it("搜索结果里的引用在 local 下展开为 <functions> 定义，并记录已发现", () => {
    const { registry, tools, mode } = exposedTools("local");
    const entries: RuntimeMessageEntry[] = [
      {
        message: {
          role: "tool",
          toolName: "LocalToolSearch",
          toolCallId: "search-1",
          content: [{ type: "tool_reference", toolName: "TodoWrite" }],
        },
      },
    ];
    const exposure = buildToolExposure({ mode, model: testModel(), tools, registry, entries });
    const projected = exposure.entries[0]!;
    expect(projected.kind).not.toBe("attachment");
    if (projected.kind === "attachment") throw new Error("unreachable");
    const blocks = projected.message.content;
    expect(Array.isArray(blocks)).toBe(true);
    if (!Array.isArray(blocks)) throw new Error("unreachable");
    expect(blocks[0]?.type).toBe("text");
    expect(blocks[0]?.type === "text" ? blocks[0].text : "").toContain("<function>");
    expect(blocks.some((block) => block.type === "tool_reference")).toBe(false);
    expect([...collectDiscoveredTools(entries)]).toEqual(["TodoWrite"]);
  });
});

describe("ToolSearch native 暴露", () => {
  const nativeModel = () =>
    testModel({}, { toolSearch: { protocolSupported: true, defaultEnabled: true } });

  it("延迟加载标记落到已发现的 deferred 工具，且不暴露本地包装与 LocalToolSearch", () => {
    const { registry, tools } = exposedTools("local");
    // native 下未加载的 deferred 工具不进工具表；只有在历史里被发现过的才保留并标 deferLoading。
    const entries: RuntimeMessageEntry[] = [
      {
        message: {
          role: "tool",
          toolName: "ToolSearch",
          toolCallId: "native-search",
          content: [{ type: "tool_reference", toolName: "TodoWrite" }],
        },
      },
    ];
    const exposure = buildToolExposure({
      mode: "native",
      model: nativeModel(),
      tools,
      registry,
      entries,
    });

    expect(exposure.enabled).toBe(true);
    expect(exposure.context.mode).toBe("native");
    const byName = new Map(exposure.tools.map((tool) => [tool.name, tool]));
    // provider 执行 search：canonical 名保留，本地包装工具与换名版本都不出现。
    expect(byName.has("ToolSearch")).toBe(true);
    expect(byName.has("LocalToolSearch")).toBe(false);
    expect(byName.has("DeferredToolCall")).toBe(false);
    expect(byName.get("TodoWrite")?.deferLoading).toBe(true);
    expect(byName.get("ToolSearch")?.deferLoading).toBeUndefined();

    const announcement = buildToolSearchAnnouncement({
      mode: "native",
      model: nativeModel(),
      tools,
      registry,
      entries: [],
    });
    expect(announcement?.content).toContain("via ToolSearch");
    expect(announcement?.content).not.toContain("LocalToolSearch");
  });
});

describe("ToolSearch 公告的 MCP 状态", () => {
  type Announcement = NonNullable<ReturnType<typeof buildToolSearchAnnouncement>>;

  function entryFrom(announcement: Announcement): RuntimeMessageEntry {
    return {
      message: { role: "user", content: announcement.content },
      metadata: { source: "tool_search_announcement", ...announcement.metadata },
    } as unknown as RuntimeMessageEntry;
  }

  it("首次出现连接状态时进公告，并把状态写进独立的 metadata 键", () => {
    const { registry, tools, mode } = exposedTools("local");
    const announcement = buildToolSearchAnnouncement({
      mode,
      model: testModel(),
      tools,
      registry,
      entries: [],
      mcp: { pending: ["slow"], needsAuth: [], failed: [] },
    });
    expect(announcement?.content).toContain("still connecting");
    expect(announcement?.content).toContain("LocalToolSearch");
    expect(announcement?.metadata.toolSearchMcpDelta).toEqual({
      mcp: { pending: ["slow"], failed: [] },
    });
  });

  it("状态没变就不再生成公告（名称也没有变化时）", () => {
    const { registry, tools, mode } = exposedTools("local");
    const first = buildToolSearchAnnouncement({
      mode,
      model: testModel(),
      tools,
      registry,
      entries: [],
      mcp: { pending: ["slow"], failed: [] },
    })!;
    const second = buildToolSearchAnnouncement({
      mode,
      model: testModel(),
      tools,
      registry,
      entries: [entryFrom(first)],
      mcp: { pending: ["slow"], failed: [] },
    });
    expect(second).toBeUndefined();
  });

  it("状态变化时再次生成公告", () => {
    const { registry, tools, mode } = exposedTools("local");
    const first = buildToolSearchAnnouncement({
      mode,
      model: testModel(),
      tools,
      registry,
      entries: [],
      mcp: { pending: ["slow"], failed: [] },
    })!;
    const second = buildToolSearchAnnouncement({
      mode,
      model: testModel(),
      tools,
      registry,
      entries: [entryFrom(first)],
      mcp: { pending: ["other"], failed: [] },
    });
    expect(second?.content).toContain("other");
    expect(second?.metadata.toolSearchMcpDelta).toEqual({
      mcp: { pending: ["other"], failed: [] },
    });
    // 名称没有变化时不再写三数组公告，避免旧版本重渲染出空正文。
    expect(second?.metadata.toolSearchAnnouncement).toBeUndefined();
  });

  it("compact 重建不携带 MCP 状态（否则下一次采集会把同一状态当新事件重播）", () => {
    const { registry, tools, mode } = exposedTools("local");
    const announcement = buildToolSearchAnnouncement(
      {
        mode,
        model: testModel(),
        tools,
        registry,
        entries: [],
        mcp: { pending: ["slow"], failed: [] },
      },
      new Set(),
    );
    expect(announcement?.content).toContain("TodoWrite");
    expect(announcement?.content).not.toContain("still connecting");
    expect(announcement?.metadata.toolSearchMcpDelta).toBeUndefined();
  });
});
