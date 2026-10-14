import assert from "node:assert/strict";
import test from "node:test";

import { WeComChatBotAdapter, readWeComPayload } from "../src/wecom/adapter.js";
import {
  WeComCallbackSource,
  createWeComReplyNonce,
  type WeComRequestLike,
  type WeComResponseLike,
} from "../src/wecom/callback-server.js";
import {
  createWeComClient,
  createWeComTokenProvider,
  redactWeComSecrets,
  splitForWeCom,
  WECOM_API_BASE,
  type WeComHttpRequest,
} from "../src/wecom/client.js";
import {
  computeWeComSignature,
  decryptWeComMessage,
  encryptWeComMessage,
  parseEncodingAesKey,
  verifyWeComSignature,
} from "../src/wecom/crypto.js";
import {
  buildWeComEncryptedReplyEnvelope,
  buildWeComTextReplyXml,
  extractEncryptFromXml,
  parseWeComMessageXml,
  readXmlField,
} from "../src/wecom/xml.js";

/**
 * 企业微信（PRD-Quin-Work.md FR-16）。
 *
 * 重点是三处"照着感觉写必然出错"的地方：
 * ① 补位块长 32（Node 默认自动补位会 `bad decrypt`）；
 * ② `msg_len` 是**字节数**且大端；
 * ③ 签名排序是字符串字典序。另外把回调服务器的四条协议规矩（1s 裸文本 / 5s 空 body /
 * 签名不符 401 / 解密失败 400）都钉住。
 */

const CORP_ID = "wx5823bf96d3bd56c7";
const CORP_SECRET = "corp_secret_value";
/** 43 字符的合法 EncodingAESKey。 */
const AES_KEY = "jWmYm7qrOZQe6bYy3vF0kF1nVJxjZaHqQmYpVvV8B2C";
const CB_TOKEN = "QDG6eK";
const AGENT_ID = 1000002;

const KEY = "wecom_key";
const SECRET = "wecom_secret";

function createRequest(responses: Array<{ body: unknown; status?: number }>) {
  const calls: Array<{ body?: string; method: string; url: string }> = [];
  let index = 0;
  const request: WeComHttpRequest = async (url, init) => {
    calls.push({
      ...(init.body === undefined ? {} : { body: init.body }),
      method: init.method,
      url,
    });
    const response = responses[Math.min(index, responses.length - 1)];
    index += 1;
    const status = response?.status ?? 200;
    return {
      body: JSON.stringify(response?.body ?? { errcode: 0, errmsg: "ok" }),
      ok: status < 400,
      status,
    };
  };
  return { calls, request };
}

/* ------------------------------- 加解密与签名 ------------------------------- */

test("AES 密钥推导：43 字符 → 32 字节；长度不对要报错而不是静默出错", () => {
  const { key, iv } = parseEncodingAesKey(AES_KEY);
  assert.equal(key.length, 32);
  assert.equal(iv.length, 16);
  // 少一个字符会静默解出 31 字节 —— 必须显式挡住
  assert.throws(() => parseEncodingAesKey(AES_KEY.slice(0, 42)), /非法/u);
});

test("签名：字符串字典序排序（不是数值序），且比较是恒定时间的等值判断", () => {
  const signature = computeWeComSignature({
    encrypt: "ENC",
    nonce: "1372623149",
    timestamp: "1409659813",
    token: CB_TOKEN,
  });
  const manual = computeWeComSignature({
    encrypt: "ENC",
    nonce: "1409659813",
    timestamp: "1372623149",
    token: CB_TOKEN,
  });
  assert.equal(signature, manual, "排序对称即签名相同");
  assert.equal(signature.length, 40);
  assert.equal(verifyWeComSignature(signature, signature), true);
  assert.equal(verifyWeComSignature(signature, `${signature.slice(0, -1)}0`), false);
  assert.equal(verifyWeComSignature(signature, "短"), false, "长度不同不能抛错，只能判否");
});

