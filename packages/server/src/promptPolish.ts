// POST /api/prompt-polish：流式（SSE）+ 非流式兜底。
// SSE 用手写 ReadableStream 而非 hono/streaming——需要完全控制 4 个响应头、
// 心跳节奏与「客户端断开 / 响应关闭 / 总超时」三路清理。
import { randomUUID } from "node:crypto";
import type { Context, Hono } from "hono";
import {
  PROMPT_POLISH_ERRORS,
  PROMPT_POLISH_PATH,
  promptPolishErrorDetail,
  promptPolishRequestSchema,
  type PromptPolishErrorPayload,
  type PromptPolishRoleId,
} from "@quin/shared";
import {
  callPromptPolishModel,
  PromptPolishError,
  type PromptPolishModelCredential,
  type ResolvePromptPolishCredential,
} from "./promptPolishModelCaller.js";

/** SSE 总寿命：超过即主动关流并中止上游（模型调用自身另有 60s 超时，这里是服务端兜底上限）。 */
const SERVER_TOTAL_TIMEOUT_MS = 65_000;
/** 心跳间隔：写 SSE 注释行，防中间层按空闲断连。 */
const HEARTBEAT_INTERVAL_MS = 1_000;

/** SSE 响应头（逐字固定；fetch 规范会剥 connection，经反代/直连场景仍有意义）。 */
const SSE_HEADERS: Readonly<Record<string, string>> = {
  "content-type": "text/event-stream; charset=utf-8",
  "cache-control": "no-cache, no-transform",
  connection: "keep-alive",
  "x-accel-buffering": "no",
};

export interface PromptPolishRoutesOptions {
  /** 凭证解析（http.ts 里基于 IModelSelectionService 组装）；测试注入。缺省按未配置处理。 */
  readonly resolveCredential?: ResolvePromptPolishCredential | undefined;
  /** 模型调用（测试注入 mock）。 */
  readonly callModel?: typeof callPromptPolishModel | undefined;
}

/** 路由处理链内部依赖：requestId 贯穿日志/错误回执，callModel 与凭证解析可注入替换。 */
interface PolishDeps {
  readonly requestId: string;
  readonly callModel: typeof callPromptPolishModel;
  readonly resolveCredential?: ResolvePromptPolishCredential | undefined;
}

/** 通过校验与凭证解析后、真正喂给模型调用的最小入参。 */
interface PolishCallInput {
  readonly credential: PromptPolishModelCredential;
  readonly prompt: string;
  readonly roleId: PromptPolishRoleId;
}

/** 组装本功能错误回执四元组（OA 错误码/文案/原因/建议），detail 覆盖默认 message。 */
function errorPayload(code: string, requestId: string, detail?: string): PromptPolishErrorPayload {
  const detailRow = promptPolishErrorDetail(code);
  return {
    code,
    message: detail ?? detailRow.message,
    requestId,
    error_code: detailRow.errorCode,
    error_msg: detailRow.message,
    error_reason: detailRow.reason,
    error_suggestion: detailRow.suggestion,
  };
}

/** 非流式错误呈现：HTTP 状态码取自错误码表 + `{ error: payload }` 结构化 JSON。 */
function structuredErrorResponse(
  c: Context,
  requestId: string,
  code: string,
  detail?: string,
): Response {
  const detailRow = promptPolishErrorDetail(code);
  // 码表里 httpStatus 是 number 字面量联合，Hono c.json 要求 ContentfulStatusCode 字面量。
  return c.json(
    { error: errorPayload(code, requestId, detail) },
    detailRow.httpStatus as 400 | 401 | 403 | 409 | 429 | 502 | 503 | 504,
  );
}

/**
 * 归一抛出错误 → 本功能错误码：PromptPolishError 直取；带 string code 且在错误码表内的
 * 也认（测试注入的 mock 常直接挂 code 属性）；其余回落 PROMPT_POLISH_FAILED 并带上原始消息。
 */
