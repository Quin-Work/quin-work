import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  SERVER_ADMIN_CREDENTIAL_FILE_NAME,
  SERVER_ADMIN_TOKEN_FILE_NAME,
  hashServerAdminToken,
  resolveServerAdminCredential,
  rotateServerAdminCredential,
} from "../src/server-core/adminCredential.js";
import {
  DEFAULT_MAX_CONSECUTIVE_FAILURES,
  DEFAULT_MAX_TRACKED_SOURCES,
  createAuthThrottle,
} from "@quin/services";
import { createCoreHttpServer, type CoreAuthEvent } from "../src/server-core/http.js";

/**
 * 凭据卫生契约（PRD-Quin-Work.md FR-4.6，P0）：哈希存储 / 可轮换 / 限流 / 审计。
 *
 * 「哈希存储」在 FR-4.1 已经落地并测过；这里补的是另外三项。
 *
 * 为什么限流必须测：FR-4.1 打开非回环监听后，凭据校验点成了网络上唯一可反复尝试的入口。
 * 限流写错的两种典型故障都是静默的——阈值算错导致**永不生效**（等于没有），
 * 或成功不清零导致**运维自己被永久挡在门外**。
 */

async function withTempConfigDir<T>(run: (configDir: string) => Promise<T>): Promise<T> {
  const configDir = await mkdtemp(join(tmpdir(), "quin-cred-hygiene-"));
  try {
    return await run(configDir);
  } finally {
    await rm(configDir, { force: true, recursive: true });
  }
}

const readTokenFile = async (configDir: string): Promise<string> =>
  (await readFile(join(configDir, SERVER_ADMIN_TOKEN_FILE_NAME), "utf8")).trim();

// -----------------------------------------------
// 限流
// -----------------------------------------------

test("限流：阈值内不惩罚，达到阈值才进入冷却", () => {
  let now = 0;
  const throttle = createAuthThrottle({ maxConsecutiveFailures: 3, now: () => now });

  assert.equal(throttle.retryAfterMs("a"), 0, "没有失败记录时不应冷却");
  for (let attempt = 1; attempt < 3; attempt += 1) {
    throttle.recordFailure("a");
    // 正常打错一两次不该被延迟——否则运维会在没有任何提示的情况下被挡住。
    assert.equal(throttle.retryAfterMs("a"), 0, `第 ${attempt} 次失败不应触发冷却`);
  }

  throttle.recordFailure("a");
  const first = throttle.retryAfterMs("a");
  assert.ok(first > 0, "第 3 次失败必须开始冷却");
});

test("限流：退避按失败次数指数增长并有上限", () => {
  let now = 0;
  const throttle = createAuthThrottle({
    baseCooldownMs: 1_000,
    maxCooldownMs: 8_000,
    maxConsecutiveFailures: 1,
    now: () => now,
  });

  const cooldowns: number[] = [];
  for (let i = 0; i < 6; i += 1) {
    throttle.recordFailure("a");
    cooldowns.push(throttle.retryAfterMs("a"));
  }

  assert.deepEqual(cooldowns, [1_000, 2_000, 4_000, 8_000, 8_000, 8_000], "退避必须封顶");
});

test("限流：冷却期内不得把剩余时间重新拉长（不因等待而自我延长）", () => {
  let now = 10_000;
  const throttle = createAuthThrottle({
    baseCooldownMs: 5_000,
    maxCooldownMs: 60_000,
    maxConsecutiveFailures: 1,
    now: () => now,
  });

  throttle.recordFailure("a");
  const before = throttle.retryAfterMs("a");
  now += 1_000;
  const stillBefore = throttle.retryAfterMs("a");
  assert.equal(throttle.retryAfterMs("a"), stillBefore);
  assert.ok(
    throttle.retryAfterMs("a") < before,
    "只读查询不得重置计时，否则持续探测就能把自己永久锁住",
  );

  now += 10_000;
  assert.equal(throttle.retryAfterMs("a"), 0, "冷却结束后必须自动放行");
});

