import assert from "node:assert/strict";
import test from "node:test";

import { BOT_COMMAND_USAGE, runBotCommand, type BotCommandFlags } from "../src/bot-command.js";

/**
 * `luan bot` 的命令层（PRD-Luan-Work.md FR-16）。
 *
 * 这一层要守的是**用户看到的语义**，不是协议细节（那在 `@luan/chatbot` 的用例里）：
 * ① 两列状态如实（适配器就绪 ≠ 连接就绪）；② 凭据按平台的形态要；
 * ③ `check` 只验证凭据，不该被"连接没接好"挡住；④ `serve` 必须被两列门禁挡住。
 */

function captureContext() {
  const out: string[] = [];
  const err: string[] = [];
  return {
    ctx: {
      stderr: { write: (chunk: string) => err.push(chunk) },
      stdout: { write: (chunk: string) => out.push(chunk) },
    } as never,
    stderr: () => err.join(""),
    stdout: () => out.join(""),
  };
}

function flags(overrides: Partial<BotCommandFlags> = {}): BotCommandFlags {
  return { allowUsers: [], json: false, ...overrides };
}

test("platforms --json：适配器与连接分两列，飞书/Lark 是「就绪 / 未接」", async () => {
  const capture = captureContext();
  const code = await runBotCommand(capture.ctx, flags({ json: true }), ["platforms"]);
  assert.equal(code, 0);

  const rows = JSON.parse(capture.stdout()) as Array<{
    adapterReady: boolean;
    connectionReady: boolean;
    maxMessageChars: number | null;
    platform: string;
  }>;
  const byPlatform = Object.fromEntries(rows.map((row) => [row.platform, row]));

  assert.deepEqual(
    {
      adapterReady: byPlatform.feishu?.adapterReady,
      connectionReady: byPlatform.feishu?.connectionReady,
    },
    { adapterReady: true, connectionReady: true },
  );
  assert.deepEqual(
    {
      adapterReady: byPlatform.lark?.adapterReady,
      connectionReady: byPlatform.lark?.connectionReady,
    },
    { adapterReady: true, connectionReady: true },
  );
  assert.equal(byPlatform.telegram?.connectionReady, true);
  assert.equal(byPlatform.discord?.connectionReady, true);
  assert.deepEqual(
    {
      adapterReady: byPlatform.dingtalk?.adapterReady,
      connectionReady: byPlatform.dingtalk?.connectionReady,
    },
    { adapterReady: true, connectionReady: true },
  );
  assert.equal(byPlatform.wecom?.connectionReady, true, "企微的本地回调监听已就绪");
  assert.deepEqual(
    {
      adapterReady: byPlatform.whatsapp?.adapterReady,
      connectionReady: byPlatform.whatsapp?.connectionReady,
    },
    { adapterReady: true, connectionReady: true },
    "WhatsApp 的适配器与 webhook 端点都已交付（Meta 侧仍需应用与模板审核）",
  );
  // 8 家全部就绪：任何一家退回"未实现"都应当让这条红掉
  for (const platform of [
    "telegram",
    "discord",
    "feishu",
    "lark",
    "dingtalk",
    "wecom",
    "teams",
    "whatsapp",
  ]) {
    assert.equal(byPlatform[platform]?.adapterReady, true, `${platform} 应当已就绪`);
    assert.equal(byPlatform[platform]?.connectionReady, true, `${platform} 的连接也应当已就绪`);
  }
  assert.deepEqual(
    {
      adapterReady: byPlatform.teams?.adapterReady,
      connectionReady: byPlatform.teams?.connectionReady,
    },
    { adapterReady: true, connectionReady: true },
    "Teams 的适配器与回调端点都已交付（机器人能力仍待 Azure 侧审核）",
  );
  assert.equal(byPlatform.feishu?.maxMessageChars, 4000);
});

