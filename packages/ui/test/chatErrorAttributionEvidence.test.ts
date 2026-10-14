import assert from "node:assert/strict";
import test from "node:test";
import {
  isGenericProviderInvalidRequestCode,
  isLocalModelValidationMessage,
  isQuotaMessage,
  resolveControlledUnknownMessageAttribution,
  resolveGenericProviderCodeAttribution,
  resolveKnownProviderCodeFailureReason,
  resolveLegacyProviderEnvelopeCode,
  resolveStableTransportCodeAttribution,
  resolveTrustedProviderCodeFailureReason,
} from "../src/lib/chatErrorAttributionEvidence.js";

/**
 * transcript / custom provider 的安全 code/message 证据判定。
 *
 * 这些函数的唯一职责是把高基数原文收敛成低基数 source + reason，归因结果直接进报表。
 * 风险在两头：匹配放宽会把别的 provider 同名错误吸进来，匹配收紧会让明确的上游失败
 * 沉成 unknown。它们都是字符串查表与正则，改动不会报错、只会静默换桶，所以这里钉的是
 * 查表口径（是否 trim、是否大小写折叠）、白名单身份范围、信封结构门槛，以及多条规则
 * 命中时的先后顺序。
 */

type Attribution = { errorSource: string; failureReason: string };

const provider = (failureReason: string): Attribution => ({
  errorSource: "provider",
  failureReason,
});
const runtime = (failureReason: string): Attribution => ({
  errorSource: "runtime",
  failureReason,
});
const network = (failureReason: string): Attribution => ({
  errorSource: "network",
  failureReason,
});

const BUSINESS_CODE_PROVIDER_IDS = [
  "account:zai-individual-coding-plan",
  "account:zai-start-plan",
  "account:bigmodel-individual-coding-plan",
  "account:bigmodel-start-plan",
] as const;

test("本地模型校验文案按 trim 后的精确相等判定，不做大小写与单复数容错", () => {
  for (const message of [
    "maxOutputTokens is outside the model option range",
    "reasoningLevel is not supported by the model",
    "Model does not support tool calls",
    "Model does not support structured output",
    "Model does not support image input",
    "Model does not support PDF input",
  ]) {
    assert.equal(isLocalModelValidationMessage(message), true, message);
  }
  // 先确认首尾空白被容忍，下面的拒绝样本才说明是词汇表本身拒收，而不是空白导致。
  assert.equal(isLocalModelValidationMessage("  Model does not support image input\n"), true);
  assert.equal(isLocalModelValidationMessage("model does not support image input"), false);
  assert.equal(isLocalModelValidationMessage("Model does not support image inputs"), false);
  assert.equal(isLocalModelValidationMessage(""), false);
});

test("稳定传输码先超时集后网络集，判定忽略大小写与首尾空白", () => {
  assert.deepEqual(resolveStableTransportCodeAttribution("ETIMEDOUT"), network("timeout"));
  // ETIMEOUT 是 ETIMEDOUT 的别名写法，同样落 timeout。
  assert.deepEqual(resolveStableTransportCodeAttribution(" etimeout "), network("timeout"));
  assert.deepEqual(
    resolveStableTransportCodeAttribution("und_err_headers_timeout"),
    network("timeout"),
  );
  assert.deepEqual(resolveStableTransportCodeAttribution("econnreset"), network("network_error"));
  assert.deepEqual(resolveStableTransportCodeAttribution(" ECONNRESET"), network("network_error"));
  assert.deepEqual(
    resolveStableTransportCodeAttribution("UND_ERR_SOCKET"),
    network("network_error"),
  );
  // 两套白名单是不同桶：EAI_AGAIN 在传输集合里，不能落成 timeout。
  assert.deepEqual(resolveStableTransportCodeAttribution("eai_again"), network("network_error"));
  // 同类 socket 码但不在白名单时返回 undefined，由调用方继续走其他证据。
  assert.equal(resolveStableTransportCodeAttribution("EHOSTDOWN"), undefined);
  assert.equal(resolveStableTransportCodeAttribution("esockettimedout"), undefined);
  assert.equal(resolveStableTransportCodeAttribution(""), undefined);
});

