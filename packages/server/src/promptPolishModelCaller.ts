// 润色的上游模型调用：拼 OpenAI 兼容 /chat/completions、流式聚合 delta、
// 把上游状态码/中止归一为本功能的错误码。请求体只含 OpenAI 标准字段——
// 不为任何特定供应商（如华为 MaaS）追加私有字段。
import type { PromptPolishRoleId, PromptPolishTiming } from "@quin/shared";
import {
  buildPromptPolishMessages,
  truncatePromptPolishOutput,
} from "./promptPolishPromptBuilder.js";

const DEFAULT_MODEL_TIMEOUT_MS = 60_000;

export interface PromptPolishModelCredential {
  providerId: string;
  modelId: string;
  baseUrl: string;
  apiKey: string | null;
  protocol: "anthropic-messages" | "openai-chat-completions" | "openai-responses";
}

export type ResolvePromptPolishCredential = () => Promise<
  PromptPolishModelCredential | undefined
>;

/** 本功能边界的业务错误：code 对应 shared 错误码表的 key。 */
export class PromptPolishError extends Error {
  constructor(
    readonly code: string,
    readonly detail?: string,
  ) {
    super(detail ?? code);
    this.name = "PromptPolishError";
  }
}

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

interface UpstreamUsage {
  prompt_tokens?: number | null;
  completion_tokens?: number | null;
}

/** 从上游 SSE data 行提取 delta 文本或 usage（尽力而为，缺省跳过）。 */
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

/** 上游 SSE 读缓冲：按空行切事件、聚合 data: 行（同 stream-animate 的 consumeSseBuffer 模式）。 */
function createUpstreamSseParser(onData: (payloadText: string) => void) {
  let buffer = "";
  return (chunk: string) => {
    buffer += chunk;
    const events = buffer.split(/\r?\n\r?\n/u);
    buffer = events.pop() ?? "";
    for (const event of events) {
      const dataLines = event
        .split(/\r?\n/u)
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5).trim());
      if (dataLines.length > 0) {
        onData(dataLines.join(""));
      }
    }
  };
}

export async function callPromptPolishModel(
  input: {
    credential: PromptPolishModelCredential;
    prompt: string;
    roleId: PromptPolishRoleId;
    signal: AbortSignal;
    modelTimeoutMs?: number;
    fetchImpl?: typeof fetch;
  },
  onDelta?: (text: string) => void,
): Promise<{
  polishedPrompt: string;
  usage: { inputTokens: number; outputTokens: number };
  model: { protocol: string; model: string };
  timing: PromptPolishTiming;
}> {
  const { credential, signal, modelTimeoutMs = DEFAULT_MODEL_TIMEOUT_MS } = input;
  const startedAt = performance.now();
  if (credential.protocol !== "openai-chat-completions") {
    throw new PromptPolishError("POLISH_MODEL_UNSUPPORTED", `protocol=${credential.protocol}`);
  }
  if (!credential.apiKey) {
    throw new PromptPolishError("POLISH_CREDENTIAL_UNAVAILABLE", `provider=${credential.providerId}`);
  }
  const { systemPrompt, userPrompt } = buildPromptPolishMessages(input.roleId, input.prompt);
  const promptBuildMs = performance.now() - startedAt;

  const modelAbort = new AbortController();
  // 外部中止不透传 reason：直接 abort 让 undici 抛 AbortError，归一化时统一按中断处理。
  const onExternalAbort = () => {
    if (!timedOut) modelAbort.abort();
  };
  if (signal.aborted) {
    modelAbort.abort();
  } else {
    signal.addEventListener("abort", onExternalAbort, { once: true });
  }
  // 超时标志：abort 的自定义 reason name 是 "Error"，归一化需靠该标志识别超时。
  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    modelAbort.abort(new Error(`模型调用超时（${modelTimeoutMs}ms）`));
  }, modelTimeoutMs);
  const fetchImpl = input.fetchImpl ?? fetch;
  const responseStartedAt = performance.now();
  let firstDeltaMs: number | undefined;
  let deltaCount = 0;
  let output = "";
  let usage: UpstreamUsage | undefined;
  try {
    const response = await fetchImpl(buildChatCompletionsUrl(credential.baseUrl), {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${credential.apiKey}`,
      },
      body: JSON.stringify({
        model: credential.modelId,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.2,
        stream: true,
      }),
      signal: modelAbort.signal,
    });
    const responseHeadersMs = performance.now() - responseStartedAt;
    if (!response.ok) {
      throw mapUpstreamStatus(response.status);
    }
    const body = response.body;
    if (!body) {
      throw new PromptPolishError("PROMPT_POLISH_FAILED", "上游响应缺少 body");
    }
    const reader = body.getReader();
    const decoder = new TextDecoder();
    const parseEvent = createUpstreamSseParser((payloadText) => {
      if (payloadText === "[DONE]") return;
      let parsed: unknown;
      try {
        parsed = JSON.parse(payloadText);
      } catch {
        return; // 上游单个坏块不致命，跳过。
      }
      const { text, usage: chunkUsage } = extractDeltaPayload(parsed);
      if (chunkUsage) usage = chunkUsage;
      if (text !== undefined) {
        deltaCount += 1;
        firstDeltaMs ??= performance.now() - responseStartedAt;
        output += text;
        onDelta?.(text);
      }
    });
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parseEvent(decoder.decode(value, { stream: true }));
    }
    parseEvent(decoder.decode());
    const polishedPrompt = truncatePromptPolishOutput(output.trim());
    if (polishedPrompt.length === 0) {
      throw new PromptPolishError("EMPTY_POLISH_RESULT");
    }
    const finishedAt = performance.now();
    return {
      polishedPrompt,
      usage: {
        inputTokens: usage?.prompt_tokens ?? 0,
        outputTokens: usage?.completion_tokens ?? 0,
      },
      model: { protocol: "openai", model: credential.modelId },
      timing: {
        promptBuildMs: Math.round(promptBuildMs),
        modelResolveMs: 0,
        responseHeadersMs: Math.round(responseHeadersMs),
        firstDeltaMs: Math.round(firstDeltaMs ?? 0),
        deltaCount,
        providerMs: Math.round(finishedAt - responseStartedAt),
        totalMs: Math.round(finishedAt - startedAt),
      },
    };
  } catch (error) {
    throw normalizeCallError(error, timedOut);
  } finally {
    clearTimeout(timeout);
    signal.removeEventListener("abort", onExternalAbort);
  }
}

function mapUpstreamStatus(status: number): PromptPolishError {
  if (status === 401 || status === 403) return new PromptPolishError("POLISH_AUTH_FAILED");
  if (status === 429) return new PromptPolishError("PROMPT_POLISH_RATE_LIMITED");
  return new PromptPolishError("PROMPT_POLISH_FAILED", `upstream status ${status}`);
}

/** 超时/外部中止统一归 PROMPT_POLISH_TIMEOUT；业务错误透传；其余归 PROMPT_POLISH_FAILED。 */
function normalizeCallError(error: unknown, timedOut: boolean): PromptPolishError {
  if (error instanceof PromptPolishError) return error;
  if (timedOut) {
    return new PromptPolishError(
      "PROMPT_POLISH_TIMEOUT",
      error instanceof Error ? error.message : String(error),
    );
  }
  if (error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError")) {
    return new PromptPolishError("PROMPT_POLISH_TIMEOUT", error.message);
  }
  return new PromptPolishError(
    "PROMPT_POLISH_FAILED",
    error instanceof Error ? error.message : String(error),
  );
}