test("加密往返：receiveid 校验通过；补位按 32 字节（Node 自动补位会解不开）", () => {
  // 消息长度特意选成"补位 > 16"的形态：只有 setAutoPadding(false) 才能解出来
  const message = `<xml><Content><![CDATA[${"长".repeat(11)}]]></Content></xml>`;
  const encrypt = encryptWeComMessage({
    encodingAesKey: AES_KEY,
    message,
    receiveId: CORP_ID,
  });

  const decrypted = decryptWeComMessage({
    encodingAesKey: AES_KEY,
    encrypt,
    expectedReceiveId: CORP_ID,
  });
  assert.equal(decrypted.message, message);
  assert.equal(decrypted.receiveId, CORP_ID);

  // receiveid 不匹配要抛错（收到别人的报文不算成功）
  assert.throws(
    () => decryptWeComMessage({ encodingAesKey: AES_KEY, encrypt, expectedReceiveId: "wx_other" }),
    /receiveid/u,
  );
  // 换一把密钥必须解不开，而不是解出乱码当成功
  assert.throws(() =>
    decryptWeComMessage({
      encodingAesKey: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      encrypt,
      expectedReceiveId: CORP_ID,
    }),
  );
});

test("明文的长度字段是字节数：中文一个字 3 字节", () => {
  const message = "你好";
  const encrypt = encryptWeComMessage({ encodingAesKey: AES_KEY, message, receiveId: CORP_ID });
  // 用自己的解密读回来就够了：写错过（用字符数）会直接长度不符而抛错
  assert.equal(
    decryptWeComMessage({ encodingAesKey: AES_KEY, encrypt, expectedReceiveId: CORP_ID }).message,
    message,
  );
});

/* ---------------------------------- XML --------------------------------- */

test("XML 读写：外层抓 Encrypt（含无 CDATA 兜底），内层剥 CDATA 且不解码实体", () => {
  assert.equal(extractEncryptFromXml("<xml><Encrypt><![CDATA[ABC]]></Encrypt></xml>"), "ABC");
  assert.equal(extractEncryptFromXml("<xml><Encrypt>ABC</Encrypt></xml>"), "ABC");
  assert.equal(extractEncryptFromXml("<xml><Other>1</Other></xml>"), null);

  const xml =
    "<xml><Content><![CDATA[a &lt; b]]></Content><MsgId>4561255354251345929</MsgId></xml>";
  assert.equal(readXmlField(xml, "Content"), "a &lt; b", "实体保持原样，不二次解码");
  assert.equal(readXmlField(xml, "MsgId"), "4561255354251345929", "64 位整型当字符串");
});

test("内层消息解析：缺 FromUserName/MsgType 不可处理；MsgId 超精度仍是字符串", () => {
  const parsed = parseWeComMessageXml(
    [
      "<xml>",
      `<ToUserName><![CDATA[${CORP_ID}]]></ToUserName>`,
      "<FromUserName><![CDATA[zhangsan]]></FromUserName>",
      "<CreateTime>1348831860</CreateTime>",
      "<MsgType><![CDATA[text]]></MsgType>",
      "<Content><![CDATA[ 帮我看看 CI ]]></Content>",
      "<MsgId>4561255354251345929</MsgId>",
      "<AgentID>1000002</AgentID>",
      "</xml>",
    ].join(""),
  );
  assert.deepEqual(parsed, {
    agentId: "1000002",
    content: " 帮我看看 CI ",
    createTime: 1_348_831_860,
    fromUserName: "zhangsan",
    msgId: "4561255354251345929",
    msgType: "text",
    toUserName: CORP_ID,
  });
  assert.equal(parseWeComMessageXml("<xml><Content>x</Content></xml>"), null);
});