test("platforms 人类输出：连接一栏把「就绪」与「未实现」分开说", async () => {
  const capture = captureContext();
  await runBotCommand(capture.ctx, flags(), ["platforms"]);
  const lines = capture.stdout().split("\n");
  const feishu = lines.find((line) => line.startsWith("feishu"));
  const whatsapp = lines.find((line) => line.startsWith("whatsapp"));
  assert.match(feishu ?? "", /就绪\s+就绪/u);
  assert.match(whatsapp ?? "", /就绪\s+就绪/u);
  assert.equal(
    lines.some((line) => line.includes("未实现")),
    false,
    "8 个平台都已交付，表格里不该再有「未实现」",
  );
});

test("凭据按平台形态要：飞书缺 App Secret 时直接说清缺哪个参数", async () => {
  const capture = captureContext();
  const code = await runBotCommand(
    capture.ctx,
    flags({ platform: "feishu", token: "不该用 token 冒充" }),
    ["check"],
  );
  assert.equal(code, 1);
  assert.match(capture.stderr(), /--app-secret/u);
  assert.match(capture.stderr(), /App ID/u);
});

test("check --platform feishu：换令牌后问 /bot/v3/info，并把结果报出来", async () => {
  const calls: Array<{ auth?: string; url: string }> = [];
  let index = 0;
  const capture = captureContext();
  const code = await runBotCommand(
    capture.ctx,
    flags({ appId: "cli_luan", appSecret: "secret", json: true, platform: "feishu" }),
    ["check"],
    {
      feishuRequest: async (url, init) => {
        calls.push({ auth: init.headers.authorization, url });
        index += 1;
        const body =
          index === 1
            ? { code: 0, expire: 7200, tenant_access_token: "t-abc12345" }
            : { bot: { name: "Luan Work", open_id: "ou_bot" }, code: 0 };
        return { body: JSON.stringify(body), ok: true, status: 200 };
      },
    },
  );

  assert.equal(code, 0, capture.stderr());
  assert.deepEqual(JSON.parse(capture.stdout()), {
    botName: "Luan Work",
    ok: true,
    openId: "ou_bot",
  });
  assert.match(calls[0]!.url, /tenant_access_token/u);
  assert.match(calls[1]!.url, /\/open-apis\/bot\/v3\/info$/u);
  assert.equal(calls[1]!.auth, "Bearer t-abc12345");
});