test("通用 provider code 按小写精确查表，子串与空值一律 undefined", () => {
  assert.deepEqual(
    resolveGenericProviderCodeAttribution(" SERVICE_UNAVAILABLE "),
    provider("server_error"),
  );
  assert.deepEqual(
    resolveGenericProviderCodeAttribution("no_capacity"),
    provider("provider_overloaded"),
  );
  assert.deepEqual(resolveGenericProviderCodeAttribution("request_timeout"), network("timeout"));
  assert.deepEqual(
    resolveGenericProviderCodeAttribution("stream_read_error"),
    network("network_error"),
  );
  assert.deepEqual(
    resolveGenericProviderCodeAttribution("err_invalid_url"),
    runtime("invalid_input"),
  );
  assert.deepEqual(
    resolveGenericProviderCodeAttribution("chat_history_too_large"),
    provider("context_exceeded"),
  );
  assert.deepEqual(
    resolveGenericProviderCodeAttribution("insufficient_balance"),
    provider("balance_insufficient"),
  );
  // 名字只多一段前缀就不再命中，说明是精确相等而不是包含匹配。
  assert.equal(resolveGenericProviderCodeAttribution("my_no_capacity"), undefined);
  assert.equal(resolveGenericProviderCodeAttribution(""), undefined);
  assert.equal(resolveGenericProviderCodeAttribution("   "), undefined);
  assert.equal(resolveGenericProviderCodeAttribution(undefined), undefined);
});

test("已知 provider 业务码只 trim 不折叠大小写，表外码返回 undefined", () => {
  assert.equal(resolveKnownProviderCodeFailureReason("429"), "rate_limited");
  assert.equal(resolveKnownProviderCodeFailureReason(" 1312 "), "provider_overloaded");
  assert.equal(resolveKnownProviderCodeFailureReason("1005"), "quota_exhausted");
  assert.equal(resolveKnownProviderCodeFailureReason("1006"), "auth_failed");
  assert.equal(resolveKnownProviderCodeFailureReason("1211"), "model_not_found");
  assert.equal(resolveKnownProviderCodeFailureReason("1234"), "network_error");
  assert.equal(resolveKnownProviderCodeFailureReason("1261"), "context_exceeded");
  assert.equal(resolveKnownProviderCodeFailureReason("1302"), "rate_limited");
  assert.equal(resolveKnownProviderCodeFailureReason("1309"), "plan_expired");
  assert.equal(resolveKnownProviderCodeFailureReason("1311"), "plan_access_denied");
  assert.equal(resolveKnownProviderCodeFailureReason("1319"), "quota_exhausted");
  assert.equal(resolveKnownProviderCodeFailureReason("2007"), "server_error");
  assert.equal(resolveKnownProviderCodeFailureReason("3007"), "auth_failed");
  // 相邻码不在表内：3005 与 3007 只差一位，仍然拒收。
  assert.equal(resolveKnownProviderCodeFailureReason("3005"), undefined);
  assert.equal(resolveKnownProviderCodeFailureReason("429a"), undefined);
  assert.equal(resolveKnownProviderCodeFailureReason(""), undefined);
  assert.equal(resolveKnownProviderCodeFailureReason(undefined), undefined);
});