function resolveErrorCode(error: unknown): { code: string; detail?: string } {
  if (error instanceof PromptPolishError) {
    return { code: error.code, detail: error.detail };
  }
  const rawCode = (error as { code?: unknown } | null)?.code;
  if (typeof rawCode === "string" && rawCode in PROMPT_POLISH_ERRORS) {
    return { code: rawCode };
  }
  return {
    code: "PROMPT_POLISH_FAILED",
    detail: error instanceof Error ? error.message : String(error),
  };
}

/** 开流前已知失败的流式呈现：一次性 error 事件流（start 之前就失败，故不再发 start）。 */
function respondSseError(requestId: string, code: string): Response {
  const encoder = new TextEncoder();
  const frame = `data: ${JSON.stringify({ type: "error", error: errorPayload(code, requestId) })}\n\n`;
  return new Response(
    new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode(frame));
        controller.close();
      },
    }),
    { headers: { ...SSE_HEADERS } },
  );
}

/** 调用模型并把「凭证解析耗时」并入 timing（调用器无从感知这段，路由层补齐口径）。 */
async function runModelCall(
  c: Context,
  deps: PolishDeps,
  callInput: PolishCallInput,
  modelResolveStartedAt: number,
  onDelta?: (text: string) => void,
  signal?: AbortSignal,
) {
  const result = await deps.callModel(
    {
      credential: callInput.credential,
      prompt: callInput.prompt,
      roleId: callInput.roleId,
      // 未显式给信号时（非流式兜底）随客户端断开一起中止。
      signal: signal ?? c.req.raw.signal,
    },
    onDelta,
  );
  return {
    ...result,
    timing: {
      ...result.timing,
      modelResolveMs: Math.round(performance.now() - modelResolveStartedAt),
    },
  };
}

/** 非流式兜底：`{ polishedPrompt }` 或 HTTP 状态码 + 结构化错误 JSON。 */
async function respondPolishJson(
  c: Context,
  deps: PolishDeps,
  callInput: PolishCallInput,
  modelResolveStartedAt: number,
): Promise<Response> {
  try {
    const result = await runModelCall(c, deps, callInput, modelResolveStartedAt);
    return c.json({ polishedPrompt: result.polishedPrompt });
  } catch (error) {
    const { code, detail } = resolveErrorCode(error);
    return structuredErrorResponse(c, deps.requestId, code, detail);
  }
}

/**
 * 流式响应：手写 ReadableStream，事件序列 start → delta* → complete|error。
 * 三路清理（客户端 abort / 下游 cancel / 65s 总超时）全部汇入同一个 cleanup：
 * 清心跳与超时定时器、abort 上游、摘除客户端监听。
 */
function respondPolishStream(
  c: Context,
  deps: PolishDeps,
  callInput: PolishCallInput,
  modelResolveStartedAt: number,
): Response {
  const encoder = new TextEncoder();
  const clientSignal = c.req.raw.signal;
  const internalAbort = new AbortController();
  // 上游中止信号 = 内部清理（收尾/总超时）∨ 客户端断开，任一触发都传导给模型调用。
  const upstreamSignal = AbortSignal.any([internalAbort.signal, clientSignal]);
  let heartbeat: ReturnType<typeof setInterval> | undefined;
  let totalTimeout: ReturnType<typeof setTimeout> | undefined;
  let finished = false;

  const cleanup = (): void => {
    if (finished) return;
    finished = true;
    if (heartbeat) clearInterval(heartbeat);
    if (totalTimeout) clearTimeout(totalTimeout);
    internalAbort.abort(new Error("prompt polish stream closed"));
    clientSignal.removeEventListener("abort", onClientAbort);
  };
  const onClientAbort = (): void => cleanup();
  clientSignal.addEventListener("abort", onClientAbort, { once: true });

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      // 流一旦被取消/关闭，enqueue 会抛错——后续写入静默丢弃，资源回收统一走 cleanup。
      const writeChunk = (chunk: Uint8Array): void => {
        try {
          controller.enqueue(chunk);
        } catch {
          // 忽略：流已被客户端取消或总超时关闭。
        }
      };
      const writeEvent = (payload: unknown): void => {
        writeChunk(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
      };
      heartbeat = setInterval(
        () => writeChunk(encoder.encode(": heartbeat\n\n")),
        HEARTBEAT_INTERVAL_MS,
      );
      totalTimeout = setTimeout(cleanup, SERVER_TOTAL_TIMEOUT_MS);

      writeEvent({ type: "start", roleId: callInput.roleId });
      try {
        const result = await runModelCall(
          c,
          deps,
          callInput,
          modelResolveStartedAt,
          (text) => writeEvent({ type: "delta", text }),
          upstreamSignal,
        );
        if (finished) return; // 中途已被断开/超时清理，不再补写 complete。
        writeEvent({
          type: "complete",
          polishedPrompt: result.polishedPrompt,
          roleId: callInput.roleId,
          model: result.model,
          usage: result.usage,
          timing: result.timing,
        });
      } catch (error) {
        if (finished) return; // 断开/超时引发的失败不回写 error 事件。
        const { code, detail } = resolveErrorCode(error);
        writeEvent({ type: "error", error: errorPayload(code, deps.requestId, detail) });
      } finally {
        cleanup();
        try {
          controller.close();
        } catch {
          // 忽略：cancel() 路径已把流置为 closed，重复 close 会抛 TypeError。
        }
      }
    },
    cancel() {
      // 响应被下游取消（客户端断开 / reader.cancel）——与 abort 监听、总超时同汇于 cleanup。
      cleanup();
    },
  });

  return new Response(stream, { headers: { ...SSE_HEADERS } });
}

