import assert from "node:assert/strict";
import { once } from "node:events";
import type { Server } from "node:http";
import test from "node:test";
import { createHttpServer } from "../src/http.js";

/**
 * 服务端鉴权契约测试（PRD-Quin-Work.md FR-4.13，P0）。
 *
 * 为什么这层必须测：`/api/server-info` 的 `authRequired` 是**客户端行为的前置输入**——
 * 它为 true 时客户端才会索要凭据。如果它和 middleware 是否真的装上分叉，故障是
 * 双重静默的：用户以为自己受保护，服务端实际放行一切。
 *
 * 历史 bug（PRD 1016 行点名）：`http.ts` 读 `QUIN_SERVER_TOKEN` 决定是否宣称需要鉴权，
 * 而真正的闸门 `entry-http.ts` 读 `QUIN_SERVER_AUTH_TOKEN`。
 *
 * 这里的断言全部针对**两个方向的一致性**，而不只是「某个变量生效」。
 */

const TOKEN_ENV = "QUIN_SERVER_AUTH_TOKEN";
/** 已废弃的旧名。保留断言是为了防止它被重新引入。 */
const LEGACY_TOKEN_ENV = "QUIN_SERVER_TOKEN";

interface RunningServer {
  base: string;
  close: () => Promise<void>;
}

async function withEnv<T>(
  env: Record<string, string | undefined>,
  run: () => Promise<T>,
): Promise<T> {
  const saved = new Map<string, string | undefined>();
  for (const [key, value] of Object.entries(env)) {
    saved.set(key, process.env[key]);
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }

  try {
    return await run();
  } finally {
    for (const [key, value] of saved) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
}

async function startServer(options: Record<string, unknown> = {}): Promise<RunningServer> {
  // services 只在路由处理函数内部被解引用，构造期不触碰，所以这里只需占位。
  const server = createHttpServer({} as never, 0, options as never) as Server;
  if (!server.listening) {
    await once(server, "listening");
  }
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;
  return {
    base: `http://127.0.0.1:${port}`,
    close: () =>
      new Promise<void>((resolve) => {
        server.close(() => resolve());
      }),
  };
}

async function serverInfo(base: string, query = ""): Promise<{ status: number; body: unknown }> {
  const response = await fetch(`${base}/api/server-info${query}`);
  return { status: response.status, body: await response.json() };
}

// -----------------------------------------------
// 单一凭据来源
// -----------------------------------------------

test("凭据环境变量只有一个名字：设了它就既宣称需要鉴权、也真的拦住", async () => {
  await withEnv({ [TOKEN_ENV]: "s3cret", [LEGACY_TOKEN_ENV]: undefined }, async () => {
    const running = await startServer();
    try {
      const anonymous = await serverInfo(running.base);
      assert.equal(anonymous.status, 401, "无凭据访问 /api/* 必须被拦下");

      const authorized = await serverInfo(running.base, "?token=s3cret");
      assert.equal(authorized.status, 200);
      assert.equal(
        (authorized.body as { authRequired?: boolean }).authRequired,
        true,
        "宣称需要鉴权，且确实在鉴权——两者必须一致",
      );
    } finally {
      await running.close();
    }
  });
});

test("已废弃的旧名字不再有任何作用", async () => {
  await withEnv({ [TOKEN_ENV]: undefined, [LEGACY_TOKEN_ENV]: "s3cret" }, async () => {
    const running = await startServer();
    try {
      const info = await serverInfo(running.base);
      assert.equal(info.status, 200, "旧名字不应安装鉴权 middleware");
      assert.equal(
        (info.body as { authRequired?: boolean }).authRequired,
        false,
        "旧名字也不应让服务端宣称需要鉴权",
      );
    } finally {
      await running.close();
    }
  });
});

test("未配置任何凭据时是可访问的本地服务，且如实宣称无需鉴权", async () => {
  await withEnv({ [TOKEN_ENV]: undefined, [LEGACY_TOKEN_ENV]: undefined }, async () => {
    const running = await startServer();
    try {
      const info = await serverInfo(running.base);
      assert.equal(info.status, 200);
      assert.equal((info.body as { authRequired?: boolean }).authRequired, false);
    } finally {
      await running.close();
    }
  });
});

test("显式 authRequired:false 时，即便解析得出凭据也不得鉴权（另一方向的一致性）", async () => {
  await withEnv({ [TOKEN_ENV]: "s3cret" }, async () => {
    const running = await startServer({ authRequired: false });
    try {
      const info = await serverInfo(running.base);
      assert.equal(info.status, 200, "宣称无需鉴权就不能偷偷要求凭据");
      assert.equal((info.body as { authRequired?: boolean }).authRequired, false);
    } finally {
      await running.close();
    }
  });
});

// -----------------------------------------------
// fail-closed
// -----------------------------------------------

test("要求鉴权却没有凭据：启动即失败，并给出可操作的指引", async () => {
  await withEnv({ [TOKEN_ENV]: undefined, [LEGACY_TOKEN_ENV]: undefined }, async () => {
    assert.throws(
      () => createHttpServer({} as never, 0, { authRequired: true }),
      (error: Error) => {
        assert.match(error.message, /auth is required but no credential/i);
        assert.match(error.message, new RegExp(TOKEN_ENV), "必须点名该设哪个环境变量");
        assert.match(error.message, /authRequired: false/, "必须给出本地服务的退路");
        return true;
      },
    );
  });
});

// -----------------------------------------------
// 凭据传递方式
// -----------------------------------------------

test("凭据可经 query 传入并落成 cookie，后续请求无需再带 query", async () => {
  await withEnv({ [TOKEN_ENV]: "s3cret" }, async () => {
    const running = await startServer();
    try {
      const response = await fetch(`${running.base}/api/server-info?token=s3cret`);
      assert.equal(response.status, 200);

      const setCookie = response.headers.get("set-cookie");
      assert.ok(setCookie, "首次凭据校验通过后必须下发 cookie");
      assert.match(setCookie, /quin_lite_token=/);
      assert.match(setCookie, /HttpOnly/);

      const cookie = setCookie.split(";")[0] ?? "";
      const replayed = await fetch(`${running.base}/api/server-info`, { headers: { cookie } });
      assert.equal(replayed.status, 200, "带 cookie 重放必须通过");
    } finally {
      await running.close();
    }
  });
});

test("错误凭据被拒绝，且不得下发可用 cookie", async () => {
  await withEnv({ [TOKEN_ENV]: "s3cret" }, async () => {
    const running = await startServer();
    try {
      const response = await fetch(`${running.base}/api/server-info?token=wrong`);
      assert.equal(response.status, 401);
      assert.equal(response.headers.get("set-cookie"), null, "凭据错误时不应下发 cookie");
    } finally {
      await running.close();
    }
  });
});

test("受保护范围是 /api/* 与 /ws/*，静态资源不在此列", async () => {
  await withEnv({ [TOKEN_ENV]: "s3cret" }, async () => {
    const running = await startServer();
    try {
      for (const pathname of ["/api/server-info", "/api/rpc-host-capability"]) {
        const response = await fetch(`${running.base}${pathname}`);
        assert.equal(response.status, 401, `${pathname} 必须受保护`);
      }

      // 未注册的非 /api 路径落到 404 而不是 401 —— 说明鉴权只作用于受保护前缀，
      // 静态 SPA 回退才能在开启鉴权时依然可用。
      const staticish = await fetch(`${running.base}/some-static-asset.js`);
      assert.equal(staticish.status, 404);
    } finally {
      await running.close();
    }
  });
});