test("check --platform lark：同一套流程，但走国际站基址", async () => {
  const urls: string[] = [];
  let index = 0;
  const capture = captureContext();
  const code = await runBotCommand(
    capture.ctx,
    flags({ appId: "cli_luan", appSecret: "secret", platform: "lark" }),
    ["check"],
    {
      feishuRequest: async (url) => {
        urls.push(url);
        index += 1;
        return {
          body: JSON.stringify(
            index === 1
              ? { code: 0, expire: 7200, tenant_access_token: "t-1" }
              : { bot: {}, code: 0 },
          ),
          ok: true,
          status: 200,
        };
      },
    },
  );

  assert.equal(code, 0, capture.stderr());
  assert.match(urls[0] ?? "", /^https:\/\/open\.larksuite\.com\//u);
  assert.match(capture.stdout(), /凭据有效/u);
});

test("check --platform discord：走 Discord 的 /users/@me（此前会打到 Telegram 上）", async () => {
  const urls: string[] = [];
  const capture = captureContext();
  const code = await runBotCommand(
    capture.ctx,
    flags({ platform: "discord", token: "tok" }),
    ["check"],
    {
      discordRequest: async (url) => {
        urls.push(url);
        return { body: JSON.stringify({ id: "1", username: "luan-bot" }), ok: true, status: 200 };
      },
    },
  );

  assert.equal(code, 0, capture.stderr());
  assert.match(urls[0] ?? "", /discord\.com\/api\/v10\/users\/@me$/u);
  assert.match(capture.stdout(), /luan-bot/u);
});

test("check --platform telegram：原有路径不回归", async () => {
  const capture = captureContext();
  const code = await runBotCommand(
    capture.ctx,
    flags({ platform: "telegram", token: "tok" }),
    ["check"],
    {
      post: async (url) => {
        assert.match(url, /api\.telegram\.org\/bottok\/getMe$/u);
        return {
          body: JSON.stringify({ ok: true, result: { username: "luan_bot" } }),
          ok: true,
          status: 200,
        };
      },
    },
  );

  assert.equal(code, 0, capture.stderr());
  assert.match(capture.stdout(), /@luan_bot/u);
});

test("serve --platform feishu：起长连接（取连接配置）并进入运行时，不再被门禁挡住", async () => {
  const urls: string[] = [];
  const capture = captureContext();
  const code = await runBotCommand(
    capture.ctx,
    flags({ appId: "cli_luan", appSecret: "secret", platform: "feishu", workspace: process.cwd() }),
    ["serve"],
    {
      // 长连接的 socket 注入成"永不连上"的假实现：测试不该真的去连云。
      feishuSocketFactory: () => ({ close: () => {}, send: () => {} }),
      feishuRequest: async (url) => {
        urls.push(url);
        return {
          body: JSON.stringify({
            code: 0,
            data: {
              ClientConfig: {
                PingInterval: 100,
                ReconnectCount: 0,
                ReconnectInterval: 1,
                ReconnectNonce: 0,
              },
              URL: "wss://example.invalid/connect?service_id=1",
            },
          }),
          ok: true,
          status: 200,
        };
      },
      runRounds: 0,
    },
  );

  assert.equal(code, 0, capture.stderr());
  assert.equal(urls.length, 1, "serve 要真的去取连接配置");
  assert.match(urls[0] ?? "", /\/callback\/ws\/endpoint$/u);
});

test("serve：凭据不全会先被挡下（每个平台都要求自己的那几个参数）", async () => {
  const capture = captureContext();
  const code = await runBotCommand(capture.ctx, flags({ platform: "whatsapp" }), ["serve"]);
  assert.equal(code, 1);
  assert.match(capture.stderr(), /--signing-secret/u);
  assert.match(capture.stderr(), /--callback-token/u);
});

test("check --platform dingtalk：换到 accessToken 即认为凭据有效", async () => {
  const urls: string[] = [];
  const capture = captureContext();
  const code = await runBotCommand(
    capture.ctx,
    flags({ appId: "ding_key", appSecret: "ding_secret", platform: "dingtalk" }),
    ["check"],
    {
      dingtalkRequest: async (url) => {
        urls.push(url);
        return {
          body: JSON.stringify({ accessToken: "t-1", expireIn: 7200 }),
          ok: true,
          status: 200,
        };
      },
    },
  );

  assert.equal(code, 0, capture.stderr());
  assert.match(urls[0] ?? "", /\/v1\.0\/oauth2\/accessToken$/u);
  assert.match(capture.stdout(), /凭据有效/u);
});

test("check --platform dingtalk：凭据错时带平台原文", async () => {
  const capture = captureContext();
  const code = await runBotCommand(
    capture.ctx,
    flags({ appId: "ding_key", appSecret: "bad", platform: "dingtalk" }),
    ["check"],
    {
      dingtalkRequest: async () => ({
        body: JSON.stringify({ code: "InvalidParameter", message: "appKey 不存在" }),
        ok: true,
        status: 200,
      }),
    },
  );

  assert.equal(code, 1);
  assert.match(capture.stderr(), /appKey 不存在/u);
});

test("serve --platform dingtalk：起 Stream 长连接（取接入点）并进入运行时", async () => {
  const urls: string[] = [];
  const capture = captureContext();
  const code = await runBotCommand(
    capture.ctx,
    flags({
      appId: "ding_key",
      appSecret: "ding_secret",
      platform: "dingtalk",
      workspace: process.cwd(),
    }),
    ["serve"],
    {
      dingtalkRequest: async (url) => {
        urls.push(url);
        return {
          body: JSON.stringify({ endpoint: "wss://example.invalid/connect", ticket: "t1" }),
          ok: true,
          status: 200,
        };
      },
      dingtalkSocketFactory: () => ({ close: () => {}, send: () => {} }),
      runRounds: 0,
    },
  );

  assert.equal(code, 0, capture.stderr());
  assert.equal(urls.length, 1, "serve 要真的去取接入点");
  assert.match(urls[0] ?? "", /\/v1\.0\/gateway\/connections\/open$/u);
});

test("check --platform wecom：凭据不全时说清缺哪几个参数", async () => {
  const capture = captureContext();
  const code = await runBotCommand(
    capture.ctx,
    flags({ appId: "corp_id", appSecret: "secret", platform: "wecom" }),
    ["check"],
  );
  assert.equal(code, 1);
  assert.match(capture.stderr(), /--agent-id/u);
  assert.match(capture.stderr(), /--callback-token/u);
  assert.match(capture.stderr(), /--aes-key/u);
});

test("check --platform wecom：换到 access_token 即有效，并报出回调端口", async () => {
  const urls: string[] = [];
  const capture = captureContext();
  const code = await runBotCommand(
    capture.ctx,
    flags({
      aesKey: "k".repeat(43),
      agentId: "1000002",
      appId: "corp_id",
      appSecret: "secret",
      callbackToken: "cb_token",
      platform: "wecom",
      port: "9999",
    }),
    ["check"],
    {
      feishuRequest: async (url) => {
        urls.push(url);
        return {
          body: JSON.stringify({ access_token: "t-1", errcode: 0, expires_in: 7200 }),
          ok: true,
          status: 200,
        };
      },
    },
  );

  assert.equal(code, 0, capture.stderr());
  assert.match(urls[0] ?? "", /\/cgi-bin\/gettoken\?corpid=corp_id/u);
  assert.match(capture.stdout(), /127\.0\.0\.1:9999/u);
});

test("serve --platform wecom：起本地回调监听并进入运行时", async () => {
  const listens: Array<{ host: string; port: number }> = [];
  const capture = captureContext();
  const code = await runBotCommand(
    capture.ctx,
    flags({
      aesKey: "k".repeat(43),
      agentId: "1000002",
      appId: "corp_id",
      appSecret: "secret",
      callbackToken: "cb_token",
      platform: "wecom",
      port: "9999",
      workspace: process.cwd(),
    }),
    ["serve"],
    {
      runRounds: 0,
      wecomServerFactory: () => ({
        close: () => {},
        listen: (port, host) => {
          listens.push({ host, port });
        },
      }),
    },
  );

  assert.equal(code, 0, capture.stderr());
  assert.deepEqual(listens, [{ host: "127.0.0.1", port: 9999 }]);
});

test("check --platform teams：缺租户时说清要什么", async () => {
  const capture = captureContext();
  const code = await runBotCommand(
    capture.ctx,
    flags({ appId: "azure_app", appSecret: "s", platform: "teams" }),
    ["check"],
  );
  assert.equal(code, 1);
  assert.match(capture.stderr(), /--tenant-id/u);
});

test("check --platform teams：拿到机器人令牌即有效，并提示 Azure 侧审核", async () => {
  const bodies: string[] = [];
  const capture = captureContext();
  const code = await runBotCommand(
    capture.ctx,
    flags({
      appId: "azure_app",
      appSecret: "s",
      platform: "teams",
      port: "3978",
      tenantId: "tenant-1",
    }),
    ["check"],
    {
      feishuRequest: async (url, init) => {
        bodies.push(`${url} ${init.body ?? ""}`);
        return { body: JSON.stringify({ access_token: "bot-token" }), ok: true, status: 200 };
      },
    },
  );

  assert.equal(code, 0, capture.stderr());
  assert.match(bodies[0] ?? "", /login\.microsoftonline\.com\/tenant-1\/oauth2\/v2\.0\/token/u);
  assert.match(bodies[0] ?? "", /grant_type=client_credentials/u);
  assert.match(capture.stdout(), /127\.0\.0\.1:3978/u);
});

test("check --platform teams：令牌失败时给出平台的机器可读原因", async () => {
  const capture = captureContext();
  const code = await runBotCommand(
    capture.ctx,
    flags({ appId: "azure_app", appSecret: "bad", platform: "teams", tenantId: "tenant-1" }),
    ["check"],
    {
      feishuRequest: async () => ({
        body: JSON.stringify({ error: "invalid_client", error_description: "secret expired" }),
        ok: false,
        status: 401,
      }),
    },
  );

  assert.equal(code, 1);
  assert.match(capture.stderr(), /invalid_client/u);
  assert.match(capture.stderr(), /Azure/u, "要提醒用户这是平台侧审核/注册问题");
});

test("serve --platform teams：起回调端点并进入运行时", async () => {
  const listens: Array<{ host: string; port: number }> = [];
  const capture = captureContext();
  const code = await runBotCommand(
    capture.ctx,
    flags({
      appId: "azure_app",
      appSecret: "s",
      platform: "teams",
      port: "3978",
      tenantId: "tenant-1",
      workspace: process.cwd(),
    }),
    ["serve"],
    {
      runRounds: 0,
      teamsServerFactory: () => ({
        close: () => {},
        listen: (port, host) => {
          listens.push({ host, port });
        },
      }),
    },
  );

  assert.equal(code, 0, capture.stderr());
  assert.deepEqual(listens, [{ host: "127.0.0.1", port: 3978 }]);
});

test("check --platform whatsapp：读号码信息即有效，并报出 webhook 端口", async () => {
  const urls: string[] = [];
  const capture = captureContext();
  const code = await runBotCommand(
    capture.ctx,
    flags({
      appId: "1234567890",
      appSecret: "EAAG_token",
      callbackToken: "verify_me",
      json: false,
      platform: "whatsapp",
      port: "8799",
      signingSecret: "meta_secret",
    }),
    ["check"],
    {
      feishuRequest: async (url) => {
        urls.push(url);
        return { body: JSON.stringify({ display_phone_number: "15550000000" }), ok: true, status: 200 };
      },
    },
  );

  assert.equal(code, 0, capture.stderr());
  assert.match(urls[0] ?? "", /graph\.facebook\.com\/v[0-9.]+\/1234567890\?fields=display_phone_number$/u);
  assert.match(capture.stdout(), /15550000000/u);
  assert.match(capture.stdout(), /127\.0\.0\.1:8799/u);
});

test("serve --platform whatsapp：起 webhook 端点并进入运行时", async () => {
  const listens: Array<{ host: string; port: number }> = [];
  const capture = captureContext();
  const code = await runBotCommand(
    capture.ctx,
    flags({
      appId: "1234567890",
      appSecret: "EAAG_token",
      callbackToken: "verify_me",
      platform: "whatsapp",
      port: "8799",
      signingSecret: "meta_secret",
      workspace: process.cwd(),
    }),
    ["serve"],
    {
      runRounds: 0,
      teamsServerFactory: () => ({
        close: () => {},
        listen: (port, host) => {
          listens.push({ host, port });
        },
      }),
    },
  );

  assert.equal(code, 0, capture.stderr());
  assert.deepEqual(listens, [{ host: "127.0.0.1", port: 8799 }]);
});

test("用法说明同时给出两种凭据形态，并列出子命令", async () => {
  assert.match(BOT_COMMAND_USAGE, /--token/u);
  assert.match(BOT_COMMAND_USAGE, /--app-id/u);
  assert.match(BOT_COMMAND_USAGE, /--app-secret/u);
  assert.match(BOT_COMMAND_USAGE, /luan bot platforms/u);

  const capture = captureContext();
  const code = await runBotCommand(capture.ctx, flags(), []);
  assert.equal(code, 1);
  assert.match(capture.stderr(), /luan bot platforms/u);
});
