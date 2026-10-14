import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import type { Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  WEB_PUSH_NOTIFY_PATH,
  WEB_PUSH_PUBLIC_KEY_PATH,
  WEB_PUSH_SUBSCRIPTIONS_PATH,
  webPushNotifySchema,
  webPushSubscriptionSchema,
} from "@luan/shared";
import { isTokenProtectedPath } from "@luan/services";
// 数据目录必须用 `setDataBaseDir` 而不是设 `LUAN_DATA_BASE_DIR`：`paths.ts` 在**模块加载时**
// 就把环境变量读进常量了，测试里再改 env 完全无效——那会让"看起来隔离"的测试把文件写到
// 用户真实的家目录（本仓库踩过：测试往 `~/.luan/v2/` 写了 web-push-*.json）。
import { setDataBaseDir } from "@luan/services/node";
import { createHttpServer } from "../src/http.js";

/**
 * 推送端点的线路契约（PRD-Luan-Work.md FR-8 的推送部分）。
 *
 * 走**真实 HTTP 服务器**而不是 `app.request`：这些断言的另一半价值在于"这些端点确实挂在
 * `/api/*` 后面"——也就是**鉴权覆盖**。`/api/*` 的令牌中间件装在 `createHttpServer` 里，
 * 用进程内直调路由会把这条假设跳过。
 *
 * 需要钉的四件事：
 *   ① 公钥端点给的是能用 `applicationServerKey` 的 base64url 未压缩点，且**重启后不变**；
 *   ② 登记会真的落盘（数据目录下出现订阅文件）；
 *   ③ 畸形请求体是 400 而不是 500，且**不会写坏**已有订阅；
 *   ④ 端点确实在令牌保护范围内（`isTokenProtectedPath`），没令牌时 401。
 */

const SUBSCRIPTION = {
  endpoint: "https://push.example.net/send/abc",
  keys: { auth: "YXV0aC1rZXk", p256dh: "cDI1NmRoLWtleQ" },
};

interface Running {
  readonly base: string;
  readonly dataDir: string;
  close(): Promise<void>;
  /** 关服务器但保留数据目录（给"重启"类用例）。 */
  closeKeepingData(): Promise<void>;
}

