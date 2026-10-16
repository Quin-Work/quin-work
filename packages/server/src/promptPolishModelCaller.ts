// 润色的上游模型调用：三种协议（openai-chat-completions / anthropic-messages /
// openai-responses）统一执行——流式聚合 delta、把上游状态码/中止归一为本功能的
// 错误码。400 时按错误线索做一次「剔除可选参数」降级重试（thinking / temperature
// 不是所有模型都接受；协议装配见 promptPolishProtocolPlans.ts）。
import type { PromptPolishRoleId, PromptPolishTiming } from "@quin/shared";
import {
  buildPromptPolishMessages,
  truncatePromptPolishOutput,
} from "./promptPolishPromptBuilder.js";
import {
  buildUpstreamRequestPlan,
  type PromptPolishModelCredential,
  type UpstreamRequestPlan,
} from "./promptPolishProtocolPlans.js";

const DEFAULT_MODEL_TIMEOUT_MS = 60_000;

export type { PromptPolishModelCredential } from "./promptPolishProtocolPlans.js";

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

interface UpstreamUsage {
  prompt_tokens?: number | null;
  completion_tokens?: number | null;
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

/** 400 降级线索：上游错误文本点名哪个可选参数，就剔除哪个（宽松匹配——误触发只是多一次失败重试，无害）。 */
function planWithoutRejectedOption(
  plan: UpstreamRequestPlan,
  errorText: string,
): UpstreamRequestPlan | undefined {
  if (/thinking/iu.test(errorText)) {
    const { thinking: _omitted, ...rest } = plan.bodyObject;
    return { ...plan, bodyObject: rest };
  }
  if (/temperature/iu.test(errorText)) {
    const { temperature: _omitted, ...rest } = plan.bodyObject;
    return { ...plan, bodyObject: rest };
  }
  return undefined;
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
  if (!credential.apiKey) {
    throw new PromptPolishError("POLISH_CREDENTIAL_UNAVAILABLE", `provider=${credential.providerId}`);
  }
  const { systemPrompt, userPrompt } = buildPromptPolishMessages(input.roleId, input.prompt);
  const promptBuildMs = performance.now() - startedAt;
  let plan = buildUpstreamRequestPlan(credential.protocol, credential, systemPrompt, userPrompt);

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
  let responseHeadersMs = 0;
  let firstDeltaMs: number | undefined;
  let deltaCount = 0;
  let output = "";
  let usage: UpstreamUsage | undefined;
  /** 消费一个已建立的流式响应（fetch 与流读取共用同一 deadline）。 */
  const consume = async (response: Response): Promise<void> => {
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
      const { text, usage: chunkUsage } = plan.extract(parsed);
      if (chunkUsage) {
        // OpenAI 的 usage 单块全量；Anthropic 分两块（message_start 给 input、
        // message_delta 给 output）——必须合并而不是覆盖，否则 input 被冲掉。
        usage = { ...(usage ?? {}), ...chunkUsage };
      }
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
  };

  try {
    // 最多两次请求：首次全参数；若 400 且错误文本点名可选参数（thinking/temperature），
    // 剔除后重试一次（部分模型不接受这些参数，剔除比让整个润色失败更合理）。
    for (let attempt = 0; ; attempt += 1) {
      const response = await fetchImpl(plan.url, {
        method: "POST",
        headers: plan.headers,
        body: JSON.stringify(plan.bodyObject),
        signal: modelAbort.signal,
      });
      responseHeadersMs = performance.now() - responseStartedAt;
      if (!response.ok) {
        if (response.status === 400 && attempt === 0) {
          const errorText = await response.text().catch(() => "");
          const fallback = planWithoutRejectedOption(plan, errorText);
          if (fallback) {
            plan = fallback;
            continue;
          }
        }
        throw mapUpstreamStatus(response.status);
      }
      await consume(response);
      break;
    }
    const polishedPrompt = truncatePromptPolishOutput(output.trim());
    if (polishedPrompt.length === 0) {
      // detail 带上游线索（provider/协议/事件数），便于在 toast/日志里定位
      // 「选错了不可用 provider」vs「网关流式格式不符」两类空响应。
      throw new PromptPolishError(
        "EMPTY_POLISH_RESULT",
        `provider=${credential.providerId} model=${credential.modelId} protocol=${credential.protocol} events=${deltaCount}`,
      );
    }
    const finishedAt = performance.now();
    return {
      polishedPrompt,
      usage: {
        inputTokens: usage?.prompt_tokens ?? 0,
        outputTokens: usage?.completion_tokens ?? 0,
      },
      model: { protocol: plan.wireProtocol, model: credential.modelId },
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
