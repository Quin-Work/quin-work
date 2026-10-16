// 润色上游请求的「协议装配」层：三种协议（openai-chat-completions /
// anthropic-messages / openai-responses）的端点拼接、请求头/体构造与
// SSE delta 提取。请求体只含各协议的标准字段——不为任何特定供应商
// （如华为 MaaS）追加私有字段；Anthropic 的 thinking 是该协议官方参数。
export interface PromptPolishModelCredential {
  providerId: string;
  modelId: string;
  baseUrl: string;
  apiKey: string | null;
  protocol: "anthropic-messages" | "openai-chat-completions" | "openai-responses";
}

export interface UpstreamUsage {
  prompt_tokens?: number | null;
  completion_tokens?: number | null;
}

/** Anthropic 输出上限（协议必填 max_tokens；润色不扩写，4096 足够）。 */
export const ANTHROPIC_MAX_TOKENS = 4096;

/** Responses API 输出上限（o 系推理模型对 max_output_tokens 有最低/最高约束，取保守值）。 */
export const RESPONSES_MAX_OUTPUT_TOKENS = 4096;

/**
 * 剥尾斜杠 + 剥已有 /chat/completions 或 /models 后缀，再拼 /chat/completions。
 * 剥后缀后再剥一次尾斜杠：`/v1//chat/completions` 这类带双斜杠的输入剥完
 * 后缀会残留 `/v1/`，不补一刀会拼出 `/v1//chat/completions`。
 */
export function buildChatCompletionsUrl(baseUrl: string): string {
  const trimmed = baseUrl
    .replace(/\/+$/u, "")
    .replace(/\/(chat\/completions|models)\/?$/u, "")
    .replace(/\/+$/u, "");
  return `${trimmed}/chat/completions`;
}

/**
 * Anthropic 兼容端点拼接：剥尾斜杠 + 剥已有 /v1/messages 或 /messages 后缀，
 * 再拼 /v1/messages（后缀清单与 legacyModelProviderSerialized 的 anthropic 同款）。
 */
export function buildAnthropicMessagesUrl(baseUrl: string): string {
  const trimmed = baseUrl
    .replace(/\/+$/u, "")
    .replace(/\/(v1\/)?messages\/?$/u, "")
    .replace(/\/+$/u, "");
  return `${trimmed}/v1/messages`;
}

/** OpenAI Responses 端点拼接：同款剥后缀模式，拼 /v1/responses。 */
export function buildResponsesUrl(baseUrl: string): string {
  const trimmed = baseUrl
    .replace(/\/+$/u, "")
    .replace(/\/(v1\/)?responses\/?$/u, "")
    .replace(/\/+$/u, "");
  return `${trimmed}/v1/responses`;
}

/** 从 openai-chat-completions SSE data 行提取 delta 文本或 usage（尽力而为）。 */
function extractDeltaPayload(parsed: unknown): { text?: string; usage?: UpstreamUsage } {
  if (typeof parsed !== "object" || parsed === null) return {};
  const record = parsed as Record<string, unknown>;
  const usageField = record.usage;
  const usage =
    typeof usageField === "object" && usageField !== null
      ? (usageField as UpstreamUsage)
      : undefined;
  const choices = record.choices;
  const first = Array.isArray(choices) ? (choices[0] as unknown) : undefined;
  const delta =
    typeof first === "object" && first !== null
      ? ((first as Record<string, unknown>).delta as Record<string, unknown> | undefined)
      : undefined;
  const content = delta?.content;
  return {
    ...(typeof content === "string" && content.length > 0 ? { text: content } : {}),
    ...(usage ? { usage } : {}),
  };
}

/**
 * 从 Anthropic Messages SSE data 行提取 delta 文本或 usage：
 *   content_block_delta → delta.text_delta.text（忽略 thinking_delta）；
 *   message_start → message.usage.input_tokens；
 *   message_delta → usage.output_tokens。
 */
function extractAnthropicDeltaPayload(parsed: unknown): {
  text?: string;
  usage?: UpstreamUsage;
} {
  if (typeof parsed !== "object" || parsed === null) return {};
  const record = parsed as Record<string, unknown>;
  const asNumber = (value: unknown): number | null =>
    typeof value === "number" && Number.isFinite(value) ? value : null;
  if (record.type === "content_block_delta") {
    const delta = record.delta as Record<string, unknown> | undefined;
    const text = delta?.text;
    return typeof text === "string" && text.length > 0 ? { text } : {};
  }
  if (record.type === "message_start") {
    const message = record.message as Record<string, unknown> | undefined;
    const usage = message?.usage as Record<string, unknown> | undefined;
    const inputTokens = asNumber(usage?.input_tokens);
    return inputTokens === null ? {} : { usage: { prompt_tokens: inputTokens } };
  }
  if (record.type === "message_delta") {
    const usage = record.usage as Record<string, unknown> | undefined;
    const outputTokens = asNumber(usage?.output_tokens);
    return outputTokens === null ? {} : { usage: { completion_tokens: outputTokens } };
  }
  return {};
}

