import assert from "node:assert/strict";
import test from "node:test";

import { WhatsAppChatBotAdapter, readWhatsAppPayload } from "../src/whatsapp/adapter.js";
import {
  WhatsAppCallbackSource,
  extractWhatsAppMessages,
  type WhatsAppWebhookValue,
} from "../src/whatsapp/callback-server.js";
import {
  callWhatsApp,
  computeWhatsAppSignature,
  createWhatsAppClient,
  redactWhatsAppSecrets,
  verifyWhatsAppSignature,
  WHATSAPP_API_VERSION,
  WHATSAPP_REENGAGEMENT_CODE,
  WHATSAPP_TEMPLATE_PARAM_MAX_CHARS,
  type WhatsAppHttpRequest,
} from "../src/whatsapp/client.js";

/**
 * WhatsApp Cloud API（PRD-Quin-Work.md FR-16）。
 *
 * 钉住四处最容易写错的：**24h 窗口不是网络故障**（`131047` 要单独标出来）、
 * 入站信封是 `entry[].changes[].value`、**签名要用原始 body 验**、
 * GET 握手必须原样返回 challenge。
 */

const PHONE_ID = "1234567890";
const ACCESS_TOKEN = "EAAG_access_token_value";
const APP_SECRET = "meta_app_secret";

function createRequest(
  responses: Array<{ body: unknown; headers?: Record<string, string>; status?: number }>,
) {
  const calls: Array<{
    body?: string;
    headers: Record<string, string>;
    method: string;
    url: string;
  }> = [];
  let index = 0;
  const request: WhatsAppHttpRequest = async (url, init) => {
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
      body: JSON.stringify(response?.body ?? {}),
      headers: response?.headers ?? {},
      ok: status < 400,
      status,
    };
  };
  return { calls, request };
}

const CONFIG = { accessToken: ACCESS_TOKEN, appSecret: APP_SECRET, phoneNumberId: PHONE_ID };

function webhookValue(overrides: Partial<WhatsAppWebhookValue> = {}): WhatsAppWebhookValue {
  return {
    contacts: [{ profile: { name: "张三" }, wa_id: "8613800000000" }],
    messages: [
      {
        from: "8613800000000",
        id: "wamid.1",
        text: { body: " 帮我看看 CI " },
        timestamp: "1758000000",
        type: "text",
      },
    ],
    metadata: { display_phone_number: "15550000000", phone_number_id: PHONE_ID },
    ...overrides,
  };
}

/* -------------------------------- 客户端 -------------------------------- */

test("发文本：POST 到 /{version}/{phoneNumberId}/messages，带 Bearer", async () => {
  const harness = createRequest([{ body: { messages: [{ id: "wamid.out" }] } }]);
  const client = createWhatsAppClient({ config: CONFIG, request: harness.request });

  const result = await client.sendText({ text: "收到", to: "8613800000000" });

  assert.equal(result.ok, true);
  assert.equal(result.messageId, "wamid.out");
  assert.equal(
    harness.calls[0]!.url,
    `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${PHONE_ID}/messages`,
  );
  assert.equal(harness.calls[0]!.headers.authorization, `Bearer ${ACCESS_TOKEN}`);
  assert.deepEqual(JSON.parse(harness.calls[0]!.body ?? "{}"), {
    messaging_product: "whatsapp",
    text: { body: "收到", preview_url: false },
    to: "8613800000000",
    type: "text",
  });
});

test("24 小时窗口：131047 单独标成「需要模板消息」，不当成网络故障", async () => {
  const harness = createRequest([
    {
      body: {
        error: {
          code: WHATSAPP_REENGAGEMENT_CODE,
          fbtrace_id: "trace-1",
          message: "Message failed to send because more than 24 hours have passed",
        },
      },
      status: 400,
    },
  ]);
  const client = createWhatsAppClient({ config: CONFIG, request: harness.request });

  const result = await client.sendText({ text: "你好", to: "8613800000000" });

  assert.equal(result.ok, false);
  assert.equal(result.needsTemplate, true);
  assert.match(result.error ?? "", /模板消息/u);
  assert.match(result.error ?? "", /131047/u);
  assert.match(result.error ?? "", /trace-1/u);
});

test("其它错误：带平台 message 与 code，并且脱敏", async () => {
  const result = await callWhatsApp<{ error?: undefined }>(CONFIG, `/${PHONE_ID}/messages`, {
    method: "GET",
    request: createRequest([
      {
        body: { error: { code: 190, message: `Invalid token ${ACCESS_TOKEN}` } },
        status: 401,
      },
    ]).request,
  });

  assert.equal(result.ok, false);
  assert.match(result.error ?? "", /Invalid token/u);
  assert.match(result.error ?? "", /190/u);
  assert.equal((result.error ?? "").includes(ACCESS_TOKEN), false);
});

