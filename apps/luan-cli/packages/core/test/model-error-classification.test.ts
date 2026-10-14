import assert from "node:assert/strict";
import test from "node:test";
import { CoreErrorType, createCoreError } from "@luan/contracts";
import {
  isSuspiciousEmptyModelResult,
  finalizeSuspiciousEmptyModelResult,
  normalizeStreamError,
  isModelContextExceededError,
  isModelMediaTooLargeError,
  readRawFinishReason,
  isContextExceededFinishReason,
} from "../src/runtime/helpers/model-errors.js";
import {
  findProviderBusinessFailureInMetadata,
  createCoreErrorFromProviderBusinessLike,
} from "../src/runtime/helpers/provider-business-error.js";

/**
 * 模型错误分类的契约测试（PRD-Luan-Work.md FR-13.2 的第 ⑤ 项）。
 *
 * 为什么这层最值得测：provider 的三种失败形态（HTTP 非 2xx + JSON、HTTP 200 但 body 是业务错误、
 * HTTP 200 且 SSE 帧里带业务错误）最终都会被压成同一个「模型没返回内容」的终态。分类错一位，
 * 表现是**静默**的：要么把可重试的限流当成不可重试的业务错误，要么把业务错误当成空响应去重试，
 * 两种都会让用户看到错误文案或产生非预期计费。
 *
 * 这里只固化经过实测确认成立的**真实不变量**。曾考虑但被实测否定的候选规则
 * （例如「usage.totalTokens 为 0 时应回退到各分项之和」「normalizeStreamError 应保留 cause」）
 * 不在此列——它们描述的是当前实现的局限而非契约，写进测试只会制造噪音。
 */

// -----------------------------------------------
// provider 业务错误识别
// -----------------------------------------------

test("业务错误元数据：非零 code 或 success:false 才成立", () => {
  assert.deepEqual(findProviderBusinessFailureInMetadata({ success: false, code: 3007, msg: "sec" }), {
    message: "sec",
    providerCode: "3007",
    responseBodySummary: { success: false, code: 3007, msg: "sec" },
  });

  // 零值 code 是「成功」，不能当业务错误。
  assert.equal(findProviderBusinessFailureInMetadata({ code: 0 }), undefined);
  assert.equal(findProviderBusinessFailureInMetadata({ code: "0" }), undefined);
  assert.equal(findProviderBusinessFailureInMetadata({ success: true, code: 0 }), undefined);
  assert.equal(findProviderBusinessFailureInMetadata(undefined), undefined);

  // 非数值 code 无法判定为零，按业务码处理。
  assert.equal(findProviderBusinessFailureInMetadata({ code: "abc" })?.providerCode, "abc");
});

test("业务错误元数据：跨嵌套与数组合并扫描，重复引用不会死循环", () => {
  const nested = findProviderBusinessFailureInMetadata({ k: { d: { code: "1005", message: "quota" } } });
  assert.equal(nested?.providerCode, "1005");
  assert.equal(nested?.message, "quota");

  assert.equal(findProviderBusinessFailureInMetadata({ list: [{ code: 3006 }] })?.providerCode, "3006");
  assert.equal(findProviderBusinessFailureInMetadata({ error: { code: 3001, msg: "params" } })?.message, "params");
  assert.equal(findProviderBusinessFailureInMetadata({ error_code: "429" })?.providerCode, "429");

  const cyclic: Record<string, unknown> = { code: 0 };
  cyclic.self = cyclic;
  assert.equal(findProviderBusinessFailureInMetadata(cyclic), undefined, "自引用不应死循环");
});

test("业务错误摘要只保留标量与全字符串数组，供遥测安全落盘", () => {
  const failure = findProviderBusinessFailureInMetadata({
    code: 3007,
    n: 1,
    b: true,
    arr: ["a", "b"],
    arr2: [1, "b"],
    nested: { x: 1 },
    u: undefined,
  });

  assert.deepEqual(failure?.responseBodySummary, {
    code: 3007,
    n: 1,
    b: true,
    arr: ["a", "b"],
  });
});

