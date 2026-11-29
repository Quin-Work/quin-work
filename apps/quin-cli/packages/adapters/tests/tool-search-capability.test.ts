import { describe, expect, it } from "vitest";
import { TOOL_SEARCH_BETA } from "@quin/contracts";
import {
  resolveModelRequestCapabilities,
  resolveToolSearchCapability,
  toolSearchHeaders,
} from "../src/model/tool-search.js";

interface CapabilityCase {
  readonly name: string;
  readonly apiType: string;
  readonly access: { type: string; mode?: string };
  readonly protocolSupported: boolean;
  readonly defaultEnabled: boolean;
}

/** 协议 × 接入方式的能力矩阵；native 只在 Anthropic Messages + 包月 Coding Plan 上默认开启。 */
const capabilityMatrix: readonly CapabilityCase[] = [
  {
    name: "anthropic + coding-plan api key",
    apiType: "anthropic-messages",
    access: { type: "zhipu-coding-plan-api-key" },
    protocolSupported: true,
    defaultEnabled: true,
  },
  {
    name: "anthropic + 个人包月账号",
    apiType: "anthropic-messages",
    access: { type: "zhipu-account", mode: "individual-coding-plan" },
    protocolSupported: true,
    defaultEnabled: true,
  },
  {
    name: "anthropic + 团队包月账号",
    apiType: "anthropic-messages",
    access: { type: "zhipu-account", mode: "team-coding-plan" },
    protocolSupported: true,
    defaultEnabled: true,
  },
  {
    name: "anthropic + start-plan 账号",
    apiType: "anthropic-messages",
    access: { type: "zhipu-account", mode: "start-plan" },
    protocolSupported: true,
    defaultEnabled: false,
  },
  {
    name: "anthropic + off-peak 账号",
    apiType: "anthropic-messages",
    access: { type: "zhipu-account", mode: "off-peak" },
    protocolSupported: true,
    defaultEnabled: false,
  },
  {
    name: "anthropic + highspeed 账号",
    apiType: "anthropic-messages",
    access: { type: "zhipu-account", mode: "highspeed" },
    protocolSupported: true,
    defaultEnabled: false,
  },
  {
    name: "anthropic + 普通 api key",
    apiType: "anthropic-messages",
    access: { type: "api-key" },
    protocolSupported: true,
    defaultEnabled: false,
  },
  {
    name: "anthropic + 本地访问",
    apiType: "anthropic-messages",
    access: { type: "local" },
    protocolSupported: true,
    defaultEnabled: false,
  },
  {
    name: "anthropic + 未知接入方式",
    apiType: "anthropic-messages",
    access: { type: "unknown-access" },
    protocolSupported: true,
    defaultEnabled: false,
  },
  {
    name: "chat-completions + coding-plan api key",
    apiType: "openai-chat-completions",
    access: { type: "zhipu-coding-plan-api-key" },
    protocolSupported: false,
    defaultEnabled: false,
  },
  {
    name: "chat-completions + 个人包月账号",
    apiType: "openai-chat-completions",
    access: { type: "zhipu-account", mode: "individual-coding-plan" },
    protocolSupported: false,
    defaultEnabled: false,
  },
  {
    name: "responses + coding-plan api key",
    apiType: "openai-responses",
    access: { type: "zhipu-coding-plan-api-key" },
    protocolSupported: false,
    defaultEnabled: false,
  },
  {
    name: "responses + 普通 api key",
    apiType: "openai-responses",
    access: { type: "api-key" },
    protocolSupported: false,
    defaultEnabled: false,
  },
];

describe("native 工具搜索能力解析", () => {
  it.each(capabilityMatrix)(
    "$name → protocolSupported=$protocolSupported defaultEnabled=$defaultEnabled",
    ({ apiType, access, protocolSupported, defaultEnabled }) => {
      const capability = resolveToolSearchCapability(apiType, access);
      expect(capability).toEqual({ protocolSupported, defaultEnabled });
      // 能力对象逐请求共享，必须不可变，避免调用方就地改写后污染其它请求。
      expect(Object.isFrozen(capability)).toBe(true);
    },
  );

  it("请求能力只由协议决定，接入方式只影响 toolSearch.defaultEnabled", () => {
    expect(
      resolveModelRequestCapabilities("anthropic-messages", { type: "api-key" }),
    ).toEqual({
      toolSearch: { protocolSupported: true, defaultEnabled: false },
      foldRemindersIntoToolResults: true,
      dropReasoningOnlyOrBlankAssistants: true,
    });
    expect(
      resolveModelRequestCapabilities("openai-chat-completions", {
        type: "zhipu-coding-plan-api-key",
      }),
    ).toEqual({
      toolSearch: { protocolSupported: false, defaultEnabled: false },
      foldRemindersIntoToolResults: false,
      dropReasoningOnlyOrBlankAssistants: false,
    });
  });
});

describe("native 工具搜索 beta 头注入", () => {
  it("未启用时原样返回同一个头对象（local/off 零改动）", () => {
    const headers = { "x-static": "1" };
    expect(toolSearchHeaders(headers, false)).toBe(headers);
    expect(toolSearchHeaders(headers)).toBe(headers);
    expect(toolSearchHeaders(undefined, false)).toBeUndefined();
  });

  it("启用时补 anthropic-beta 标记，保留已有列表并去重", () => {
    expect(toolSearchHeaders(undefined, true)).toEqual({ "anthropic-beta": TOOL_SEARCH_BETA });
    expect(toolSearchHeaders({}, true)).toEqual({ "anthropic-beta": TOOL_SEARCH_BETA });
    expect(
      toolSearchHeaders({ "Anthropic-Beta": `${TOOL_SEARCH_BETA}, existing-beta` }, true),
    ).toEqual({ "Anthropic-Beta": `${TOOL_SEARCH_BETA},existing-beta` });
    expect(toolSearchHeaders({ "anthropic-beta": " , oauth-2025-04-20 ," }, true)).toEqual({
      "anthropic-beta": `oauth-2025-04-20,${TOOL_SEARCH_BETA}`,
    });
  });

  it("不改写调用方传入的头对象", () => {
    const headers = { "anthropic-beta": "existing-beta" };
    toolSearchHeaders(headers, true);
    expect(headers).toEqual({ "anthropic-beta": "existing-beta" });
  });
});
