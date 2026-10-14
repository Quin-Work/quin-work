import assert from "node:assert/strict";
import test from "node:test";
import { Hono } from "hono";
import { createDesktopAuthHandoffStore } from "../src/server-core/desktopAuthHandoff.js";
import {
  DESKTOP_AUTH_TOKEN_PATH,
  registerDesktopAuthRoutes,
} from "../src/server-core/desktopAuthRoutes.js";

/**
 * 桌面端交接码的交换端点（FR-4.15）。
 *
 * 这一层的价值全在"码不能用第二次、过期就是过期、伪造不泄露任何信息"：
 * 换到的是**可用的会话令牌**，判松了等于给任何人一个提权入口。
 */

function createApp(now: () => number, ttlMs = 120_000) {
  const handoff = createDesktopAuthHandoffStore({ now, ttlMs });
  const app = new Hono();
  registerDesktopAuthRoutes(app, { handoff });
  return { app, handoff };
}

async function exchange(app: Hono, body: unknown) {
  const response = await app.request(DESKTOP_AUTH_TOKEN_PATH, {
    body: JSON.stringify(body),
    headers: { "content-type": "application/json" },
    method: "POST",
  });
  return { body: (await response.json()) as Record<string, unknown>, status: response.status };
}

test("交换成功：拿到令牌、过期时间与用户，形状与口令登录一致", async () => {
  let clock = 1_000;
  const { app, handoff } = createApp(() => clock);
  const issued = handoff.issue({
    expiresAt: clock + 30 * 24 * 3600 * 1000,
    sessionToken: "session-token-1",
    user: { displayName: "Lin", role: "member", userId: "u1", username: "lin" },
  });

  const result = await exchange(app, { code: issued.code });
  assert.equal(result.status, 200);
  assert.equal(result.body["token"], "session-token-1");
  assert.deepEqual(result.body["user"], {
    displayName: "Lin",
    role: "member",
    userId: "u1",
    username: "lin",
  });
});

test("一次性：同一个码第二次交换必须失败", async () => {
  const { app, handoff } = createApp(() => 1_000);
  const issued = handoff.issue({
    expiresAt: 2_000,
    sessionToken: "t",
    user: { displayName: "", role: "member", userId: "u1", username: "lin" },
  });

  assert.equal((await exchange(app, { code: issued.code })).status, 200);
  assert.equal((await exchange(app, { code: issued.code })).status, 400);
});

test("过期即失效：TTL 到点后即使从没被用过也换不到", async () => {
  let clock = 1_000;
  const { app, handoff } = createApp(() => clock, 120_000);
  const issued = handoff.issue({
    expiresAt: 2_000,
    sessionToken: "t",
    user: { displayName: "", role: "member", userId: "u1", username: "lin" },
  });

  clock += 120_001;
  const result = await exchange(app, { code: issued.code });
  assert.equal(result.status, 400);
  assert.equal(result.body["token"], undefined);
});

test("缺码与伪造码：都是 400，且不回显任何内容（不区分过期/重放/伪造）", async () => {
  const { app } = createApp(() => 1_000);
  assert.equal((await exchange(app, {})).status, 400);
  assert.equal((await exchange(app, { code: "   " })).status, 400);
  assert.equal((await exchange(app, { code: 42 })).status, 400);

  const forged = await exchange(app, { code: "not-a-real-code" });
  assert.equal(forged.status, 400);
  assert.equal(forged.body["token"], undefined);
  assert.ok(!JSON.stringify(forged.body).includes("not-a-real-code"), "错误响应里不能回显码");
});