test("限流：一次成功立即清零，且只影响该来源", () => {
  const throttle = createAuthThrottle({ baseCooldownMs: 30_000, maxConsecutiveFailures: 2 });

  throttle.recordFailure("a");
  throttle.recordFailure("a");
  throttle.recordFailure("b");
  assert.ok(throttle.retryAfterMs("a") > 0);
  assert.equal(throttle.retryAfterMs("b"), 0);

  throttle.recordSuccess("a");
  assert.equal(throttle.retryAfterMs("a"), 0, "成功必须清零，否则运维会被自己的历史失败挡住");
  assert.ok(throttle.retryAfterMs("b") === 0, "清零一个来源不得影响另一个");
});

test("限流：跟踪的来源数量有上限，海量来源不会吃满内存", () => {
  const throttle = createAuthThrottle({ maxTrackedSources: 4, maxConsecutiveFailures: 1, baseCooldownMs: 60_000 });
  for (let i = 0; i < 20; i += 1) {
    throttle.recordFailure(`source-${i}`);
  }

  // 最早的来源被淘汰后不再有记录；最近的仍处于冷却。断言的是「有界」而非具体淘汰顺序。
  assert.equal(throttle.retryAfterMs("source-0"), 0, "最早的来源应已被淘汰");
  assert.ok(throttle.retryAfterMs("source-19") > 0, "最近的来源仍应被跟踪");
  assert.ok(DEFAULT_MAX_TRACKED_SOURCES >= 100, "默认上限不应小到影响正常使用");
});

test("限流：默认阈值足够宽容，不会因几次手误挡住运维", () => {
  const throttle = createAuthThrottle();
  for (let i = 0; i < DEFAULT_MAX_CONSECUTIVE_FAILURES - 1; i += 1) {
    throttle.recordFailure("ops");
  }
  assert.equal(throttle.retryAfterMs("ops"), 0);
});

// -----------------------------------------------
// 轮换
// -----------------------------------------------

test("轮换：新凭据立即生效，旧凭据立即失效，且不保留过渡窗口", async () => {
  await withTempConfigDir(async (configDir) => {
    const before = await resolveServerAdminCredential({ configDir, env: {} });
    const oldToken = await readTokenFile(configDir);
    assert.equal(before.verify(oldToken), true);

    const rotated = await rotateServerAdminCredential({ configDir });
    assert.equal(rotated.replacedExisting, true, "已存在凭据时必须如实报告这是替换");

    const newToken = await readTokenFile(configDir);
    assert.notEqual(newToken, oldToken, "轮换必须产生不同的凭据");

    const after = await resolveServerAdminCredential({ configDir, env: {} });
    assert.equal(after.verify(newToken), true);
    assert.equal(
      after.verify(oldToken),
      false,
      "旧凭据必须立刻失效——双凭据并存会延长泄露面的存活时间",
    );
    assert.equal(after.generatedTokenFilePath, undefined, "轮换后重启不应再报「新生成」");
  });
});

test("轮换：首次执行时如实报告此前不存在凭据", async () => {
  await withTempConfigDir(async (configDir) => {
    const rotated = await rotateServerAdminCredential({ configDir });
    assert.equal(rotated.replacedExisting, false);
    assert.equal(rotated.tokenFilePath, join(configDir, SERVER_ADMIN_TOKEN_FILE_NAME));
  });
});

test("轮换后记录仍只存哈希，明文只在一次性文件里", async () => {
  await withTempConfigDir(async (configDir) => {
    await rotateServerAdminCredential({ configDir });
    const token = await readTokenFile(configDir);
    const record = await readFile(join(configDir, SERVER_ADMIN_CREDENTIAL_FILE_NAME), "utf8");

    assert.equal(record.includes(token), false, "凭据记录里不得出现明文");
    assert.equal(record.includes(hashServerAdminToken(token)), true);
  });
});

test("轮换：记录损坏时拒绝覆盖，避免把不可恢复状态当成正常轮换", async () => {
  await withTempConfigDir(async (configDir) => {
    const path = join(configDir, SERVER_ADMIN_CREDENTIAL_FILE_NAME);
    await writeFile(path, "{ broken", "utf8");
    await assert.rejects(() => rotateServerAdminCredential({ configDir }), /not valid JSON/);
  });
});