/**
 * 从 OpenAI Responses SSE data 行提取 delta 文本或 usage：
 *   response.output_text.delta → delta（字符串）；
 *   response.completed → response.usage.{input_tokens,output_tokens}；
 *   reasoning 摘要 delta（response.reasoning_summary_text.delta）按类型忽略。
 */
function extractResponsesDeltaPayload(parsed: unknown): {
  text?: string;
  usage?: UpstreamUsage;
} {
  if (typeof parsed !== "object" || parsed === null) return {};
  const record = parsed as Record<string, unknown>;
  const asNumber = (value: unknown): number | null =>
    typeof value === "number" && Number.isFinite(value) ? value : null;
  if (record.type === "response.output_text.delta") {
    const text = record.delta;
    return typeof text === "string" && text.length > 0 ? { text } : {};
  }
  if (record.type === "response.completed") {
    const response = record.response as Record<string, unknown> | undefined;
    const usage = response?.usage as Record<string, unknown> | undefined;
    const inputTokens = asNumber(usage?.input_tokens);
    const outputTokens = asNumber(usage?.output_tokens);
    if (inputTokens === null && outputTokens === null) return {};
    return {
      usage: {
        ...(inputTokens === null ? {} : { prompt_tokens: inputTokens }),
        ...(outputTokens === null ? {} : { completion_tokens: outputTokens }),
      },
    };
  }
  return {};
}

export interface UpstreamRequestPlan {
  url: string;
  headers: Record<string, string>;
  /** 请求体对象（调用方在降级重试时剔除字段后自行 stringify）。 */
  bodyObject: Record<string, unknown>;
  extract: (parsed: unknown) => { text?: string; usage?: UpstreamUsage };
  wireProtocol: "openai" | "anthropic";
}

/** 按协议装配上游请求（openai-responses 不再抛错——三协议全覆盖）。 */
export function buildUpstreamRequestPlan(
  protocol: PromptPolishModelCredential["protocol"],
  credential: PromptPolishModelCredential,
  systemPrompt: string,
  userPrompt: string,
): UpstreamRequestPlan {
  if (protocol === "anthropic-messages") {
    return {
      url: buildAnthropicMessagesUrl(credential.baseUrl),
      headers: {
        "content-type": "application/json",
        // x-api-key 是 Anthropic 官方口径；兼容网关普遍也认 Bearer，两个都带更稳。
        "x-api-key": credential.apiKey ?? "",
        authorization: `Bearer ${credential.apiKey ?? ""}`,
        "anthropic-version": "2023-06-01",
      },
      bodyObject: {
        model: credential.modelId,
        system: systemPrompt,
        messages: [{ role: "user", content: userPrompt }],
        max_tokens: ANTHROPIC_MAX_TOKENS,
        temperature: 0.2,
        stream: true,
        // Anthropic 官方标准参数（非供应商私有）：润色是纯文本改写，思考只会
        // 吃掉 max_tokens 且不产出 text_delta（推理模型全思考时会空响应）。
        thinking: { type: "disabled" },
      },
      extract: extractAnthropicDeltaPayload,
      wireProtocol: "anthropic",
    };
  }
  if (protocol === "openai-responses") {
    return {
      url: buildResponsesUrl(credential.baseUrl),
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${credential.apiKey ?? ""}`,
      },
      bodyObject: {
        model: credential.modelId,
        instructions: systemPrompt,
        input: userPrompt,
        max_output_tokens: RESPONSES_MAX_OUTPUT_TOKENS,
        temperature: 0.2,
        stream: true,
      },
      extract: extractResponsesDeltaPayload,
      wireProtocol: "openai",
    };
  }
  return {
    url: buildChatCompletionsUrl(credential.baseUrl),
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${credential.apiKey ?? ""}`,
    },
    bodyObject: {
      model: credential.modelId,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.2,
      stream: true,
    },
    extract: extractDeltaPayload,
    wireProtocol: "openai",
  };
}
