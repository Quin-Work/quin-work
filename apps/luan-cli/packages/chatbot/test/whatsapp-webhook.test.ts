import assert from "node:assert/strict";
import test from "node:test";
import { createWhatsAppWebhookHandler } from "../src/whatsapp/webhook.js";
import { computeWhatsAppSignature } from "../src/whatsapp/client.js";
import type { WhatsAppWebhookValue } from "../src/whatsapp/callback-server.js";

/**
 * WhatsApp webhook 纯处理器（FR-16.10）：本地监听与自托管 server 共用这一份判据，
 * 这里把四元组直接喂给处理器，钉住握手、验签、解析与应答状态码。
 */

const APP_SECRET = "test-secret";
const VERIFY_TOKEN = "token-1";

function createHarness() {
  const received: WhatsAppWebhookValue[] = [];
  const handler = createWhatsAppWebhookHandler({
    config: { appSecret: APP_SECRET, verifyToken: VERIFY_TOKEN },
    onMessage: (value) => received.push(value),
  });
  return { handler, received };
}

const bodyOf = (from: string, text: string): string =>
  JSON.stringify({
    entry: [
      {
        changes: [
          {
            value: {
              contacts: [{ profile: { name: "小王" }, wa_id: from }],
              messages: [{ from, id: "wamid.1", text: { body: text }, type: "text" }],
            },
          },
        ],
      },
    ],
  });

test("GET 握手：verify_token 一致时原样返回 challenge；不符回 403", () => {
  const { handler, received } = createHarness();
  const ok = handler.handle({
    headers: {},
    method: "GET",
    rawBody: "",
    url: "/luan-bot/webhooks/whatsapp?hub.challenge=CHALLENGE_123&hub.mode=subscribe&hub.verify_token=token-1",
  });
  assert.deepEqual(ok, {
    body: "CHALLENGE_123",
    headers: { "content-type": "text/plain" },
    status: 200,
  });
  assert.equal(received.length, 0);

  const rejected = handler.handle({
    headers: {},
    method: "GET",
    rawBody: "",
    url: "/luan-bot/webhooks/whatsapp?hub.challenge=x&hub.mode=subscribe&hub.verify_token=wrong",
  });
  assert.equal(rejected.status, 403);
});

test("POST：签名不符 401；签名相符交付消息并立即 200", () => {
  const { handler, received } = createHarness();
  const body = bodyOf("8613800000001", "帮我跑一下构建");

  const tampered = handler.handle({
    headers: { "x-hub-signature-256": computeWhatsAppSignature(`${body} `, APP_SECRET) },
    method: "POST",
    rawBody: body,
    url: "/luan-bot/webhooks/whatsapp",
  });
  assert.equal(tampered.status, 401);
  assert.equal(received.length, 0);

  const ok = handler.handle({
    headers: { "x-hub-signature-256": computeWhatsAppSignature(body, APP_SECRET) },
    method: "POST",
    rawBody: body,
    url: "/luan-bot/webhooks/whatsapp",
  });
  assert.equal(ok.status, 200);
  assert.equal(received.length, 1);
  assert.equal(received[0]?.messages?.[0]?.text?.body, "帮我跑一下构建");
});

test("POST：非 JSON body 回 400；其它方法回 405", () => {
  const { handler } = createHarness();
  const badJson = handler.handle({
    headers: { "x-hub-signature-256": computeWhatsAppSignature("not-json", APP_SECRET) },
    method: "POST",
    rawBody: "not-json",
    url: "/luan-bot/webhooks/whatsapp",
  });
  assert.equal(badJson.status, 400);

  const methodNotAllowed = handler.handle({
    headers: {},
    method: "PUT",
    rawBody: "",
    url: "/luan-bot/webhooks/whatsapp",
  });
  assert.equal(methodNotAllowed.status, 405);
});
