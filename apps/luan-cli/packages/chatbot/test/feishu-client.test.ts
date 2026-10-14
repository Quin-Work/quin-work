import assert from "node:assert/strict";
import test from "node:test";

import {
  createFeishuClient,
  FEISHU_API_BASE,
  FEISHU_TOKEN_REFRESH_MARGIN_MS,
  LARK_API_BASE,
  redactFeishuSecrets,
  resolveFeishuApiBase,
  type FeishuHttpRequest,
} from "../src/feishu/client.js";

/**
 * 飞书 / Lark 客户端（PRD-Luan-Work.md FR-16）。
 *
 * 这里钉住的是**协议上容易写错的那几处**，不是"函数能跑"：
 * ① 错误藏在 HTTP 200 的信封里；② 文本要再包一层 JSON 字符串；
 * ③ 令牌只换一次、到期前主动刷新；④ 凭据不进错误文本。
 */

const APP_ID = "cli_luan_test";
const APP_SECRET = "s3cr3t-app-secret";

function createRequest(responses: Array<{ body: unknown; status?: number }>) {
  const calls: Array<{
    body?: string;
    headers: Record<string, string>;
    method: string;
    url: string;
  }> = [];
  let index = 0;
  const request: FeishuHttpRequest = async (url, init) => {
    calls.push({
      ...(init.body === undefined ? {} : { body: init.body }),
      headers: init.headers,
      method: init.method,
      url,
    });
    const response = responses[Math.min(index, responses.length - 1)];
    index += 1;
    const status = response?.status ?? 200;
    return {
      body: JSON.stringify(response?.body ?? { code: 0 }),
      ok: status < 400,
      status,
    };
  };
  return { calls, request };
}

const TOKEN_BODY = { code: 0, expire: 7200, tenant_access_token: "t-abc12345def" };

function createClient(options: {
  now?: () => number;
  responses: Array<{ body: unknown; status?: number }>;
}) {
  const harness = createRequest(options.responses);
  const client = createFeishuClient({
    config: { appId: APP_ID, appSecret: APP_SECRET },
    request: harness.request,
    ...(options.now ? { now: options.now } : {}),
  });
  return { ...harness, client };
}

test("令牌只换一次：后续发送复用缓存，并把 Bearer 放进请求头", async () => {
  const { calls, client } = createClient({
    responses: [
      { body: TOKEN_BODY },
      { body: { code: 0, data: { message_id: "om_1" } } },
      { body: { code: 0, data: { message_id: "om_2" } } },
    ],
  });

  const first = await client.sendText({ chatId: "oc_1", text: "第一条" });
  const second = await client.sendText({ chatId: "oc_1", text: "第二条" });

  assert.equal(first.ok, true);
  assert.equal(first.messageId, "om_1");
  assert.equal(second.messageId, "om_2");
  assert.equal(calls.length, 3, "两次发送只应换一次令牌");
  assert.equal(calls[0]!.url, `${FEISHU_API_BASE}/open-apis/auth/v3/tenant_access_token/internal`);
  assert.deepEqual(JSON.parse(calls[0]!.body ?? "{}"), {
    app_id: APP_ID,
    app_secret: APP_SECRET,
  });
  assert.equal(calls[1]!.headers.authorization, "Bearer t-abc12345def");
});

test("到期前 60s 主动换令牌：卡在边界上会集体吃 401", async () => {
  let clock = 0;
  const { calls, client } = createClient({
    now: () => clock,
    // 第三次换令牌也要拿到真令牌：卡在边界上不刷新的话，这里会退化成"之后每次发送都失败"。
    responses: [{ body: TOKEN_BODY }, { body: { code: 0, data: {} } }, { body: TOKEN_BODY }],
  });

  await client.sendText({ chatId: "oc_1", text: "a" });
  clock = 7_200_000 - FEISHU_TOKEN_REFRESH_MARGIN_MS - 1_000;
  await client.sendText({ chatId: "oc_1", text: "b" });
  assert.equal(calls.length, 3, "仍在有效期内，不该再换令牌");

  clock = 7_200_000 - FEISHU_TOKEN_REFRESH_MARGIN_MS + 1_000;
  await client.sendText({ chatId: "oc_1", text: "c" });
  assert.equal(calls.length, 5, "进入刷新窗口后应重新换取");
});

test("并发发送只换一次令牌（在途请求复用）", async () => {
  const { calls, client } = createClient({
    responses: [{ body: TOKEN_BODY }, { body: { code: 0, data: {} } }],
  });

  await Promise.all([
    client.sendText({ chatId: "oc_1", text: "a" }),
    client.sendText({ chatId: "oc_1", text: "b" }),
    client.sendText({ chatId: "oc_1", text: "c" }),
  ]);

  const exchanges = calls.filter((call) => call.url.includes("tenant_access_token"));
  assert.equal(exchanges.length, 1, "三条并发发送只应换一次令牌");
  assert.equal(calls.length, 4);
});