test("可信业务码解析限定 4 个 builtin 业务码身份，providerErrorCode 优先于 errorCode", () => {
  for (const providerId of BUSINESS_CODE_PROVIDER_IDS) {
    assert.equal(
      resolveTrustedProviderCodeFailureReason({
        providerId,
        providerErrorCode: "1005",
        errorCode: undefined,
      }),
      "quota_exhausted",
      providerId,
    );
  }
  // 身份与码都允许首尾空白。
  assert.equal(
    resolveTrustedProviderCodeFailureReason({
      providerId: "  account:zai-start-plan  ",
      providerErrorCode: " 1308 ",
      errorCode: undefined,
    }),
    "quota_exhausted",
  );
  // providerErrorCode 存在时压过 errorCode。
  assert.equal(
    resolveTrustedProviderCodeFailureReason({
      providerId: "account:zai-start-plan",
      providerErrorCode: "1311",
      errorCode: "1005",
    }),
    "plan_access_denied",
  );
  // providerErrorCode 只有空白时退回 errorCode。
  assert.equal(
    resolveTrustedProviderCodeFailureReason({
      providerId: "account:zai-start-plan",
      providerErrorCode: "   ",
      errorCode: "1311",
    }),
    "plan_access_denied",
  );
  // 身份不在白名单（team 计划、旧 builtin 模板、其他 provider）时不解析任何码。
  for (const providerId of [
    "account:zai-team-coding-plan",
    "account:bigmodel-team-coding-plan",
    "builtin:zai-coding-plan",
    "zai",
  ]) {
    assert.equal(
      resolveTrustedProviderCodeFailureReason({
        providerId,
        providerErrorCode: "1005",
        errorCode: "1005",
      }),
      undefined,
      providerId,
    );
  }
  assert.equal(
    resolveTrustedProviderCodeFailureReason({
      providerId: "   ",
      providerErrorCode: "1005",
      errorCode: "1005",
    }),
    undefined,
  );
  assert.equal(
    resolveTrustedProviderCodeFailureReason({
      providerId: "account:zai-start-plan",
      providerErrorCode: "9999",
      errorCode: undefined,
    }),
    undefined,
  );
});

test("通用拒绝码白名单只有 BAD_REQUEST，判定忽略大小写与首尾空白", () => {
  assert.equal(isGenericProviderInvalidRequestCode("BAD_REQUEST"), true);
  assert.equal(isGenericProviderInvalidRequestCode(" bad_request "), true);
  assert.equal(isGenericProviderInvalidRequestCode("BAD_REQUEST_2"), false);
  assert.equal(isGenericProviderInvalidRequestCode("INVALID_REQUEST"), false);
  assert.equal(isGenericProviderInvalidRequestCode(""), false);
});

test("旧版 provider 信封码要求三段方括号结构，且 errorCode 必须佐证", () => {
  const envelope = "[1302][openai][rate limit reached] (request id: abc-123)";
  assert.equal(resolveLegacyProviderEnvelopeCode("AiSdkModelAdapterError", envelope), "1302");
  assert.equal(resolveLegacyProviderEnvelopeCode("1302", envelope), "1302");
  assert.equal(resolveLegacyProviderEnvelopeCode(" 1302 ", envelope), "1302");
  assert.equal(
    resolveLegacyProviderEnvelopeCode(
      "AiSdkModelAdapterError",
      "  [1302][openai][rate limit reached]  ",
    ),
    "1302",
  );
  // 同一个信封，errorCode 不佐证（既不是 adapter 包装码也不是信封内的码）时必须放弃。
  assert.equal(resolveLegacyProviderEnvelopeCode("SomethingElse", envelope), undefined);
  assert.equal(resolveLegacyProviderEnvelopeCode(undefined, envelope), undefined);
  assert.equal(resolveLegacyProviderEnvelopeCode("aisdkmodeladaptererror", envelope), undefined);
  // 结构越界：码必须 3-6 位；第二段 1-500 字符；第三段 4-160 字符。
  assert.equal(
    resolveLegacyProviderEnvelopeCode("AiSdkModelAdapterError", "[12][glm][abcd]"),
    undefined,
  );
  assert.equal(
    resolveLegacyProviderEnvelopeCode("AiSdkModelAdapterError", "[E1302][glm][abcd]"),
    undefined,
  );
  assert.equal(
    resolveLegacyProviderEnvelopeCode("AiSdkModelAdapterError", `[123456][glm][abcd]`),
    "123456",
  );
  assert.equal(
    resolveLegacyProviderEnvelopeCode("AiSdkModelAdapterError", `[1234567][glm][abcd]`),
    undefined,
  );
  assert.equal(
    resolveLegacyProviderEnvelopeCode("AiSdkModelAdapterError", "[1302][glm][abcd]"),
    "1302",
  );
  assert.equal(
    resolveLegacyProviderEnvelopeCode("AiSdkModelAdapterError", "[1302][glm][abc]"),
    undefined,
  );
  assert.equal(
    resolveLegacyProviderEnvelopeCode("AiSdkModelAdapterError", `[1302][glm][${"a".repeat(160)}]`),
    "1302",
  );
  assert.equal(
    resolveLegacyProviderEnvelopeCode("AiSdkModelAdapterError", `[1302][glm][${"a".repeat(161)}]`),
    undefined,
  );
  // 方括号段内不允许换行，也不允许信封后还有其他文案。
  assert.equal(
    resolveLegacyProviderEnvelopeCode("AiSdkModelAdapterError", "[1302][g\nm][abcd]"),
    undefined,
  );
  assert.equal(
    resolveLegacyProviderEnvelopeCode("AiSdkModelAdapterError", `${envelope} tail`),
    undefined,
  );
  // request id 后缀只认小写的固定写法。
  assert.equal(
    resolveLegacyProviderEnvelopeCode(
      "AiSdkModelAdapterError",
      "[1302][glm][abcd] (Request ID: 0f2c)",
    ),
    undefined,
  );
});

