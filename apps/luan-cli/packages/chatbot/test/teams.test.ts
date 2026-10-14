import assert from "node:assert/strict";
import test from "node:test";

import { TeamsChatBotAdapter, type TeamsActivity } from "../src/teams/adapter.js";
import {
  TeamsCallbackSource,
  type TeamsCallbackServerOptions,
} from "../src/teams/callback-server.js";
import {
  createTeamsClient,
  createTeamsTokenProvider,
  redactTeamsSecrets,
  TEAMS_BOT_SCOPE,
  TEAMS_MAX_MESSAGE_CHARS,
  type TeamsHttpRequest,
} from "../src/teams/client.js";

/**
 * Microsoft Teams（PRD-Luan-Work.md FR-16）。
 *
 * 钉住四处最容易写错的：OAuth2 的 body 是**表单编码**、回复要回到 Activity 带来的
 * `serviceUrl`、只认 `type: "message"`、以及 429 按 `Retry-After` 退避。
 * 回调端点那半边照企微的规矩：立刻 200、坏载荷 400、缺授权头 401；**配了 app id 就必须过 JWT 验签**，没配时只做形状校验但会明确警告一次。
 */

const APP_ID = "teams_app_id";
const APP_SECRET = "teams_app_secret";
const TENANT_ID = "tenant-1";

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
  const request: TeamsHttpRequest = async (url, init) => {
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

function activityOf(overrides: Partial<TeamsActivity> = {}): TeamsActivity {
  return {
    conversation: { conversationType: "personal", id: "conv_1" },
    from: { aadObjectId: "aad_user", id: "user_1", name: "张三" },
    id: "activity_1",
    recipient: { id: "bot_1", name: "Luan Work" },
    serviceUrl: "https://smba.trafficmanager.net/teams",
    text: " 帮我看看 CI ",
    timestamp: "2026-09-22T10:00:00.000Z",
    type: "message",
    ...overrides,
  };
}

function createAdapterHarness() {
  let handlers: { onMessage(activity: TeamsActivity): void } | null = null;
  const source = {
    start(next: { onMessage(activity: TeamsActivity): void }) {
      handlers = next;
    },
    stop() {},
  };
  const sent: Array<{ conversationId: string; serviceUrl: string; text: string }> = [];
  const adapter = new TeamsChatBotAdapter({
    client: {
      async sendActivity(params) {
        sent.push(params);
        return { activityId: `act_${sent.length}`, ok: true };
      },
      async verifyCredentials() {
        return { ok: true };
      },
    },
    source,
  });
  return { adapter, emit: (activity: TeamsActivity) => handlers?.onMessage(activity), sent };
}

/* -------------------------------- 客户端 -------------------------------- */

test("令牌：client_credentials 的表单编码 body + scope；并发只换一次", async () => {
  const harness = createRequest([{ body: { access_token: "t-1", expires_in: 3600 } }]);
  const provider = createTeamsTokenProvider({
    config: { appId: APP_ID, appSecret: APP_SECRET, tenantId: TENANT_ID },
    request: harness.request,
  });

  assert.equal((await provider.get()).token, "t-1");
  await Promise.all([provider.get(), provider.get()]);
  assert.equal(harness.calls.length, 1, "并发取用只该换一次");
  assert.match(
    harness.calls[0]!.url,
    /login\.microsoftonline\.com\/tenant-1\/oauth2\/v2\.0\/token$/u,
  );
  assert.equal(harness.calls[0]!.headers["content-type"], "application/x-www-form-urlencoded");
  const body = new URLSearchParams(harness.calls[0]!.body ?? "");
  assert.equal(body.get("grant_type"), "client_credentials");
  assert.equal(body.get("client_id"), APP_ID);
  assert.equal(body.get("scope"), TEAMS_BOT_SCOPE);
});

test("令牌失败时带平台原因（并脱敏）", async () => {
  const harness = createRequest([
    { body: { error: "invalid_client", error_description: `bad secret ${APP_SECRET}` } },
  ]);
  const provider = createTeamsTokenProvider({
    config: { appId: APP_ID, appSecret: APP_SECRET, tenantId: TENANT_ID },
    request: harness.request,
  });

  const result = await provider.get();
  assert.equal(result.ok, false);
  assert.match(result.error ?? "", /invalid_client/u);
  assert.equal((result.error ?? "").includes(APP_SECRET), false, "凭据不能出现在错误文本里");
});

test("发消息：POST 到 Activity 带来的 serviceUrl，带 Bearer", async () => {
  const harness = createRequest([{ body: { access_token: "t-1" } }, { body: { id: "act_new" } }]);
  const client = createTeamsClient({
    config: { appId: APP_ID, appSecret: APP_SECRET, tenantId: TENANT_ID },
    request: harness.request,
  });

  const result = await client.sendActivity({
    conversationId: "conv_1",
    serviceUrl: "https://smba.trafficmanager.net/teams/",
    text: "收到",
  });

  assert.equal(result.ok, true);
  assert.equal(result.activityId, "act_new");
  assert.equal(
    harness.calls[1]!.url,
    "https://smba.trafficmanager.net/teams/v3/conversations/conv_1/activities",
    "尾部斜杠不能拼出双斜杠",
  );
  assert.equal(harness.calls[1]!.headers.authorization, "Bearer t-1");
  assert.deepEqual(JSON.parse(harness.calls[1]!.body ?? "{}"), { text: "收到", type: "message" });
});

test("限流：429 按 Retry-After 退避，不编造秒数", async () => {
  const harness = createRequest([
    { body: { access_token: "t" } },
    { body: { error: "too many requests" }, headers: { "retry-after": "7" }, status: 429 },
  ]);
  const client = createTeamsClient({
    config: { appId: APP_ID, appSecret: APP_SECRET, tenantId: TENANT_ID },
    request: harness.request,
  });

  const result = await client.sendActivity({
    conversationId: "conv_1",
    serviceUrl: "https://smba.example",
    text: "hi",
  });

  assert.equal(result.ok, false);
  assert.equal(result.retryAfterSeconds, 7);
  assert.match(result.error ?? "", /限流/u);
});

test("脱敏：appSecret 与 access_token 都不出现", () => {
  assert.equal(
    redactTeamsSecrets(`secret=${APP_SECRET} {"access_token":"abc"}`, { appSecret: APP_SECRET }),
    'secret=<redacted> {"access_token":"<redacted>"}',
  );
});

/* -------------------------------- 适配器 -------------------------------- */

test("入站映射：personal 是私聊、群是群，文本去空白，时间戳解析", async () => {
  const harness = createAdapterHarness();
  harness.adapter.start();

  harness.emit(activityOf({}));
  harness.emit(
    activityOf({
      conversation: { conversationType: "groupChat", id: "conv_g" },
      id: "activity_2",
    }),
  );

  const messages = await harness.adapter.poll();
  assert.deepEqual(
    messages.map((message) => ({
      conversationId: message.conversationId,
      conversationKind: message.conversationKind,
      messageId: message.messageId,
      platform: message.platform,
      sender: message.sender,
      sentAtMs: message.sentAtMs,
      text: message.text,
    })),
    [
      {
        conversationId: "conv_1",
        conversationKind: "direct",
        messageId: "activity_1",
        platform: "teams",
        sender: { displayName: "张三", id: "aad_user" },
        sentAtMs: Date.parse("2026-09-22T10:00:00.000Z"),
        text: "帮我看看 CI",
      },
      {
        conversationId: "conv_g",
        conversationKind: "group",
        messageId: "activity_2",
        platform: "teams",
        sender: { displayName: "张三", id: "aad_user" },
        sentAtMs: Date.parse("2026-09-22T10:00:00.000Z"),
        text: "帮我看看 CI",
      },
    ],
  );
});

test("只认 message：成员变更/卡片回调之类的 Activity 不进队列，自我消息也过滤", async () => {
  const harness = createAdapterHarness();
  harness.adapter.start();

  harness.emit(activityOf({ id: "a1", type: "conversationUpdate" }));
  harness.emit(activityOf({ id: "a2", type: "messageReaction" }));
  harness.emit(activityOf({ from: { id: "bot_1" }, id: "a3" }));
  harness.emit(activityOf({ id: "a4" }));

  const messages = await harness.adapter.poll();
  assert.deepEqual(
    messages.map((message) => message.messageId),
    ["a4"],
  );
});

test("去重：同一条 activity id 只交付一次，确认后不再交付", async () => {
  const harness = createAdapterHarness();
  harness.adapter.start();

  harness.emit(activityOf({ id: "dup" }));
  harness.emit(activityOf({ id: "dup" }));
  const [first] = await harness.adapter.poll();
  await harness.adapter.acknowledge([first!]);
  harness.emit(activityOf({ id: "dup" }));
  assert.deepEqual(await harness.adapter.poll(), []);
});

test("发送：回到同一条会话的 serviceUrl 并分条", async () => {
  const harness = createAdapterHarness();
  harness.adapter.start();
  harness.emit(activityOf({}));
  await harness.adapter.poll();

  const long = "字".repeat(TEAMS_MAX_MESSAGE_CHARS + 200);
  const result = await harness.adapter.send({ conversationId: "conv_1", text: long });

  assert.equal(result.ok, true);
  assert.ok(harness.sent.length > 1, "超长要分条");
  assert.ok(
    harness.sent.every((call) => call.serviceUrl === "https://smba.trafficmanager.net/teams"),
  );
  assert.equal(harness.sent.map((call) => call.text).join(""), long);
});

test("没有服务地址的会话：明确失败，不猜一个地址发出去", async () => {
  const harness = createAdapterHarness();
  const result = await harness.adapter.send({ conversationId: "unknown", text: "hi" });
  assert.equal(result.ok, false);
  assert.match(result.error ?? "", /serviceUrl/u);
});

/* ------------------------------ 回调端点 ------------------------------ */

function createEndpointHarness(
  options: { appId?: string; jwtVerifier?: TeamsCallbackSourceOptions["jwtVerifier"] } = {},
) {
  let handler: ((request: never, response: never) => void) | null = null;
  const listens: Array<{ host: string; port: number }> = [];
  let errorListener: ((error: unknown) => void) | null = null;
  const warnings: string[] = [];
  const source = new TeamsCallbackSource({
    ...(options.appId === undefined ? {} : { appId: options.appId }),
    ...(options.jwtVerifier === undefined ? {} : { jwtVerifier: options.jwtVerifier }),
    logger: { warn: (message) => warnings.push(message) },
    port: 3978,
    serverFactory: (next) => {
      handler = next as never;
      return {
        close: () => {},
        listen: (port, host) => {
          listens.push({ host, port });
        },
        on: (event, listener) => {
          if (event === "error") errorListener = listener;
        },
      };
    },
  });
  return {
    deliver: async (method: string, body: string, headers: Record<string, string> = {}) => {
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
            url: "/api/messages",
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
    emitError: (error: unknown) => errorListener?.(error),
    listens,
    source,
    warnings,
  };
}

test("回调端点：绑定 127.0.0.1:3978，端口占用只报警告", () => {
  const harness = createEndpointHarness();
  harness.source.start({ onMessage: () => {} });
  assert.deepEqual(harness.listens, [{ host: "127.0.0.1", port: 3978 }]);

  harness.emitError(Object.assign(new Error("listen EADDRINUSE"), { code: "EADDRINUSE" }));
  assert.equal(harness.source.currentStatus().listening, false);
  assert.match(harness.warnings.join("\n"), /EADDRINUSE/u);
});

test("回调端点：带 Bearer 的 Activity 入队并回 200；坏载荷 400；缺授权头 401；非 POST 405", async () => {
  const harness = createEndpointHarness();
  const received: TeamsActivity[] = [];
  harness.source.start({ onMessage: (activity) => received.push(activity) });

  const ok = await harness.deliver("POST", JSON.stringify(activityOf({})), {
    authorization: "Bearer header.payload.signature",
  });
  assert.equal(ok.status, 200);
  assert.equal(ok.body, "");
  assert.equal(received.length, 1);
  assert.equal(harness.source.currentStatus().received, 1);

  const badJson = await harness.deliver("POST", "{不是 JSON", { authorization: "Bearer x" });
  assert.equal(badJson.status, 400);

  const noAuth = await harness.deliver("POST", JSON.stringify(activityOf({})));
  assert.equal(noAuth.status, 401);
  assert.match(harness.warnings.join("\n"), /Bearer/u);

  const wrongMethod = await harness.deliver("GET", "", { authorization: "Bearer x" });
  assert.equal(wrongMethod.status, 405);
  assert.equal(received.length, 1, "无效请求不该产生消息");
});

test("回调端点：注入验签器后，验签未通过的 Activity 一律 401 且不入队", async () => {
  const harness = createEndpointHarness({
    jwtVerifier: {
      verify: async (header) =>
        header?.includes("good-token")
          ? { appId: "app-1", ok: true }
          : { ok: false, reason: "bad_signature" },
    },
  });
  const received: TeamsActivity[] = [];
  harness.source.start({ onMessage: (activity) => received.push(activity) });

  const rejected = await harness.deliver("POST", JSON.stringify(activityOf({})), {
    authorization: "Bearer forged-token",
  });
  assert.equal(rejected.status, 401);
  assert.equal(received.length, 0, "验签没过的活动绝不能进队列");
  assert.match(harness.warnings.join("\n"), /验签未通过（bad_signature）/u);

  const accepted = await harness.deliver("POST", JSON.stringify(activityOf({})), {
    authorization: "Bearer good-token",
  });
  assert.equal(accepted.status, 200);
  assert.equal(received.length, 1);
  assert.equal(harness.source.currentStatus().received, 1);
});

test("回调端点：没配 app id 时只做形状校验，但要**明确警告一次**", async () => {
  const harness = createEndpointHarness();
  harness.source.start({ onMessage: () => {} });

  for (let index = 0; index < 3; index += 1) {
    const response = await harness.deliver("POST", JSON.stringify(activityOf({})), {
      authorization: "Bearer anything",
    });
    assert.equal(response.status, 200);
  }
  const warnings = harness.warnings.filter((warning) => warning.includes("未配置 app id"));
  assert.equal(warnings.length, 1, "只警告一次；每次请求都警告会把日志刷爆");
});