test("轮换在类 Unix 上沿用 0600 权限", async (t) => {
  if (process.platform === "win32") {
    t.skip("Windows 不通过 POSIX mode 表达文件权限");
    return;
  }
  await withTempConfigDir(async (configDir) => {
    await rotateServerAdminCredential({ configDir });
    for (const name of [SERVER_ADMIN_CREDENTIAL_FILE_NAME, SERVER_ADMIN_TOKEN_FILE_NAME]) {
      assert.equal((await stat(join(configDir, name))).mode & 0o777, 0o600, `${name} 应为 0600`);
    }
  });
});

// -----------------------------------------------
// 限流接进实际闸门 + 审计事件
// -----------------------------------------------

test("闸门：连续失败达到阈值后返回 429 并带 Retry-After", async () => {
  await withTempConfigDir(async (configDir) => {
    const credential = await resolveServerAdminCredential({ configDir, env: {} });
    const token = await readTokenFile(configDir);
    const events: CoreAuthEvent[] = [];
    const server = await createCoreHttpServer({} as never, {
      host: "0.0.0.0",
      adminCredential: credential,
      authThrottle: createAuthThrottle({ baseCooldownMs: 30_000, maxCooldownMs: 30_000, maxConsecutiveFailures: 2 }),
      onAuthEvent: (event) => events.push(event),
    } as never);
    const base = `http://127.0.0.1:${server.port}`;

    try {
      assert.equal((await fetch(`${base}/api/server-info?token=bad`)).status, 401);
      assert.equal((await fetch(`${base}/api/server-info?token=bad`)).status, 401);

      const throttled = await fetch(`${base}/api/server-info?token=bad`);
      assert.equal(throttled.status, 429);
      const retryAfter = throttled.headers.get("retry-after");
      assert.ok(retryAfter && Number(retryAfter) >= 1, "必须给出 Retry-After 秒数");

      // 冷却期内即便凭据正确也拿不到服务——这正是限流的意义：
      // 不能让攻击者靠「多试几次总有一次对」把限流当摆设。
      assert.equal((await fetch(`${base}/api/server-info?token=${token}`)).status, 429);

      assert.deepEqual(
        events.map((event) => event.reason),
        ["rejected", "rejected", "rate_limited", "rate_limited"],
        "每次判定都必须留下可审计事件",
      );
      // 来源地址用于归属与限流键；测试从回环发起，所以必须是回环地址而不是空值。
      assert.ok(
        events.every((event) => /127\.0\.0\.1|::1|::ffff:127\.0\.0\.1/.test(event.source)),
        `来源地址必须可归属，实际：${JSON.stringify(events.map((event) => event.source))}`,
      );
      assert.ok(events.every((event) => event.pathname === "/api/server-info"));
      assert.ok(events.every((event) => Number.isFinite(event.at) && event.at > 0));
    } finally {
      await server.close();
    }
  });
});

test("闸门：一次成功清除失败计数，不会把正常运维锁死", async () => {
  await withTempConfigDir(async (configDir) => {
    const credential = await resolveServerAdminCredential({ configDir, env: {} });
    const token = await readTokenFile(configDir);
    const server = await createCoreHttpServer({} as never, {
      host: "0.0.0.0",
      adminCredential: credential,
      authThrottle: createAuthThrottle({ baseCooldownMs: 30_000, maxCooldownMs: 30_000, maxConsecutiveFailures: 2 }),
    } as never);
    const base = `http://127.0.0.1:${server.port}`;

    try {
      await fetch(`${base}/api/server-info?token=bad`);
      assert.equal((await fetch(`${base}/api/server-info?token=${token}`)).status, 200, "正确凭据应成功");
      // 失败计数已被清零：再错一次不应直接进入冷却。
      assert.equal((await fetch(`${base}/api/server-info?token=bad`)).status, 401);
    } finally {
      await server.close();
    }
  });
});
