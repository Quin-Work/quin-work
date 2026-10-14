import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { FORWARDED_FOR_HEADER, createAuthThrottle } from "@luan/services";
import { resolveServerAdminCredential } from "../src/server-core/adminCredential.js";
import { createCoreHttpServer, type CoreAuthEvent } from "../src/server-core/http.js";

/**
 * 限流键的来源归属（PRD-Luan-Work.md FR-4.5，P0）。
 *
 * 这是 FR-4.5 的**收益点**：反代后 socket 对端地址是代理的地址，如果不做信任边界解析，
 * 所有客户端会落到同一个限流键上——「按来源限流」变成「全局限流」，
 * 一个攻击者就能把所有人挡在门外。
 *
 * 反过来，如果无条件采信 `X-Forwarded-For`，攻击者塞一个头就能给自己换个身份，
 * 限流形同虚设。两个方向都要钉住。
 */

async function withTempConfigDir<T>(run: (configDir: string) => Promise<T>): Promise<T> {
  const configDir = await mkdtemp(join(tmpdir(), "luan-proxy-throttle-"));
  try {
    return await run(configDir);
  } finally {
    await rm(configDir, { force: true, recursive: true });
  }
}


async function startServer(options: Record<string, unknown>): Promise<{
  base: string;
  close: () => Promise<void>;
}> {
  const server = await createCoreHttpServer({} as never, options as never);
  return { base: `http://127.0.0.1:${server.port}`, close: server.close };
}

test("未声明信任时忽略 X-Forwarded-For：伪造头不能换来源", async () => {
  await withTempConfigDir(async (configDir) => {
    const credential = await resolveServerAdminCredential({ configDir, env: {} });
    const events: CoreAuthEvent[] = [];
    const running = await startServer({
      adminCredential: credential,
      host: "0.0.0.0",
      onAuthEvent: (event: CoreAuthEvent) => events.push(event),
    });

    try {
      await fetch(`${running.base}/api/server-info`, {
        headers: { [FORWARDED_FOR_HEADER]: "1.2.3.4" },
      });
      assert.equal(events.length, 1);
      assert.match(
        events[0]?.source ?? "",
        /127\.0\.0\.1|::1|::ffff:127\.0\.0\.1/,
        "未声明信任时必须用 socket 对端地址，伪造的 XFF 完全不被采信",
      );
      assert.equal(events[0]?.source.includes("1.2.3.4"), false);
    } finally {
      await running.close();
    }
  });
});

test("声明信任后采信 X-Forwarded-For：不同客户端得到不同的限流键", async () => {
  await withTempConfigDir(async (configDir) => {
    const credential = await resolveServerAdminCredential({ configDir, env: {} });
    const events: CoreAuthEvent[] = [];
    const running = await startServer({
      adminCredential: credential,
      host: "0.0.0.0",
      trustedProxy: { trustedProxies: ["127.0.0.1", "::1", "::ffff:127.0.0.1"] },
      onAuthEvent: (event: CoreAuthEvent) => events.push(event),
    });

    try {
      // 测试从回环发起，所以回环地址必须在信任列表里——这正是反代身后的情形。
      for (const client of ["203.0.113.7", "203.0.113.8"]) {
        await fetch(`${running.base}/api/server-info`, {
          headers: { [FORWARDED_FOR_HEADER]: client },
        });
      }
      assert.deepEqual(
        events.map((event) => event.source),
        ["203.0.113.7", "203.0.113.8"],
        "信任成立时，两个客户端必须得到不同的来源，否则限流退化成全局",
      );
    } finally {
      await running.close();
    }
  });
});

test("声明信任但客户端伪造前缀：仍只取最靠近的那一跳", async () => {
  await withTempConfigDir(async (configDir) => {
    const credential = await resolveServerAdminCredential({ configDir, env: {} });
    const events: CoreAuthEvent[] = [];
    const running = await startServer({
      adminCredential: credential,
      host: "0.0.0.0",
      trustedProxy: { trustedHops: 1 },
      onAuthEvent: (event: CoreAuthEvent) => events.push(event),
    });

    try {
      await fetch(`${running.base}/api/server-info`, {
        // 客户端自己塞了 9.9.9.9；一跳信任下不该被采信。
        headers: { [FORWARDED_FOR_HEADER]: "9.9.9.9, 203.0.113.7" },
      });
      assert.equal(events[0]?.source, "203.0.113.7");
    } finally {
      await running.close();
    }
  });
});

test("限流按解析后的来源计数：不同客户端互不影响，同一客户端累计", async () => {
  await withTempConfigDir(async (configDir) => {
    const credential = await resolveServerAdminCredential({ configDir, env: {} });
    const server = await createCoreHttpServer({} as never, {
      adminCredential: credential,
      authThrottle: createAuthThrottle({ baseCooldownMs: 60_000, maxConsecutiveFailures: 2, maxCooldownMs: 60_000 }),
      host: "0.0.0.0",
      trustedProxy: { trustedProxies: ["127.0.0.1", "::1", "::ffff:127.0.0.1"] },
    } as never);
    const base = `http://127.0.0.1:${server.port}`;
    const headersFor = (client: string) => ({ [FORWARDED_FOR_HEADER]: client });

    try {
      // 客户端 A 连续失败两次 → 进入冷却。
      assert.equal((await fetch(`${base}/api/server-info`, { headers: headersFor("203.0.113.7") })).status, 401);
      assert.equal((await fetch(`${base}/api/server-info`, { headers: headersFor("203.0.113.7") })).status, 401);
      assert.equal(
        (await fetch(`${base}/api/server-info`, { headers: headersFor("203.0.113.7") })).status,
        429,
        "同一客户端必须累计到冷却",
      );

      // 客户端 B 不受 A 的影响——这正是按来源限流与全局限流的区别。
      assert.equal((await fetch(`${base}/api/server-info`, { headers: headersFor("203.0.113.8") })).status, 401);
    } finally {
      await server.close();
    }
  });
});