test("发消息：文本再包一层 JSON 字符串，会话按 chat_id 传", async () => {
  const { calls, client } = createClient({
    responses: [{ body: TOKEN_BODY }, { body: { code: 0, data: { message_id: "om_9" } } }],
  });

  await client.sendText({ chatId: "oc_luan", text: "在\n换行也要保留" });

  assert.match(calls[1]!.url, /\/open-apis\/im\/v1\/messages\?receive_id_type=chat_id$/u);
  assert.deepEqual(JSON.parse(calls[1]!.body ?? "{}"), {
    content: JSON.stringify({ text: "在\n换行也要保留" }),
    msg_type: "text",
    receive_id: "oc_luan",
  });
});

test("回复：走 reply 接口并带被回复的 message_id", async () => {
  const { calls, client } = createClient({
    responses: [{ body: TOKEN_BODY }, { body: { code: 0, data: { message_id: "om_reply" } } }],
  });

  const result = await client.replyText({ messageId: "om_src", text: "收到" });

  assert.equal(result.ok, true);
  assert.equal(result.messageId, "om_reply");
  assert.match(calls[1]!.url, /\/open-apis\/im\/v1\/messages\/om_src\/reply$/u);
});

test("错误藏在 HTTP 200 里：code != 0 一律算失败，且带上平台原文", async () => {
  const { client } = createClient({
    responses: [
      { body: TOKEN_BODY },
      { body: { code: 99991663, msg: "app not found" }, status: 200 },
    ],
  });

  const result = await client.sendText({ chatId: "oc_1", text: "hi" });

  assert.equal(result.ok, false);
  assert.match(result.error ?? "", /app not found/u);
  assert.match(result.error ?? "", /99991663/u);
  assert.equal(result.retryAfterSeconds, undefined, "平台没给等待秒数就不要编");
});

test("HTTP 429 如实标成限流，不假装知道退避秒数", async () => {
  const { client } = createClient({
    responses: [
      { body: TOKEN_BODY },
      { body: { code: 99991400, msg: "too many request" }, status: 429 },
    ],
  });

  const result = await client.sendText({ chatId: "oc_1", text: "hi" });

  assert.equal(result.ok, false);
  assert.match(result.error ?? "", /限流/u);
  assert.equal(result.retryAfterSeconds, undefined);
});

test("取令牌失败时不再往下发业务请求（不拿空 token 去撞墙）", async () => {
  const { calls, client } = createClient({
    responses: [{ body: { code: 10003, msg: "invalid app_secret" } }],
  });

  const result = await client.sendText({ chatId: "oc_1", text: "hi" });

  assert.equal(result.ok, false);
  assert.match(result.error ?? "", /invalid app_secret|tenant_access_token/u);
  assert.equal(calls.length, 1, "只该有换取令牌那一次请求");
});

test("凭据脱敏：app_secret 与 t- 形态的令牌都不出现在错误文本里", () => {
  assert.equal(
    redactFeishuSecrets(`bad ${APP_SECRET} token t-abc12345def`, { appSecret: APP_SECRET }),
    "bad <redacted> token t-<redacted>",
  );
  assert.equal(redactFeishuSecrets("nothing to hide", {}), "nothing to hide");
});

test("基址：飞书走国内站、Lark 走国际站，尾部斜杠不影响拼接", () => {
  assert.equal(resolveFeishuApiBase({ appId: "a", appSecret: "b" }), FEISHU_API_BASE);
  assert.equal(
    resolveFeishuApiBase({ appId: "a", appSecret: "b", apiBase: "https://open.larksuite.com/" }),
    LARK_API_BASE,
  );
});

test("bot 信息只读 bot 这一层：字段归一成 camelCase，形状不符时如实留空", async () => {
  const withBot = createClient({
    responses: [
      { body: TOKEN_BODY },
      { body: { bot: { name: "Luan Work", open_id: "ou_1" }, code: 0 } },
    ],
  });
  const okResult = await withBot.client.getBotInfo();
  assert.equal(okResult.ok, true);
  assert.equal(okResult.name, "Luan Work");
  assert.equal(okResult.openId, "ou_1");

  const dataOnly = createClient({
    responses: [{ body: TOKEN_BODY }, { body: { code: 0, data: { name: "Luan Work" } } }],
  });
  const emptyResult = await dataOnly.client.getBotInfo();
  assert.equal(emptyResult.ok, true);
  assert.equal(emptyResult.name, undefined, "不猜 data：负载位置不对就当没给");
  assert.equal(emptyResult.openId, undefined);
});