test("业务错误元数据缺少上游文案时给出稳定兜底", () => {
  assert.equal(
    findProviderBusinessFailureInMetadata({ failed: { code: 3010 } })?.message,
    "Provider returned a business error.",
  );
});

test("错误对象归一化：带业务标记的错误转成 model_error，且不可重试", () => {
  const error = createCoreErrorFromProviderBusinessLike({
    isProviderBusinessError: true,
    code: 3007,
    msg: "sec check",
    extra: 1,
  });

  assert.ok(error);
  assert.equal(error.type, CoreErrorType.ModelError);
  assert.equal(error.message, "sec check");
  assert.equal(error.context?.providerCode, "3007");
  assert.equal(error.recoverable, true);
  assert.equal(error.retryable, false, "业务错误不应被自动重试");
});

test("错误对象归一化：包装层的 context.providerCode 也能恢复上游码", () => {
  const error = createCoreErrorFromProviderBusinessLike({
    name: "ProviderBusinessError",
    message: "wrapper",
    context: { providerCode: 1005 },
  });

  assert.equal(error?.message, "wrapper");
  assert.equal(error?.context?.providerCode, "1005");
});

test("错误对象归一化：非业务错误不产生 CoreError", () => {
  assert.equal(createCoreErrorFromProviderBusinessLike(new Error("plain")), undefined);
  assert.equal(createCoreErrorFromProviderBusinessLike("string"), undefined);
  assert.equal(createCoreErrorFromProviderBusinessLike(null), undefined);
  assert.equal(createCoreErrorFromProviderBusinessLike({ code: 0 }), undefined);
});

/**
 * 回归：adapters 的 `ProviderBusinessError` 外层 `code` 恒为包装码，真实上游码在 `providerCode`。
 * 曾按 `code → providerCode` 顺序读取，包装码会提前截断，UI 拿不到 1005/3007/3010，
 * 登录、刷新配额、切模型、升级四类恢复动作会静默退化成通用错误横幅。
 */
test("错误对象归一化：包装码不得遮蔽真实上游业务码", () => {
  const error = createCoreErrorFromProviderBusinessLike({
    isProviderBusinessError: true,
    name: "ProviderBusinessError",
    code: "PROVIDER_BUSINESS_ERROR",
    providerCode: 1005,
    message: "quota exceeded",
  });

  assert.equal(error?.context?.providerCode, "1005");
});

test("错误对象归一化：仅带业务标记而无业务码时仍必须判定为业务错误", () => {
  // 上游可能只给 provider_success_false，没有结构化码；漏判会退化成「空响应」并被重试。
  const error = createCoreErrorFromProviderBusinessLike({
    isProviderBusinessError: true,
    name: "ProviderBusinessError",
    code: "PROVIDER_BUSINESS_ERROR",
    message: "Provider returned a business error.",
  });

  assert.ok(error, "显式业务标记足以判定");
  assert.equal(error?.context?.providerCode, undefined);
  assert.equal(error?.retryable, false);
});

test("业务错误元数据：包装码与裸标记同样按业务错误处理", () => {
  assert.equal(
    findProviderBusinessFailureInMetadata({ providerCode: 3007, code: "PROVIDER_BUSINESS_ERROR" })
      ?.providerCode,
    "3007",
  );
  assert.ok(
    findProviderBusinessFailureInMetadata({ isProviderBusinessError: true, message: "failed" }),
    "metadata 里带业务标记的记录必须被识别",
  );
});

// -----------------------------------------------
// 空响应判定
// -----------------------------------------------

