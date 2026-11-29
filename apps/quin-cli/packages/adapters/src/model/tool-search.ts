import { TOOL_SEARCH_BETA, type Model, type ToolSearchCapability } from "@quin/contracts";

const ANTHROPIC_MESSAGES_API_TYPE = "anthropic-messages";

/**
 * 按「协议 + 接入方式」解析 native 工具搜索能力。
 *
 * native 工具搜索依赖 Anthropic Messages 的 advanced-tool-use beta，
 * 并且只在包月 Coding Plan 账号上可用（个人 / 团队），普通 API key 与
 * 其它账号模式（start-plan / off-peak / highspeed）都不默认开启。
 */
export function resolveToolSearchCapability(
  apiType: string,
  access: { type: string; mode?: string },
): ToolSearchCapability {
  const protocolSupported = apiType === ANTHROPIC_MESSAGES_API_TYPE;
  const codingPlan =
    access.type === "zhipu-coding-plan-api-key" ||
    (access.type === "zhipu-account" &&
      (access.mode === "individual-coding-plan" || access.mode === "team-coding-plan"));
  return Object.freeze({ protocolSupported, defaultEnabled: protocolSupported && codingPlan });
}

/**
 * 在请求头里追加 native 工具搜索的 beta 标记。
 *
 * 未启用时原样返回同一个对象（零拷贝），保证 local/off 路径的请求头与迁移前完全一致；
 * 启用时保留调用方已有的 anthropic-beta 列表（大小写不敏感定位），只做追加去重。
 */
export function toolSearchHeaders(
  headers: Record<string, string> | undefined,
  enabled?: boolean,
): Record<string, string> | undefined {
  if (!enabled) return headers;
  const result = { ...headers };
  const key =
    Object.keys(result).find((name) => name.toLowerCase() === "anthropic-beta") ?? "anthropic-beta";
  result[key] = [
    ...new Set([
      ...(result[key]
        ?.split(",")
        .map((value) => value.trim())
        .filter(Boolean) ?? []),
      TOOL_SEARCH_BETA,
    ]),
  ].join(",");
  return result;
}

/** 模型请求能力只由协议与接入方式决定；core 投影据此选择请求形态。 */
export function resolveModelRequestCapabilities(
  apiType: string,
  access: { type: string; mode?: string },
): NonNullable<Model["requestCapabilities"]> {
  return {
    toolSearch: resolveToolSearchCapability(apiType, access),
    // 只在 Anthropic Messages 协议把提醒并入 tool result；OpenAI 兼容协议保持独立的 user 消息。
    foldRemindersIntoToolResults: apiType === ANTHROPIC_MESSAGES_API_TYPE,
    // Anthropic Messages 的请求不带没有可见内容（只有思考和空白文字）的回复，由 core 投影第一步删除。
    dropReasoningOnlyOrBlankAssistants: apiType === ANTHROPIC_MESSAGES_API_TYPE,
  };
}
