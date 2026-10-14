import assert from "node:assert/strict";
import test from "node:test";
import {
  createProviderBusinessErrorFetch,
  isProviderBusinessError,
  readProviderBusinessFailureFromBody,
} from "../src/model/model-execution.js";
import { detectProviderBusinessFinishError } from "../src/model/provider-finish-business-error.js";

/**
 * provider 业务错误三种帧格式的契约测试（PRD-Quin-Work.md FR-13.2 的第 ⑤ 项）。
 *
 * provider 报告业务错误的形态有三种，且只有第一种是「正常」的：
 *   ① HTTP 非 2xx + JSON body；
 *   ② HTTP 200 + `application/json`，body 其实是业务错误；
 *   ③ HTTP 200 + `text/event-stream`，业务错误藏在 SSE 帧里（最难排查，也最容易被读成空响应）。
 * `createProviderBusinessErrorFetch` 是这三条路径的唯一收口点，分类错一位就是静默故障：
 * 403/3007 会被交给 AI SDK，流式请求以空 completion 结束，core 最终误报 suspicious empty。
 *
 * 这里只固化经过实测确认成立的**真实不变量**。曾考虑但被实测否定的候选规则
 * （例如「`{error:{error:{providerCode}}}` 双深层嵌套也应在 fetch 层解析」）不在此列——
 * 单层解析是刻意的分层设计，深层兜底由 `detectProviderBusinessFinishError` 与 core 的
 * `findProviderBusinessFailureInMetadata` 广度扫描承担。
 */

const fetchOptions = (fetch: typeof globalThis.fetch) => ({
  providerId: "test-provider",
  providerKind: "openai-compatible" as const,
  fetch,
});

const jsonResponse = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });

const sseResponse = (frames: string[]) =>
  new Response(`${frames.join("\n\n")}\n\n`, {
    status: 200,
    headers: { "content-type": "text/event-stream" },
  });

const respond = (response: Response) => async () => response;

/** 直接调用出口的形态：HTTP 非 2xx 与 HTTP 200+JSON 都在这里抛出。 */
async function captureThrow(response: Response): Promise<unknown> {
  try {
    await createProviderBusinessErrorFetch(fetchOptions(respond(response)))("https://example.test", {});
  } catch (error) {
    return error;
  }
  return undefined;
}

/**
 * 形态 ③ 的出口：fetch 本身正常返回，业务错误通过让 body 流 error 出来暴露给 AI SDK。
 * 必须显式消费一次 body 才能观察到——只 await fetch 会漏掉。
 */
async function captureStreamError(response: Response): Promise<unknown> {
  const result = await createProviderBusinessErrorFetch(fetchOptions(respond(response)))(
    "https://example.test",
    {},
  );
  try {
    await result.text();
  } catch (error) {
    return error;
  }
  return undefined;
}

// -----------------------------------------------
// 形态 ① / ②：HTTP 非 2xx 与 HTTP 200 + JSON
// -----------------------------------------------

test("形态①：HTTP 403 + JSON 业务码必须抛出带上游码的业务错误", async () => {
  const error = await captureThrow(jsonResponse({ code: 3007, message: "security check rejected" }, 403));

  assert.ok(isProviderBusinessError(error), "必须是 ProviderBusinessError");
  assert.equal(error.providerCode, 3007);
  assert.equal(error.providerMessage, "security check rejected");
  assert.equal(error.responseStatus, 403);
  assert.equal(error.code, "PROVIDER_BUSINESS_ERROR");
});

test("形态①：限流必须保留 retry-after，否则重试退避会失去依据", async () => {
  const error = await captureThrow(
    jsonResponse({ code: 3002, msg: "rate limited" }, 429, { "retry-after": "7" }),
  );

  assert.equal(isProviderBusinessError(error) && error.providerCode, 3002);
  assert.equal(
    isProviderBusinessError(error) ? error.responseHeaders?.["retry-after"] : undefined,
    "7",
  );
});

test("形态②：HTTP 200 但 body 是业务错误，不能当成流式响应交出去", async () => {
  const error = await captureThrow(jsonResponse({ success: false, code: 1005, msg: "quota exceeded" }));

  assert.equal(isProviderBusinessError(error) && error.providerCode, 1005);
  assert.equal(isProviderBusinessError(error) && error.providerMessage, "quota exceeded");
  assert.equal(isProviderBusinessError(error) ? error.responseStatus : undefined, 200);
});