test("验凭据：读一次号码信息（令牌是平台直接给的，没有换取步骤）", async () => {
  const harness = createRequest([{ body: { display_phone_number: "15550000000" } }]);
  const client = createWhatsAppClient({ config: CONFIG, request: harness.request });

  const result = await client.verifyCredentials();

  assert.equal(result.ok, true);
  assert.equal(result.displayPhone, "15550000000");
  assert.match(
    harness.calls[0]!.url,
    new RegExp(`/${PHONE_ID}\\?fields=display_phone_number$`, "u"),
  );
});

test("签名：HMAC-SHA256 的 sha256= 形态，长度不同直接判否", () => {
  const body = JSON.stringify({ hello: "world" });
  const signature = computeWhatsAppSignature(body, APP_SECRET);
  assert.match(signature, /^sha256=[0-9a-f]{64}$/u);
  assert.equal(
    verifyWhatsAppSignature({ appSecret: APP_SECRET, header: signature, rawBody: body }),
    true,
  );
  // body 改一个字节就不该通过
  assert.equal(
    verifyWhatsAppSignature({ appSecret: APP_SECRET, header: signature, rawBody: `${body} ` }),
    false,
  );
  assert.equal(
    verifyWhatsAppSignature({ appSecret: APP_SECRET, header: undefined, rawBody: body }),
    false,
  );
  assert.equal(
    verifyWhatsAppSignature({ appSecret: APP_SECRET, header: "md5=abc", rawBody: body }),
    false,
  );
});

test("脱敏：访问令牌不出现", () => {
  assert.equal(
    redactWhatsAppSecrets(`token=${ACCESS_TOKEN} {"access_token":"x"}`, {
      accessToken: ACCESS_TOKEN,
    }),
    'token=<redacted> {"access_token":"<redacted>"}',
  );
});

/* -------------------------------- 适配器 -------------------------------- */

function createAdapterHarness() {
  let handlers: { onMessage(value: WhatsAppWebhookValue): void } | null = null;
  const source = {
    start(next: { onMessage(value: WhatsAppWebhookValue): void }) {
      handlers = next;
    },
    stop() {},
  } as never;
  const sent: Array<{ text: string; to: string }> = [];
  const adapter = new WhatsAppChatBotAdapter({
    client: {
      async sendText(params) {
        sent.push(params);
        return { messageId: `wamid.${sent.length}`, ok: true };
      },
      async verifyCredentials() {
        return { ok: true };
      },
    },
    source,
  });
  return { adapter, emit: (value: WhatsAppWebhookValue) => handlers?.onMessage(value), sent };
}

test("入站映射：恒为单聊、会话 id 是用户 wa_id、名字来自 contacts、时间戳按秒换算", async () => {
  const harness = createAdapterHarness();
  harness.adapter.start();

  harness.emit(webhookValue());

  const [message] = await harness.adapter.poll();
  assert.deepEqual(message, {
    attachments: [],
    conversationId: "8613800000000",
    conversationKind: "direct",
    messageId: "wamid.1",
    platform: "whatsapp",
    sender: { displayName: "张三", id: "8613800000000" },
    sentAtMs: 1_758_000_000_000,
    text: "帮我看看 CI",
  });
});

test("去重：同一条 wamid 只交付一次，确认后不再交付", async () => {
  const harness = createAdapterHarness();
  harness.adapter.start();

  harness.emit(webhookValue());
  harness.emit(webhookValue());
  const [first] = await harness.adapter.poll();
  await harness.adapter.acknowledge([first!]);
  harness.emit(webhookValue());
  assert.deepEqual(await harness.adapter.poll(), []);
});

test("附件只交付引用；非文本类型不产生文本", () => {
  assert.deepEqual(
    readWhatsAppPayload({
      id: "w1",
      image: { id: "MEDIA_1", mime_type: "image/jpeg" },
      type: "image",
    }),
    {
      attachments: [{ kind: "image", mimeType: "image/jpeg", url: "whatsapp-media://MEDIA_1" }],
      text: "",
    },
  );
  assert.deepEqual(
    readWhatsAppPayload({
      document: { filename: "报告.pdf", id: "DOC_1", mime_type: "application/pdf" },
      id: "w2",
      text: { body: "被忽略" },
      type: "document",
    }),
    {
      attachments: [
        {
          fileName: "报告.pdf",
          kind: "file",
          mimeType: "application/pdf",
          url: "whatsapp-media://DOC_1",
        },
      ],
      text: "",
    },
  );
});

test("发送：分条且逐条发给同一个 wa_id；需要模板时错误里带说明", async () => {
  const harness = createAdapterHarness();
  const long = "字".repeat(4_200);

  const result = await harness.adapter.send({ conversationId: "8613800000000", text: long });

  assert.equal(result.ok, true);
  assert.ok(harness.sent.length > 1, "超长要分条");
  assert.ok(harness.sent.every((call) => call.to === "8613800000000"));
  assert.equal(harness.sent.map((call) => call.text).join(""), long);
});