async function withServer(input: {
  readonly auth: boolean;
  /** 复用已有数据目录（"重启后读同一份状态"）；缺省新建临时目录。 */
  readonly dataDir?: string | undefined;
  readonly env?: Record<string, string | undefined>;
}): Promise<Running> {
  const dataDir = input.dataDir ?? mkdtempSync(join(tmpdir(), "luan-push-"));
  const saved = new Map<string, string | undefined>();
  for (const [key, value] of Object.entries(input.env ?? {})) {
    saved.set(key, process.env[key]);
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  // 真实生效的开关：把数据根目录换到临时目录（关服务时还原）。
  setDataBaseDir(dataDir);

  const server = createHttpServer(
    {} as never,
    0,
    input.auth ? { authRequired: true, authToken: "push-test-token" } : { authRequired: false },
  ) as Server;
  if (!server.listening) await once(server, "listening");
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;

  const restoreEnv = (): void => {
    setDataBaseDir(null);
    for (const [key, value] of saved) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  };
  const stopServer = (): Promise<void> =>
    new Promise<void>((resolve) => {
      server.close(() => resolve());
    });

  return {
    base: `http://127.0.0.1:${port}`,
    dataDir,
    async close() {
      await stopServer();
      restoreEnv();
      rmSync(dataDir, { force: true, recursive: true });
    },
    /** 只关服务器、**保留数据目录**：给"重启后读同一份状态"的用例。 */
    async closeKeepingData() {
      await stopServer();
      restoreEnv();
    },
  };
}

/** 在指定数据目录上起服务（不负责清理该目录——由调用方决定何时删）。 */
async function withServerAt(dataDir: string, input: { readonly auth: boolean }): Promise<Running> {
  const running = await withServer({ auth: input.auth, dataDir });
  return running;
}

const OPEN_SERVER = { auth: false } as const;

test("公钥端点：给出可用的 base64url 未压缩点，且重复调用稳定（重启不变）", async () => {
  const running = await withServer(OPEN_SERVER);
  try {
    const first = await fetch(`${running.base}${WEB_PUSH_PUBLIC_KEY_PATH}`);
    assert.equal(first.status, 200);
    const body = (await first.json()) as { publicKey: string };
    assert.match(body.publicKey, /^[A-Za-z0-9_-]+$/u, "必须是 base64url");
    const decoded = Buffer.from(body.publicKey.replace(/-/gu, "+").replace(/_/gu, "/"), "base64");
    assert.equal(decoded.length, 65, "未压缩点 65 字节");
    assert.equal(decoded[0], 0x04);

    const second = await fetch(`${running.base}${WEB_PUSH_PUBLIC_KEY_PATH}`);
    assert.deepEqual(await second.json(), body, "同一进程内两次调用必须一致");
    // 落盘了才算"重启不变"（用第二次启动读同一个数据目录来验）。
  } finally {
    await running.close();
  }
});

test("公钥：同一数据目录重新起服务仍拿到同一把（否则已登记的订阅全部失效）", async () => {
  const first = await withServer(OPEN_SERVER);
  const firstBody = (await (await fetch(`${first.base}${WEB_PUSH_PUBLIC_KEY_PATH}`)).json()) as {
    publicKey: string;
  };
  const dataDir = first.dataDir;
  // 只关服务器、保留数据目录：模拟"重启后仍用同一份状态"。
  await first.closeKeepingData();
  const second = await withServerAt(dataDir, OPEN_SERVER);
  try {
    const secondBody = (await (
      await fetch(`${second.base}${WEB_PUSH_PUBLIC_KEY_PATH}`)
    ).json()) as { publicKey: string };
    assert.deepEqual(secondBody, firstBody, "公钥必须持久化：换进程也要一致");
  } finally {
    await second.close();
  }
});

test("登记：合法请求 204 并落盘；畸形请求 400 且不破坏已有订阅", async () => {
  const running = await withServer(OPEN_SERVER);
  try {
    const registered = await fetch(`${running.base}${WEB_PUSH_SUBSCRIPTIONS_PATH}`, {
      body: JSON.stringify(SUBSCRIPTION),
      headers: { "content-type": "application/json" },
      method: "POST",
    });
    assert.equal(registered.status, 204);

    const file = join(running.dataDir, ".luan", "v2", "web-push-subscriptions.json");
    const persisted = JSON.parse(readFileSync(file, "utf8")) as { subscriptions: unknown[] };
    assert.equal(persisted.subscriptions.length, 1, "登记必须真的落盘");

    // http 的 endpoint 不是合法推送地址（RFC 8030 §5 要求 HTTPS）：必须 400。
    const rejected = await fetch(`${running.base}${WEB_PUSH_SUBSCRIPTIONS_PATH}`, {
      body: JSON.stringify({ ...SUBSCRIPTION, endpoint: "http://push.example.net/send/abc" }),
      headers: { "content-type": "application/json" },
      method: "POST",
    });
    assert.equal(rejected.status, 400);
    assert.match(((await rejected.json()) as { error: string }).error, /https/u);

    // 完全不是 JSON：也要 400，而不是 500。
    const garbage = await fetch(`${running.base}${WEB_PUSH_SUBSCRIPTIONS_PATH}`, {
      body: "{ 不是 JSON",
      headers: { "content-type": "application/json" },
      method: "POST",
    });
    assert.equal(garbage.status, 400);

    const after = JSON.parse(readFileSync(file, "utf8")) as { subscriptions: unknown[] };
    assert.equal(after.subscriptions.length, 1, "被拒的请求不该破坏已有订阅");
  } finally {
    await running.close();
  }
});

test("注销：幂等（不存在也 204），且真的从存储里删掉", async () => {
  const running = await withServer(OPEN_SERVER);
  try {
    await fetch(`${running.base}${WEB_PUSH_SUBSCRIPTIONS_PATH}`, {
      body: JSON.stringify(SUBSCRIPTION),
      headers: { "content-type": "application/json" },
      method: "POST",
    });
    const removed = await fetch(`${running.base}${WEB_PUSH_SUBSCRIPTIONS_PATH}`, {
      body: JSON.stringify({ endpoint: SUBSCRIPTION.endpoint }),
      headers: { "content-type": "application/json" },
      method: "DELETE",
    });
    assert.equal(removed.status, 204);

    const again = await fetch(`${running.base}${WEB_PUSH_SUBSCRIPTIONS_PATH}`, {
      body: JSON.stringify({ endpoint: SUBSCRIPTION.endpoint }),
      headers: { "content-type": "application/json" },
      method: "DELETE",
    });
    assert.equal(again.status, 204, "重复注销不该报错（用户点了两次关闭通知）");

    const file = join(running.dataDir, ".luan", "v2", "web-push-subscriptions.json");
    const persisted = JSON.parse(readFileSync(file, "utf8")) as { subscriptions: unknown[] };
    assert.deepEqual(persisted.subscriptions, []);
  } finally {
    await running.close();
  }
});

test("这些端点确实在 `/api/*` 的令牌保护范围内（否则就是未鉴权的写入口）", () => {
  assert.equal(isTokenProtectedPath(WEB_PUSH_SUBSCRIPTIONS_PATH), true);
  assert.equal(isTokenProtectedPath(WEB_PUSH_PUBLIC_KEY_PATH), true);
});

test("鉴权开启时：没有令牌访问推送端点必须 401，带令牌才通", async () => {
  const running = await withServer({ auth: true });
  try {
    const unauthorized = await fetch(`${running.base}${WEB_PUSH_PUBLIC_KEY_PATH}`);
    assert.equal(unauthorized.status, 401, "推送端点不能是未鉴权的写入口");

    const unauthorizedWrite = await fetch(`${running.base}${WEB_PUSH_SUBSCRIPTIONS_PATH}`, {
      body: JSON.stringify(SUBSCRIPTION),
      headers: { "content-type": "application/json" },
      method: "POST",
    });
    assert.equal(unauthorizedWrite.status, 401);

    // `/api/*` 的凭据口径是 `?token=` / cookie（**不认** Authorization: Bearer；
    // 那是分享写端点专有的传送方式，见 sharedToken.ts）。这里按真实客户端口径带令牌。
    const authorized = await fetch(
      `${running.base}${WEB_PUSH_PUBLIC_KEY_PATH}?token=push-test-token`,
    );
    assert.equal(authorized.status, 200, "带令牌应当可达");
  } finally {
    await running.close();
  }
});

test("数据合同：shared 的 schema 拒绝 http endpoint 与空 keys", () => {
  assert.equal(webPushSubscriptionSchema.safeParse(SUBSCRIPTION).success, true);
  assert.equal(
    webPushSubscriptionSchema.safeParse({ ...SUBSCRIPTION, endpoint: "http://x/y" }).success,
    false,
  );
  assert.equal(
    webPushSubscriptionSchema.safeParse({ ...SUBSCRIPTION, keys: { auth: "", p256dh: "x" } }).success,
    false,
  );
  assert.equal(
    webPushSubscriptionSchema.safeParse({ ...SUBSCRIPTION, extra: 1 }).success,
    false,
    "多余字段应当被拒（strict），避免把不认识的东西写进存储",
  );
});

test("扇出：没有订阅时返回全零统计（不是报错，也不是沉默）", async () => {
  const running = await withServer(OPEN_SERVER);
  try {
    const response = await fetch(`${running.base}${WEB_PUSH_NOTIFY_PATH}`, {
      body: JSON.stringify({ body: "任务已结束", title: "Luan Work" }),
      headers: { "content-type": "application/json" },
      method: "POST",
    });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      delivered: 0,
      droppedExpired: 0,
      failed: 0,
      skippedExpired: 0,
    });
  } finally {
    await running.close();
  }
});

test("扇出：请求体不合法时 400（宁可拒掉，也不发一条没有标题的通知）", async () => {
  const running = await withServer(OPEN_SERVER);
  try {
    for (const body of [{ title: "Luan Work" }, { body: "x" }, { body: "x", extra: 1, title: "t" }]) {
      const response = await fetch(`${running.base}${WEB_PUSH_NOTIFY_PATH}`, {
        body: JSON.stringify(body),
        headers: { "content-type": "application/json" },
        method: "POST",
      });
      assert.equal(response.status, 400, `应当拒绝：${JSON.stringify(body)}`);
    }
  } finally {
    await running.close();
  }
});

test("扇出端点同样在令牌保护范围内", () => {
  assert.equal(isTokenProtectedPath(WEB_PUSH_NOTIFY_PATH), true, "扇出是写操作，不能匿名可达");
});

test("数据合同：无标题/无正文的通知请求被 schema 拒", () => {
  assert.equal(webPushNotifySchema.safeParse({ body: "x", title: "t" }).success, true);
  assert.equal(webPushNotifySchema.safeParse({ title: "t" }).success, false);
  assert.equal(webPushNotifySchema.safeParse({ body: "", title: "t" }).success, false, "空正文等于空通知");
});