test("包装码不得遮蔽真实上游码，且 success:false 单独成立", async () => {
  const wrapped = await captureThrow(
    jsonResponse({ code: "PROVIDER_BUSINESS_ERROR", providerCode: 3007, msg: "x" }, 403),
  );
  assert.equal(isProviderBusinessError(wrapped) && wrapped.providerCode, 3007);

  const inErrorField = await captureThrow(
    jsonResponse({ code: "PROVIDER_BUSINESS_ERROR", error: { code: 3010 } }, 429),
  );
  assert.equal(isProviderBusinessError(inErrorField) && inErrorField.providerCode, 3010);

  const bySuccessOnly = await captureThrow(jsonResponse({ success: false, msg: "failed" }));
  assert.ok(isProviderBusinessError(bySuccessOnly), "success:false 本身就是业务错误信号");
  assert.equal(
    isProviderBusinessError(bySuccessOnly) && bySuccessOnly.providerMessage,
    "failed",
  );
});

test("零值与不可解析的响应不得被误判成业务错误", async () => {
  // code 0 是成功；非 JSON body 不能因为状态码或长度启发式就误报。
  const zeroCode = await captureThrow(jsonResponse({ code: 0 }, 403));
  assert.equal(zeroCode, undefined);

  const html500 = await captureThrow(
    new Response("<html>oops</html>", { status: 500, headers: { "content-type": "text/html" } }),
  );
  assert.equal(html500, undefined, "非 JSON 体不应产生业务错误");

  const html200 = await captureThrow(
    new Response("<html>ok</html>", { status: 200, headers: { "content-type": "text/html" } }),
  );
  assert.equal(html200, undefined);

  const emptyBody = await captureThrow(
    new Response("", { status: 500, headers: { "content-type": "application/json" } }),
  );
  assert.equal(emptyBody, undefined);
});

// -----------------------------------------------
// 形态 ③：HTTP 200 + SSE 帧携带业务错误
// -----------------------------------------------

test("形态③：SSE data 帧里的业务错误必须在消费流时抛出，且带完整上游信息", async () => {
  const error = await captureStreamError(
    sseResponse([`data: ${JSON.stringify({ code: 3007, msg: "sec" })}`]),
  );

  assert.ok(isProviderBusinessError(error), "SSE 业务错误必须以 typed error 形式暴露");
  assert.equal(error.providerCode, 3007);
  assert.equal(error.providerMessage, "sec");
  assert.equal(error.responseStatus, 200, "上游 HTTP 状态是 200，不能伪装成非 2xx");
});

test("形态③：event: error 帧即便没有业务码也要按业务错误处理", async () => {
  const error = await captureStreamError(
    sseResponse([`event: error\ndata: ${JSON.stringify({ message: "boom" })}`]),
  );

  assert.ok(isProviderBusinessError(error));
  assert.equal(isProviderBusinessError(error) ? error.providerMessage : undefined, "boom");
});

test("形态③：业务错误出现在后续帧时，必须优先于已经产出的正常内容", async () => {
  const error = await captureStreamError(
    sseResponse([
      `data: ${JSON.stringify({ choices: [{ delta: { content: "partial" } }] })}`,
      `data: ${JSON.stringify({ code: 1310, msg: "quota" })}`,
    ]),
  );

  assert.equal(isProviderBusinessError(error) && error.providerCode, 1310);
});

test("形态③：正常 SSE 流必须原样透传，不得被改写或截断", async () => {
  const frames = [
    `data: ${JSON.stringify({ choices: [{ delta: { content: "hi" } }] })}`,
    "data: [DONE]",
  ];
  const response = await createProviderBusinessErrorFetch(
    fetchOptions(respond(sseResponse(frames))),
  )("https://example.test", {});

  assert.equal(await response.text(), `${frames.join("\n\n")}\n\n`);
});

// -----------------------------------------------
// body 直接解析（供 failure-classifier 复用）
// -----------------------------------------------