test("webhook 信封解析：从 entry[].changes[].value 里取消息", () => {
  const payload = {
    entry: [
      { changes: [{ field: "messages", value: webhookValue() }] },
      { changes: [{ field: "statuses", value: { metadata: {} } }] },
    ],
    object: "whatsapp_business_account",
  };
  const values = extractWhatsAppMessages(payload);
  assert.equal(values.length, 2, "没有 messages 的 value 也返回，由适配器过滤");
  assert.equal(values[0]?.messages?.[0]?.id, "wamid.1");
});

/* ------------------------------ 回调端点 ------------------------------ */

function createEndpointHarness() {
  let handler: ((request: never, response: never) => void) | null = null;
  const listens: Array<{ host: string; port: number }> = [];
  const warnings: string[] = [];
  const source = new WhatsAppCallbackSource({
    config: { appSecret: APP_SECRET, verifyToken: "verify_me" },
    logger: { warn: (message) => warnings.push(message) },
    port: 8799,
    serverFactory: (next) => {
      handler = next as never;
      return {
        close: () => {},
        listen: (port, host) => {
          listens.push({ host, port });
        },
      };
    },
  });
  return {
    deliver: async (
      method: string,
      url: string,
      body = "",
      headers: Record<string, string> = {},
    ) => {
      assert.ok(handler);
      let status = 0;
      let payload = "";
      await new Promise<void>((resolve) => {
        handler!(
          {
            headers,
            method,
            on(event: string, listener: (chunk?: Buffer) => void) {
              if (event === "data") listener(Buffer.from(body, "utf8"));
              if (event === "end") listener();
            },
            url,
          } as never,
          {
            end: (value?: string) => {
              payload = value ?? "";
              resolve();
            },
            writeHead: (next: number) => {
              status = next;
            },
          } as never,
        );
      });
      return { body: payload, status };
    },
    listens,
    source,
    warnings,
  };
}

test("回调端点：绑定 127.0.0.1:8799", () => {
  const harness = createEndpointHarness();
  harness.source.start({ onMessage: () => {} });
  assert.deepEqual(harness.listens, [{ host: "127.0.0.1", port: 8799 }]);
});

test("GET 握手：verify_token 一致时原样返回 challenge；不一致 403", async () => {
  const harness = createEndpointHarness();
  harness.source.start({ onMessage: () => {} });

  const ok = await harness.deliver(
    "GET",
    "/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=verify_me&hub.challenge=1234567890",
  );
  assert.equal(ok.status, 200);
  assert.equal(ok.body, "1234567890", "必须原样返回 challenge");

  const bad = await harness.deliver(
    "GET",
    "/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=1234567890",
  );
  assert.equal(bad.status, 403);
  assert.match(harness.warnings.join("\n"), /verify_token/u);
});

test("POST：签名正确才入队并回 200；签名错 401；坏 JSON 400；非 GET/POST 405", async () => {
  const harness = createEndpointHarness();
  const received: WhatsAppWebhookValue[] = [];
  harness.source.start({ onMessage: (value) => received.push(value) });

  const body = JSON.stringify({
    entry: [{ changes: [{ field: "messages", value: webhookValue() }] }],
    object: "whatsapp_business_account",
  });
  const signature = computeWhatsAppSignature(body, APP_SECRET);

  const ok = await harness.deliver("POST", "/whatsapp/webhook", body, {
    "x-hub-signature-256": signature,
  });
  assert.equal(ok.status, 200);
  assert.equal(ok.body, "");
  assert.equal(received.length, 1);
  assert.equal(received[0]?.messages?.[0]?.id, "wamid.1");
  assert.equal(harness.source.currentStatus().received, 1);

  const wrongSignature = await harness.deliver("POST", "/whatsapp/webhook", body, {
    "x-hub-signature-256": computeWhatsAppSignature(`${body} `, APP_SECRET),
  });
  assert.equal(wrongSignature.status, 401);
  assert.match(harness.warnings.join("\n"), /签名校验失败/u);

  const badJson = await harness.deliver("POST", "/whatsapp/webhook", "{不是 JSON", {
    "x-hub-signature-256": computeWhatsAppSignature("{不是 JSON", APP_SECRET),
  });
  assert.equal(badJson.status, 400);

  const wrongMethod = await harness.deliver("DELETE", "/whatsapp/webhook");
  assert.equal(wrongMethod.status, 405);
});

/* ------------------------------ 模板消息（超出 24 小时窗口） ------------------------------ */