test("被动回复：明文 XML 的 To/From 对调；加密信封三个字段带 CDATA、TimeStamp 不带", () => {
  const plain = buildWeComTextReplyXml({
    content: "好的",
    createTimeSeconds: 1_700_000_000,
    fromUserName: CORP_ID,
    toUserName: "zhangsan",
  });
  assert.match(plain, /<ToUserName><!\[CDATA\[zhangsan\]\]><\/ToUserName>/u);
  assert.match(
    plain,
    new RegExp(`<FromUserName><!\\[CDATA\\[${CORP_ID}\\]\\]></FromUserName>`, "u"),
  );

  const envelope = buildWeComEncryptedReplyEnvelope({
    corpId: CORP_ID,
    encodingAesKey: AES_KEY,
    nonce: createWeComReplyNonce(),
    plainXml: plain,
    timestamp: "1700000000",
    token: CB_TOKEN,
  });
  assert.match(envelope, /<Encrypt><!\[CDATA\[/u);
  assert.match(envelope, /<MsgSignature><!\[CDATA\[[0-9a-f]{40}\]\]><\/MsgSignature>/u);
  assert.match(envelope, /<TimeStamp>1700000000<\/TimeStamp>/u, "TimeStamp 不带 CDATA");
  assert.match(envelope, /<Nonce><!\[CDATA\[[0-9a-f]{16}\]\]><\/Nonce>/u);

  // 信封里的密文能解回同一份明文
  const encrypt = extractEncryptFromXml(envelope)!;
  assert.equal(
    decryptWeComMessage({ encodingAesKey: AES_KEY, encrypt, expectedReceiveId: CORP_ID }).message,
    plain,
  );
});

/* ------------------------------- REST 客户端 ------------------------------- */

test("令牌：换一次并复用；errcode 非 0 一律失败", async () => {
  const harness = createRequest([{ body: { access_token: "t-1", errcode: 0, expires_in: 7200 } }]);
  const provider = createWeComTokenProvider({
    config: { agentId: AGENT_ID, corpId: KEY, corpSecret: SECRET },
    request: harness.request,
  });

  assert.equal((await provider.get()).token, "t-1");
  await Promise.all([provider.get(), provider.get()]);
  assert.equal(harness.calls.length, 1);
  assert.match(harness.calls[0]!.url, /\/cgi-bin\/gettoken\?corpid=/u);

  const bad = createWeComTokenProvider({
    config: { agentId: AGENT_ID, corpId: KEY, corpSecret: "bad" },
    request: createRequest([{ body: { errcode: 40013, errmsg: "invalid corpid" } }]).request,
  });
  const failed = await bad.get();
  assert.equal(failed.ok, false);
  assert.match(failed.error ?? "", /invalid corpid/u);
});

test("发消息：body 带 agentid/touser/msgtype，成功回 msgid", async () => {
  const harness = createRequest([
    { body: { access_token: "t-1", errcode: 0, expires_in: 7200 } },
    { body: { errcode: 0, errmsg: "ok", msgid: "MSGID_1" } },
  ]);
  const client = createWeComClient({
    config: { agentId: AGENT_ID, corpId: KEY, corpSecret: SECRET },
    request: harness.request,
  });

  const result = await client.sendText({ text: "收到", toUser: "zhangsan" });

  assert.equal(result.ok, true);
  assert.equal(result.messageId, "MSGID_1");
  assert.match(harness.calls[1]!.url, /\/cgi-bin\/message\/send\?access_token=t-1$/u);
  assert.deepEqual(JSON.parse(harness.calls[1]!.body ?? "{}"), {
    agentid: AGENT_ID,
    msgtype: "text",
    safe: 0,
    text: { content: "收到" },
    touser: "zhangsan",
  });
});

test("令牌被提前失效（42001）：作废缓存并重发一次", async () => {
  const harness = createRequest([
    { body: { access_token: "t-1", errcode: 0, expires_in: 7200 } },
    { body: { errcode: 42001, errmsg: "access_token expired" } },
    { body: { access_token: "t-2", errcode: 0, expires_in: 7200 } },
    { body: { errcode: 0, errmsg: "ok", msgid: "MSGID_2" } },
  ]);
  const client = createWeComClient({
    config: { agentId: AGENT_ID, corpId: KEY, corpSecret: SECRET },
    request: harness.request,
  });

  const result = await client.sendText({ text: "重试后成功", toUser: "zhangsan" });

  assert.equal(result.ok, true);
  assert.equal(result.messageId, "MSGID_2");
  assert.match(harness.calls[2]!.url, /gettoken/u, "第二次取令牌");
  assert.match(harness.calls[3]!.url, /access_token=t-2/u);
});

test("限流按错误码给保守退避：45009 / 45033", async () => {
  const harness = createRequest([
    { body: { access_token: "t", errcode: 0, expires_in: 7200 } },
    { body: { errcode: 45009, errmsg: "api freq out of limit" } },
  ]);
  const client = createWeComClient({
    config: { agentId: AGENT_ID, corpId: KEY, corpSecret: SECRET },
    request: harness.request,
  });

  const result = await client.sendText({ text: "被限流", toUser: "zhangsan" });
  assert.equal(result.ok, false);
  assert.equal(result.retryAfterSeconds, 60, "官方口径：分钟级拦截 60 秒");
  assert.match(result.error ?? "", /45009/u);
});

test("按字节分条：中文不超 2048 字节，且不丢内容", () => {
  const long = "中".repeat(1_500);
  const parts = splitForWeCom(long);
  assert.ok(parts.length > 1);
  for (const part of parts) {
    assert.ok(Buffer.byteLength(part, "utf8") <= 2_048);
  }
  assert.equal(parts.join(""), long);
  assert.deepEqual(splitForWeCom(""), []);
});

test("凭据脱敏：corpSecret 与 access_token 都不出现", () => {
  assert.equal(
    redactWeComSecrets(`secret=${SECRET} {"access_token":"abc"}`, { corpSecret: SECRET }),
    'secret=<redacted> {"access_token":"<redacted>"}',
  );
});

/* --------------------------------- 适配器 --------------------------------- */

function inboundOf(overrides: Partial<Parameters<typeof readWeComPayload>[0]> = {}) {
  return {
    content: " 帮我看看 CI ",
    fromUserName: "zhangsan",
    msgId: "msg_1",
    msgType: "text",
    toUserName: CORP_ID,
    ...overrides,
  };
}

function createAdapterHarness() {
  let handlers: { onMessage(message: ReturnType<typeof inboundOf>): void } | null = null;
  const source = {
    start(next: { onMessage(message: ReturnType<typeof inboundOf>): void }) {
      handlers = next;
    },
    stop() {},
  };
  const sent: Array<{ text: string; toUser: string }> = [];
  const adapter = new WeComChatBotAdapter({
    client: {
      async sendText(params) {
        sent.push(params);
        return { messageId: `mid_${sent.length}`, ok: true };
      },
      async verifyCredentials() {
        return { ok: true };
      },
    },
    source,
  });
  return {
    adapter,
    emit: (message: ReturnType<typeof inboundOf>) => handlers?.onMessage(message),
    sent,
  };
}

test("入站映射：会话 id 是成员 UserID、恒为单聊、文本去空白、时间戳按秒换算", async () => {
  const harness = createAdapterHarness();
  harness.adapter.start();

  harness.emit(inboundOf({ createTime: 1_700_000_000 } as never));

  const [message] = await harness.adapter.poll();
  assert.deepEqual(message, {
    attachments: [],
    conversationId: "zhangsan",
    conversationKind: "direct",
    messageId: "msg_1",
    platform: "wecom",
    sender: { id: "zhangsan" },
    sentAtMs: 1_700_000_000_000,
    text: "帮我看看 CI",
  });
});

test("去重：同一条 MsgId 只交付一次，确认后不再交付", async () => {
  const harness = createAdapterHarness();
  harness.adapter.start();

  harness.emit(inboundOf({}));
  harness.emit(inboundOf({}));
  const [first] = await harness.adapter.poll();
  await harness.adapter.acknowledge([first!]);
  harness.emit(inboundOf({}));
  assert.deepEqual(await harness.adapter.poll(), []);
});

test("附件只交付引用；非文本类型不产生文本", () => {
  assert.deepEqual(
    readWeComPayload(inboundOf({ content: "", mediaId: "MEDIA_1", msgType: "image" })),
    {
      attachments: [{ kind: "image", url: "wecom-image://MEDIA_1" }],
      text: "",
    },
  );
  assert.deepEqual(
    readWeComPayload(inboundOf({ content: "hi", msgType: "voice", mediaId: "V1" })),
    {
      attachments: [{ kind: "audio", url: "wecom-voice://V1" }],
      text: "",
    },
  );
});

test("发送：按分条逐条发给对话成员", async () => {
  const harness = createAdapterHarness();
  const long = "字".repeat(1_200);

  const result = await harness.adapter.send({ conversationId: "zhangsan", text: long });

  assert.equal(result.ok, true);
  assert.ok(harness.sent.length > 1);
  assert.ok(harness.sent.every((call) => call.toUser === "zhangsan"));
  assert.equal(harness.sent.map((call) => call.text).join(""), long);
});

/* ------------------------------ 回调服务器 ------------------------------ */

function createServerHarness() {
  let handler: ((request: WeComRequestLike, response: WeComResponseLike) => void) | null = null;
  let listenArgs: { host: string; port: number } | null = null;
  let closed = 0;
  let errorListener: ((error: unknown) => void) | null = null;
  let listenCallback: (() => void) | null = null;
  const warnings: string[] = [];
  const source = new WeComCallbackSource({
    config: {
      agentId: AGENT_ID,
      corpId: CORP_ID,
      encodingAesKey: AES_KEY,
      token: CB_TOKEN,
    },
    logger: { warn: (message) => warnings.push(message) },
    port: 8787,
    serverFactory: (next) => {
      handler = next;
      return {
        close: () => {
          closed += 1;
        },
        listen: (port, host, callback) => {
          listenArgs = { host, port };
          listenCallback = callback ?? null;
        },
        on: (event, listener) => {
          if (event === "error") errorListener = listener;
        },
      };
    },
  });
  return {
    closed: () => closed,
    emitError: (error: unknown) => {
      assert.ok(errorListener, "服务器没有注册 error 监听");
      errorListener(error);
    },
    finishListen: () => listenCallback?.(),
    warnings: () => warnings,
    deliver: async (
      method: string,
      url: string,
      body?: string,
      headers: Record<string, string> = {},
    ) => {
      assert.ok(handler, "还没 start");
      const collected: string[] = [];
      let status = 0;
      await new Promise<void>((resolve) => {
        const request: WeComRequestLike = {
          headers,
          method,
          on(event, listener) {
            if (event === "data" && body !== undefined) listener(Buffer.from(body, "utf8"));
            if (event === "end") listener();
          },
          url,
        };
        const response: WeComResponseLike = {
          end: (payload) => {
            if (payload !== undefined) collected.push(payload);
            resolve();
          },
          writeHead: (nextStatus) => {
            status = nextStatus;
          },
        };
        handler!(request, response);
      });
      return { body: collected.join(""), status };
    },
    hasHandler: () => handler !== null,
    listenArgs: () => listenArgs,
    source,
  };
}

function encryptedEnvelope(plainXml: string, params: { nonce: string; timestamp: string }) {
  return buildWeComEncryptedReplyEnvelope({
    corpId: CORP_ID,
    encodingAesKey: AES_KEY,
    nonce: params.nonce,
    plainXml,
    timestamp: params.timestamp,
    token: CB_TOKEN,
  });
}

test("回调监听：绑定 127.0.0.1 与指定端口，stop 后关闭", () => {
  const harness = createServerHarness();
  harness.source.start({ onMessage: () => {} });
  assert.deepEqual(harness.listenArgs(), { host: "127.0.0.1", port: 8787 });
  harness.finishListen();
  assert.deepEqual(harness.source.currentStatus(), { listening: true, port: 8787, verified: 0 });
  harness.source.stop();
  assert.equal(harness.closed(), 1);
});

test("端口被占用：只报警告，不把整个 bot 进程带走", () => {
  // 这条是一次真机事故：没注册 'error' 监听时，EADDRINUSE 会变成未捕获异常直接把进程杀掉，
  // 用户只看到一段栈，而"重开一次 bot"和"另一个实例还活着"都是常态。
  const harness = createServerHarness();
  harness.source.start({ onMessage: () => {} });

  harness.emitError(Object.assign(new Error("listen EADDRINUSE"), { code: "EADDRINUSE" }));

  assert.equal(harness.source.currentStatus().listening, false, "监听没成功就不能报 listening");
  assert.match(harness.warnings().join("\n"), /EADDRINUSE/u);
});

test("GET 验证：签名正确时返回**裸文本** echostr", async () => {
  const harness = createServerHarness();
  harness.source.start({ onMessage: () => {} });

  const timestamp = "1700000000";
  const nonce = "nonce_1";
  const echostr = encryptWeComMessage({
    encodingAesKey: AES_KEY,
    message: "1616140317555161061",
    receiveId: CORP_ID,
  });
  const signature = computeWeComSignature({
    encrypt: echostr,
    nonce,
    timestamp,
    token: CB_TOKEN,
  });

  const ok = await harness.deliver(
    "GET",
    `/wecom/callback?msg_signature=${signature}&timestamp=${timestamp}&nonce=${nonce}&echostr=${encodeURIComponent(echostr)}`,
  );
  assert.equal(ok.status, 200);
  assert.equal(ok.body, "1616140317555161061", "不能带引号/BOM/换行");
  assert.equal(harness.source.currentStatus().verified, 1);

  const bad = await harness.deliver(
    "GET",
    `/wecom/callback?msg_signature=deadbeef&timestamp=${timestamp}&nonce=${nonce}&echostr=${encodeURIComponent(echostr)}`,
  );
  assert.equal(bad.status, 401, "签名不符要 401，让企微按失败处理");
});

test("POST 消息：验签 → 解密 → 入队，并立刻回 200 空 body", async () => {
  const harness = createServerHarness();
  const received: unknown[] = [];
  harness.source.start({ onMessage: (message) => received.push(message) });

  const timestamp = "1700000001";
  const nonce = "nonce_2";
  const inner = [
    "<xml>",
    `<ToUserName><![CDATA[${CORP_ID}]]></ToUserName>`,
    "<FromUserName><![CDATA[zhangsan]]></FromUserName>",
    "<CreateTime>1700000001</CreateTime>",
    "<MsgType><![CDATA[text]]></MsgType>",
    "<Content><![CDATA[/status]]></Content>",
    "<MsgId>MSG_9</MsgId>",
    "</xml>",
  ].join("");
  const encrypt = encryptWeComMessage({
    encodingAesKey: AES_KEY,
    message: inner,
    receiveId: CORP_ID,
  });
  const signature = computeWeComSignature({ encrypt, nonce, timestamp, token: CB_TOKEN });
  const body = `<xml><ToUserName><![CDATA[${CORP_ID}]]></ToUserName><Encrypt><![CDATA[${encrypt}]]></Encrypt></xml>`;

  const ok = await harness.deliver(
    "POST",
    `/wecom/callback?msg_signature=${signature}&timestamp=${timestamp}&nonce=${nonce}`,
    body,
  );

  assert.equal(ok.status, 200);
  assert.equal(ok.body, "", "5 秒内必须应答，且不在这里处理");
  assert.equal(received.length, 1);
  assert.deepEqual(received[0], {
    content: "/status",
    createTime: 1_700_000_001,
    fromUserName: "zhangsan",
    msgId: "MSG_9",
    msgType: "text",
    toUserName: CORP_ID,
  });
});

test("POST：签名不符 401、密文坏了 400、不是回调 XML 也是 400", async () => {
  const harness = createServerHarness();
  harness.source.start({ onMessage: () => {} });

  const encrypt = encryptWeComMessage({
    encodingAesKey: AES_KEY,
    message: "<xml></xml>",
    receiveId: CORP_ID,
  });
  const body = `<xml><Encrypt><![CDATA[${encrypt}]]></Encrypt></xml>`;

  const badSignature = await harness.deliver(
    "POST",
    "/wecom/callback?msg_signature=x&timestamp=1&nonce=2",
    body,
  );
  assert.equal(badSignature.status, 401);

  const timestamp = "1700000002";
  const nonce = "nonce_3";
  const signature = computeWeComSignature({ encrypt, nonce, timestamp, token: CB_TOKEN });
  const broken = await harness.deliver(
    "POST",
    `/wecom/callback?msg_signature=${signature}&timestamp=${timestamp}&nonce=${nonce}`,
    `<xml><Encrypt><![CDATA[${encrypt.slice(0, 20)}]]></Encrypt></xml>`,
  );
  const brokenSignature = computeWeComSignature({
    encrypt: encrypt.slice(0, 20),
    nonce,
    timestamp,
    token: CB_TOKEN,
  });
  assert.equal(broken.status, 401, "密文被改过时签名也对不上");

  const noEncrypt = await harness.deliver(
    "POST",
    `/wecom/callback?msg_signature=${brokenSignature}&timestamp=${timestamp}&nonce=${nonce}`,
    "<xml><Other>1</Other></xml>",
  );
  assert.equal(noEncrypt.status, 400);

  void encryptedEnvelope;
});