test("body 解析：providerCode 优先于包装码，并保留 requestId 与安全摘要", () => {
  assert.equal(readProviderBusinessFailureFromBody({ code: 3007 })?.providerCode, 3007);
  assert.equal(readProviderBusinessFailureFromBody({ code: 0 }), undefined);
  assert.equal(readProviderBusinessFailureFromBody("string"), undefined);

  const wrapped = readProviderBusinessFailureFromBody({
    providerCode: "3007",
    code: "PROVIDER_BUSINESS_ERROR",
  });
  assert.equal(wrapped?.providerCode, "3007");

  const httpLike = readProviderBusinessFailureFromBody({ code: 429 });
  assert.equal(httpLike?.providerCode, 429);
  assert.equal(httpLike?.statusCode, 429, "HTTP 形态的状态码可复用为原样回传");

  const detailed = readProviderBusinessFailureFromBody({
    error_code: 2007,
    requestId: "r",
    nested: { a: 1 },
  });
  assert.equal(detailed?.providerRequestId, "r");
  assert.deepEqual(detailed?.responseBodySummary.keys, ["error_code", "requestId", "nested"]);
  assert.equal(detailed?.responseBodySummary.nested, undefined, "嵌套对象不得进入摘要");
});

// -----------------------------------------------
// finish / error chunk 分类
// -----------------------------------------------

/**
 * `provider-finish-business-error` 会把数字业务码统一成字符串（`normalizeStringish`），
 * 而 fetch 层保留数字；core 的 `normalizeProviderBusinessCode` 会在进入 UI 前再统一成字符串。
 * 这里还原成数字比较，断言的是**业务码取值**，而不是中间层的 JS 类型。
 */
const detect = (source: unknown) => {
  const result = detectProviderBusinessFinishError({
    providerId: "p",
    providerKind: "openai",
    source,
  });
  if (!result) return undefined;
  return {
    ...result,
    providerCode: result.providerCode === undefined ? undefined : Number(result.providerCode),
  };
};

test("chunk 分类：只有业务信号才成立，裸文案不得被当成业务错误", () => {
  // AI SDK 的 error chunk 常只带普通 Error.message（如限流），没有业务码；
  // 仅凭 providerMessage 命中会把可重试的限流误判成不可重试的业务错误。
  assert.equal(detect({ type: "error", message: "rate limited" }), undefined);

  // 不带 finishReason/finish 类型/业务标记的记录不是终态 chunk。
  assert.equal(detect({ choices: [] }), undefined);

  // 正常结束不是业务错误。
  assert.equal(detect({ type: "finish", finishReason: "stop" }), undefined);

  const coded = detect({ type: "error", code: 3007, msg: "sec" });
  assert.equal(coded?.providerCode, 3007);
  assert.equal(coded?.providerMessage, "sec");
});

test("chunk 分类：provider_success_false 本身就是业务信号", () => {
  const direct = detect({ type: "finish", rawFinishReason: "provider_success_false" });
  assert.equal(direct?.providerMessage, "Provider returned a business error.");

  const nested = detect({ type: "finish", providerMetadata: { rawFinishReason: "provider_success_false" } });
  assert.ok(nested, "providerMetadata 里的 rawFinishReason 同样成立");
});

test("chunk 分类：包装码让位给 providerCode，深层 body 也能被扫到", () => {
  const wrapped = detect({ type: "finish", code: "PROVIDER_BUSINESS_ERROR", providerCode: 1005 });
  assert.equal(wrapped?.providerCode, 1005);

  const deep = detect({ type: "finish", response: { body: { code: 3007, msg: "deep" } } });
  assert.equal(deep?.providerCode, 3007);
  assert.equal(deep?.providerMessage, "deep");
});

test("chunk 分类：BigModel 方括号前缀只在强格式下提取业务码", () => {
  const bracketed = detect({ type: "error", message: "[1302][too many requests][rid-9]" });
  assert.equal(bracketed?.providerCode, 1302);
  assert.equal(bracketed?.providerMessage, "[1302][too many requests][rid-9]");

  // 非四位数字前缀不是业务码，避免把普通文案误判成业务错误。
  assert.equal(detect({ type: "error", message: "[abc][nope]" }), undefined);
});