test("空响应判定：只有非 stop 终止 + 零文本 + 零工具 + 零用量才成立", () => {
  assert.equal(isSuspiciousEmptyModelResult(undefined, 0, 0, undefined), true);

  // 正常终止（含大小写与空白变体）不算异常。
  assert.equal(isSuspiciousEmptyModelResult("stop", 0, 0, undefined), false);
  assert.equal(isSuspiciousEmptyModelResult("  STOP ", 0, 0, undefined), false);
  assert.equal(isSuspiciousEmptyModelResult("TOOL-CALLS", 0, 0, undefined), false);
  assert.equal(isSuspiciousEmptyModelResult("tool_calls", 0, 0, undefined), false);

  // 有文本或有工具调用都不算空。
  assert.equal(isSuspiciousEmptyModelResult("length", 1, 0, undefined), false);
  assert.equal(isSuspiciousEmptyModelResult("length", 0, 1, undefined), false);
});

test("空响应判定：显式 totalTokens 优先于分项之和", () => {
  // 分项有值但 totalTokens 缺省时按分项求和。
  assert.equal(isSuspiciousEmptyModelResult("length", 0, 0, { inputTokens: 5 }), false);
  assert.equal(isSuspiciousEmptyModelResult("length", 0, 0, { cacheReadTokens: 1 }), false);

  // totalTokens 被显式写成 0 时不再回退到分项；这是上游「报了 0」的表达，按空响应处理。
  assert.equal(
    isSuspiciousEmptyModelResult("length", 0, 0, { totalTokens: 0, inputTokens: 99 }),
    true,
  );
});

test("空响应异常必须带可供 UI 与监控识别的结构化标记", () => {
  assert.throws(
    () =>
      finalizeSuspiciousEmptyModelResult({
        finishReason: "length",
        model: { modelId: "m", providerId: "p" },
        providerMetadata: undefined,
        rawFinishReason: "MAX_TOKENS",
      }),
    (error: { type?: string; context?: Record<string, unknown>; recoverable?: boolean; retryable?: boolean }) => {
      assert.equal(error.type, CoreErrorType.ModelError);
      assert.equal(error.context?.reason, "empty_model_response");
      assert.equal(error.context?.source, "provider");
      assert.equal(error.context?.suspiciousEmpty, true);
      assert.equal(error.context?.finishReason, "length");
      assert.equal(error.context?.rawFinishReason, "MAX_TOKENS");
      assert.equal(error.recoverable, true);
      assert.equal(error.retryable, true);
      return true;
    },
  );
});

test("空响应终态：metadata 里已有业务错误时业务错误优先，不得降级为空响应", () => {
  assert.throws(
    () =>
      finalizeSuspiciousEmptyModelResult({
        finishReason: undefined,
        model: { modelId: "m", providerId: "p" },
        providerMetadata: { success: false, code: 3007, msg: "sec rejected" },
        rawFinishReason: undefined,
      }),
    (error: { message?: string; context?: Record<string, unknown>; retryable?: boolean }) => {
      assert.equal(error.message, "sec rejected");
      assert.equal(error.context?.providerCode, "3007");
      assert.equal(error.context?.suspiciousEmpty, undefined, "不得再带空响应标记");
      assert.equal(error.retryable, false, "业务错误不可重试");
      return true;
    },
  );
});

// -----------------------------------------------
// 流错误归一化
// -----------------------------------------------

test("流错误归一化：业务错误对象先转 CoreError，普通 Error 保持实例同一性", () => {
  const business = normalizeStreamError({
    isProviderBusinessError: true,
    code: 3007,
    msg: "biz",
  });
  assert.equal(business.message, "biz");
  assert.equal(business.type, CoreErrorType.ModelError);

  const original = new Error("orig");
  assert.equal(normalizeStreamError(original), original, "已归一化的错误不应被重新包装");
});

test("流错误归一化：非 Error 输入转成可读文案且不产生 'undefined'", () => {
  assert.equal(normalizeStreamError("plain string").message, "plain string");
  assert.equal(normalizeStreamError(7).message, "7");
  assert.equal(normalizeStreamError(undefined).message, "Model stream failed");
});

test("流错误归一化：provider 业务错误的 providerCode 能穿透到 UI", () => {
  const error = normalizeStreamError({
    name: "ProviderBusinessError",
    code: "PROVIDER_BUSINESS_ERROR",
    providerCode: 1005,
    message: "quota exceeded",
  });

  assert.equal(error.message, "quota exceeded");
  assert.equal(error.context?.providerCode, "1005");
});