/** 单次润色请求的编排：strict 校验 → 凭证解析 → 按 Accept 分派流式/兜底。 */
async function handlePolishRequest(c: Context, deps: PolishDeps): Promise<Response> {
  // 1. strict 校验：roleId 字段错误映射 INVALID_POLISH_ROLE，其余映射 INVALID_PROMPT。
  //    校验失败一律回非流式 JSON 400（此时尚无流可挂）。
  const parsed = promptPolishRequestSchema.safeParse(await c.req.json().catch(() => undefined));
  if (!parsed.success) {
    const roleIssue = parsed.error.issues.find((issue) => issue.path[0] === "roleId");
    return structuredErrorResponse(
      c,
      deps.requestId,
      roleIssue ? "INVALID_POLISH_ROLE" : "INVALID_PROMPT",
      roleIssue ? undefined : `Invalid request body: ${parsed.error.issues[0]?.message ?? "unknown"}`,
    );
  }
  const { prompt, roleId } = parsed.data;
  void parsed.data.threadId;
  void parsed.data.agentId; // 照收不参与解析（Quin 无 agent 表 / 线程归属校验，见设计文档决策 4/6）。

  // 2. 先判形态：流式与兜底对「后续失败」的呈现不同（error 事件 vs HTTP 状态码）。
  const wantsStream = (c.req.header("accept") ?? "").includes("text/event-stream");

  // 3. 凭证解析（每次现取，不缓存——模型配置可能在运行中变化）。
  const modelResolveStartedAt = performance.now();
  const credential = (await deps.resolveCredential?.().catch(() => undefined)) ?? undefined;
  if (!credential) {
    return wantsStream
      ? respondSseError(deps.requestId, "POLISH_MODEL_NOT_CONFIGURED")
      : structuredErrorResponse(c, deps.requestId, "POLISH_MODEL_NOT_CONFIGURED");
  }

  // 4. 分派。
  const callInput: PolishCallInput = { credential, prompt, roleId };
  return wantsStream
    ? respondPolishStream(c, deps, callInput, modelResolveStartedAt)
    : respondPolishJson(c, deps, callInput, modelResolveStartedAt);
}

/** 注册润色路由：每请求生成 requestId，调用器/凭证解析按 options 注入（测试替身）。 */
export function registerPromptPolishRoutes(
  app: Hono,
  options: PromptPolishRoutesOptions = {},
): void {
  const callModel = options.callModel ?? callPromptPolishModel;
  app.post(PROMPT_POLISH_PATH, (c) => {
    const deps: PolishDeps = {
      requestId: randomUUID(),
      callModel,
      resolveCredential: options.resolveCredential,
    };
    return handlePolishRequest(c, deps);
  });
}