test("配额文案识别中英文关键词，词组必须完整", () => {
  for (const message of [
    "You have exceeded your quota",
    "usage   limit reached",
    "limit exhausted",
    "exceed limit",
    "exceeded the limit",
    "额度已用完",
    "使用量上限",
  ]) {
    assert.equal(isQuotaMessage(message), true, message);
  }
  assert.equal(isQuotaMessage("usagelimit reached"), false);
  assert.equal(isQuotaMessage("usage_cap reached"), false);
  assert.equal(isQuotaMessage("connection reset by peer"), false);
  assert.equal(isQuotaMessage(""), false);
});

test("传输类未知文案统一落 network，流空闲超时与普通网络错误分桶", () => {
  for (const message of [
    "cannot connect to api:",
    "cannot connect to api:\nboom",
    "cannot connect to api:   ",
    "cannot connect to api: connect EACCES 127.0.0.1:443",
    "cannot connect to api: read EACCES",
    "cannot connect to api: getaddrinfo ENOTFOUND api.example.com",
    "upstream stream ended before terminal marker",
    "upstream stream closed before completion",
    "upstream truncated response without stop reason",
    "Server disconnected without sending a response.",
    "responses 流式调用失败",
    "engine protocol predict request failed: fetch failed",
    "The model provider encountered a streaming error",
    "stream_read_error",
    "boom\nstream_read_error\nboom",
  ]) {
    assert.deepEqual(
      resolveControlledUnknownMessageAttribution(message),
      network("network_error"),
      message,
    );
  }
  assert.deepEqual(
    resolveControlledUnknownMessageAttribution("上游流式响应长时间无数据，已中断"),
    network("stream_idle_timeout"),
  );
  assert.deepEqual(
    resolveControlledUnknownMessageAttribution(
      "model stream stalled: no event received for 30000ms",
    ),
    network("stream_idle_timeout"),
  );
  assert.deepEqual(
    resolveControlledUnknownMessageAttribution(
      "codebuddy cli produced no stream output for 12000ms",
    ),
    network("stream_idle_timeout"),
  );
  // stream_read_error 必须独占整行；同形但缺终止条件的网络文案也要放弃。
  assert.equal(
    resolveControlledUnknownMessageAttribution("boom stream_read_error boom"),
    undefined,
  );
  assert.equal(resolveControlledUnknownMessageAttribution("xstream_read_error"), undefined);
  assert.equal(resolveControlledUnknownMessageAttribution("upstream stream ended"), undefined);
  assert.equal(resolveControlledUnknownMessageAttribution("connect EACCES"), undefined);
});