// -----------------------------------------------
// 上下文超限 / 媒体过大的跨层识别
// -----------------------------------------------

test("上下文超限识别：类型、code/reason/stopReason 与 message 三类信号都成立", () => {
  assert.equal(isModelContextExceededError(createCoreError(CoreErrorType.ModelContextExceeded, "x")), true);
  assert.equal(isModelContextExceededError({ code: "context_length_exceeded" }), true);
  assert.equal(isModelContextExceededError({ reason: "prompt_too_long" }), true);
  assert.equal(isModelContextExceededError({ stopReason: "prompt_too_long" }), true);
  assert.equal(isModelContextExceededError({ type: "MODEL_CONTEXT_EXCEEDED" }), true);
  assert.equal(isModelContextExceededError({ context: { reason: "context_window_exceeded" } }), true);
  assert.equal(
    isModelContextExceededError({ message: "This model's maximum context length is exceeded" }),
    true,
  );
  assert.equal(isModelContextExceededError({ message: "context length too long" }), true);

  assert.equal(isModelContextExceededError({ message: "everything is fine" }), false);
  assert.equal(isModelContextExceededError("string"), false);
  assert.equal(isModelContextExceededError(null), false);
  assert.equal(isModelContextExceededError(undefined), false);
});

test("上下文超限识别：沿 cause/lastError/error 链路追溯并防御环与超深链", () => {
  assert.equal(isModelContextExceededError({ cause: { reason: "prompt_too_long" } }), true);
  assert.equal(isModelContextExceededError({ lastError: { type: "context_exceeded" } }), true);
  assert.equal(isModelContextExceededError({ error: { type: "context_exceeded" } }), true);
  assert.equal(
    isModelContextExceededError(new Error("wrapped", { cause: new Error("maximum context length exceeded") })),
    true,
  );

  const cyclic: Record<string, unknown> = { code: "nope" };
  cyclic.cause = cyclic;
  assert.equal(isModelContextExceededError(cyclic), false, "错误链成环时必须有界返回");

  const build = (depth: number) => {
    let node: unknown = { reason: "prompt_too_long" };
    for (let i = 0; i < depth; i += 1) node = { cause: node };
    return node;
  };
  assert.equal(isModelContextExceededError(build(5)), true, "常规包装深度必须能追溯到底");
  assert.equal(isModelContextExceededError(build(8)), false, "超深链路必须放弃追溯而不是无限递归");
});

test("媒体过大识别：与上下文超限互不误判", () => {
  assert.equal(isModelMediaTooLargeError({ code: "image_too_large" }), true);
  assert.equal(isModelMediaTooLargeError({ message: "The image is too large" }), true);
  assert.equal(isModelMediaTooLargeError({ context: { reason: "media_payload_too_large" } }), true);
  assert.equal(isModelMediaTooLargeError({ cause: { code: "document_too_large" } }), true);
  assert.equal(isModelMediaTooLargeError({ message: "image processing failed" }), false);

  // 两类错误不能互相吞并：超限不等于媒体过大，反之亦然。
  assert.equal(isModelMediaTooLargeError({ code: "context_length_exceeded" }), false);
  assert.equal(isModelContextExceededError({ code: "image_too_large" }), false);
});

// -----------------------------------------------
// finishReason 读取
// -----------------------------------------------

test("finishReason 读取：只认字符串，非字符串视为缺省", () => {
  assert.equal(readRawFinishReason({ rawFinishReason: "provider_success_false" }), "provider_success_false");
  assert.equal(readRawFinishReason({ rawFinishReason: 42 }), undefined);
  assert.equal(readRawFinishReason({}), undefined);
  assert.equal(readRawFinishReason(undefined), undefined);

  assert.equal(isContextExceededFinishReason("stop", "prompt_too_long"), true);
  assert.equal(isContextExceededFinishReason("context_exceeded", undefined), true);
  assert.equal(isContextExceededFinishReason("stop", "stop"), false);
});