test("模板发送：type=template、语言码与 body 变量都按官方形状拼", async () => {
  const harness = createRequest([{ body: { messages: [{ id: "wamid.tpl" }] } }]);
  const client = createWhatsAppClient({ config: CONFIG, request: harness.request });

  const result = await client.sendTemplate({
    bodyParameters: ["你的任务已完成"],
    languageCode: "zh_CN",
    templateName: "quin_reply",
    to: "8613800000000",
  });

  assert.equal(result.ok, true);
  const body = JSON.parse(harness.calls[0]?.body ?? "{}") as Record<string, unknown>;
  assert.equal(body["messaging_product"], "whatsapp");
  assert.equal(body["type"], "template");
  assert.equal(body["to"], "8613800000000");
  assert.deepEqual(body["template"], {
    components: [{ parameters: [{ text: "你的任务已完成", type: "text" }], type: "body" }],
    language: { code: "zh_CN" },
    name: "quin_reply",
  });
});

test("模板发送：没有变量时不带 components（空部件会被平台判成形状错误）", async () => {
  const harness = createRequest([{ body: { messages: [{ id: "wamid.tpl" }] } }]);
  const client = createWhatsAppClient({ config: CONFIG, request: harness.request });

  const result = await client.sendTemplate({
    languageCode: "en_US",
    templateName: "quin_notice",
    to: "8613800000000",
  });

  assert.equal(result.ok, true);
  const body = JSON.parse(harness.calls[0]?.body ?? "{}") as Record<string, unknown>;
  assert.deepEqual(body["template"], { language: { code: "en_US" }, name: "quin_notice" });
});

test("适配器：超出窗口且配了模板 → 自动改走模板发送", async () => {
  const sent: Array<{ text: string; to: string }> = [];
  const sentTemplates: Array<Record<string, unknown>> = [];
  const harness = createTemplateAdapterHarness({ sent, sentTemplates });

  const result = await harness.adapter.send({
    conversationId: "8613800000000",
    text: "任务做完了",
  });

  assert.equal(result.ok, true);
  assert.equal(sent.length, 1, "自由文本先试一次");
  assert.equal(sentTemplates.length, 1, "被 131047 拒后改走模板");
  assert.deepEqual(sentTemplates[0], {
    bodyParameters: ["任务做完了"],
    languageCode: "zh_CN",
    templateName: "quin_reply",
    to: "8613800000000",
  });
});

test("适配器：超出窗口且**没配**模板 → 如实回报 131047，不假装成功", async () => {
  const sent: Array<{ text: string; to: string }> = [];
  const sentTemplates: Array<Record<string, unknown>> = [];
  const harness = createTemplateAdapterHarness({ sent, sentTemplates, withTemplate: false });

  const result = await harness.adapter.send({
    conversationId: "8613800000000",
    text: "任务做完了",
  });

  assert.equal(result.ok, false);
  assert.equal(sentTemplates.length, 0);
  assert.match(result.error ?? "", /模板消息/u);
});

test("适配器：回复超过模板变量上限 → 明确失败，不截一半发出去", async () => {
  const sent: Array<{ text: string; to: string }> = [];
  const sentTemplates: Array<Record<string, unknown>> = [];
  const harness = createTemplateAdapterHarness({ sent, sentTemplates });

  const result = await harness.adapter.send({
    conversationId: "8613800000000",
    text: "甲".repeat(WHATSAPP_TEMPLATE_PARAM_MAX_CHARS + 1),
  });

  assert.equal(result.ok, false);
  assert.equal(sentTemplates.length, 0, "超限的回复不该发出去");
  assert.match(result.error ?? "", /模板变量上限/u);
});

/**
 * 模板兜底用的适配器夹具：自由文本一律回 `131047`（超窗口），模板发送记账成功。
 * `withTemplate: false` 时不注入模板，用来验"没配就如实失败"。
 */
function createTemplateAdapterHarness(options: {
  sent: Array<{ text: string; to: string }>;
  sentTemplates: Array<Record<string, unknown>>;
  withTemplate?: boolean;
}) {
  const source = {
    start() {},
    stop() {},
  } as never;
  const adapter = new WhatsAppChatBotAdapter({
    client: {
      async sendTemplate(params) {
        options.sentTemplates.push({
          bodyParameters: params.bodyParameters,
          languageCode: params.languageCode,
          templateName: params.templateName,
          to: params.to,
        });
        return { messageId: "wamid.template", ok: true };
      },
      async sendText(params) {
        options.sent.push(params);
        return {
          error: "超出 24 小时客服窗口，需要改用模板消息（code=131047）",
          needsTemplate: true,
          ok: false,
        };
      },
      async verifyCredentials() {
        return { ok: true };
      },
    },
    source,
    ...(options.withTemplate === false
      ? {}
      : { template: { languageCode: "zh_CN", name: "quin_reply" } }),
  });
  return { adapter };
}