test("TLS 与闲时 Ticket 有专属规则，先于通用网络归因命中", () => {
  assert.deepEqual(
    resolveControlledUnknownMessageAttribution("ERR off-peak-ticket-expired while running"),
    runtime("offpeak_ticket_expired"),
  );
  assert.deepEqual(
    resolveControlledUnknownMessageAttribution(
      "Cannot connect to API: self-signed certificate in certificate chain",
    ),
    network("tls_error"),
  );
  assert.deepEqual(
    resolveControlledUnknownMessageAttribution(
      "cannot connect to api: SSL routines:key_usage_bit_incorrect",
    ),
    network("tls_error"),
  );
  // 证书类但不在两条 tls 证据之内的文案既不落 tls_error 也不落 network_error。
  assert.equal(
    resolveControlledUnknownMessageAttribution("cannot connect to api: certificate expired"),
    undefined,
  );
  assert.equal(
    resolveControlledUnknownMessageAttribution(
      "cannot connect to api: unable to verify the first certificate",
    ),
    undefined,
  );
});

test("鉴权与套餐类未知文案按 provider 分桶，缺失配置归 runtime", () => {
  assert.deepEqual(
    resolveControlledUnknownMessageAttribution("authorization not found"),
    provider("auth_failed"),
  );
  assert.deepEqual(
    resolveControlledUnknownMessageAttribution("upstream access forbidden"),
    provider("auth_failed"),
  );
  assert.deepEqual(
    resolveControlledUnknownMessageAttribution("do not have access to the requested resource"),
    provider("auth_failed"),
  );
  assert.deepEqual(
    resolveControlledUnknownMessageAttribution(
      "user is not allowed to access model x due to action plan limited",
    ),
    provider("plan_access_denied"),
  );
  assert.deepEqual(
    resolveControlledUnknownMessageAttribution("没有可用套餐，请订购"),
    provider("plan_access_denied"),
  );
  assert.deepEqual(
    resolveControlledUnknownMessageAttribution("暂无生效套餐，请激活订阅"),
    provider("plan_access_denied"),
  );
  assert.deepEqual(
    resolveControlledUnknownMessageAttribution("无api调用权限，未订阅codeplan"),
    provider("plan_access_denied"),
  );
  assert.deepEqual(
    resolveControlledUnknownMessageAttribution("无api调用权限，未订阅资源包"),
    provider("plan_access_denied"),
  );
  assert.deepEqual(
    resolveControlledUnknownMessageAttribution("auth_unavailable: no auth available"),
    runtime("provider_not_configured"),
  );
  assert.deepEqual(
    resolveControlledUnknownMessageAttribution("Model provider is missing an API key."),
    runtime("provider_not_configured"),
  );
  // plan_access_denied 的匹配窗口是 160 字符，超出窗口只当作无法归因。
  assert.equal(
    resolveControlledUnknownMessageAttribution(
      `user is not allowed to access model ${"x".repeat(170)} action plan limited`,
    ),
    undefined,
  );
  assert.equal(resolveControlledUnknownMessageAttribution("没有可用套餐"), undefined);
});

test("服务端、容量、限流、余额、预算文案各自分桶，多规则命中时先匹配先胜", () => {
  for (const message of [
    "服务暂时不可用",
    "责任方：服务端",
    "the service is temporarily unavailable, please retry",
    "upstream service temporarily unavailable",
    "the model has crashed",
    "Fatal exception in the backend generation thread",
    "[500][操作失败]",
    "502 服务响应内容异常",
    "流式推理过程中发生内部错误",
    'engine protocol predict stream returned an error: {"code":500}',
    'engine protocol predict stream returned an error: {"type":"server_error"}',
    "engine protocol predict stream returned an error: ErrorDeviceLost",
  ]) {
    assert.deepEqual(
      resolveControlledUnknownMessageAttribution(message),
      provider("server_error"),
      message,
    );
  }
  for (const message of [
    "the model is at capacity",
    "no capacity available",
    "high demand, so we are short on capacity",
    "业务申请资源不足，请联系客服申请扩容",
  ]) {
    assert.deepEqual(
      resolveControlledUnknownMessageAttribution(message),
      provider("provider_overloaded"),
      message,
    );
  }
  for (const message of [
    "请求过于频繁，请稍后再试",
    "session abc is already in flight",
    "并发数已达到上限",
    "并发上限",
    "the credentials are cooling down",
  ]) {
    assert.deepEqual(
      resolveControlledUnknownMessageAttribution(message),
      provider("rate_limited"),
      message,
    );
  }
  for (const message of [
    "Your balance greater than $0 is required",
    "balance greater than 0",
    "account is in arrears",
    "Please top up the account",
    "failure to pay past invoices",
    "credit已耗尽",
    "福利版模型需先充值",
  ]) {
    assert.deepEqual(
      resolveControlledUnknownMessageAttribution(message),
      provider("balance_insufficient"),
      message,
    );
  }
  assert.deepEqual(
    resolveControlledUnknownMessageAttribution("Budget has been exceeded"),
    provider("quota_exhausted"),
  );
  assert.deepEqual(
    resolveControlledUnknownMessageAttribution("daily cost limit reached"),
    provider("quota_exhausted"),
  );
  assert.deepEqual(
    resolveControlledUnknownMessageAttribution('"type":"notfounderror" the model does not exist'),
    provider("model_not_found"),
  );
  assert.deepEqual(
    resolveControlledUnknownMessageAttribution("达到对话长度上限"),
    provider("context_exceeded"),
  );
  // 命中顺序是契约：先出现的规则吃掉整条文案。
  assert.deepEqual(
    resolveControlledUnknownMessageAttribution("请求过于频繁 且余额 balance greater than $0"),
    provider("rate_limited"),
  );
  assert.deepEqual(
    resolveControlledUnknownMessageAttribution(
      "auth_unavailable: no auth available; model service is temporarily unavailable",
    ),
    runtime("provider_not_configured"),
  );
  assert.deepEqual(
    resolveControlledUnknownMessageAttribution(
      "authorization not found; failed to deserialize the json body unknown variant",
    ),
    provider("auth_failed"),
  );
  assert.deepEqual(
    resolveControlledUnknownMessageAttribution(
      '"type":"notfounderror" model does not exist; no capacity',
    ),
    provider("provider_overloaded"),
  );
  // at capacity 需要词边界，其它规则需要完整的共现结构。
  assert.equal(resolveControlledUnknownMessageAttribution("the model is at capacityxx"), undefined);
  assert.equal(
    resolveControlledUnknownMessageAttribution('"type":"notfounderror" model is fine'),
    undefined,
  );
  assert.equal(
    resolveControlledUnknownMessageAttribution(
      'engine protocol predict stream returned an error: {"code":501}',
    ),
    undefined,
  );
  assert.equal(resolveControlledUnknownMessageAttribution("[500]操作失败"), undefined);
});

test("invalid_request 组只收结构或参数类证据，无证据文案返回 undefined", () => {
  for (const message of [
    "failed to deserialize the json body: unknown variant",
    "Field reasoningEffort invalid",
    "function call is not supported for this model",
    "model is not a vlm",
    "engine protocol predict request returned 400: failed to parse grammar",
    "model returned invalid tool input",
    "failed to generate a valid tool call",
    "model rejected this request because the input is invalid",
    "tool call id abc must be a string",
    "litellm.BadRequestError: invalid_request_error",
    "Media item count was exceeded",
    "残缺、非法或不存在的工具调用",
  ]) {
    assert.deepEqual(
      resolveControlledUnknownMessageAttribution(message),
      provider("invalid_request"),
      message,
    );
  }
  assert.equal(
    resolveControlledUnknownMessageAttribution("model rejected this request"),
    undefined,
  );
  assert.equal(resolveControlledUnknownMessageAttribution("参数非法"), undefined);
  assert.equal(
    resolveControlledUnknownMessageAttribution("totally unrelated failure text"),
    undefined,
  );
  assert.equal(resolveControlledUnknownMessageAttribution(""), undefined);
});
