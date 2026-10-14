import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { ControlRequestError } from "../src/ipc/controlError.js";
import { requestControl } from "../src/ipc/controlClient.js";
import { createControlServer } from "../src/ipc/controlServer.js";
import {
  CONTROL_TOKEN_ENV,
  controlTokenOptions,
  ensureControlToken,
  readControlToken,
} from "../src/runtime/controlToken.js";

/**
 * FR-4.12：控制通道的可选令牌。
 *
 * 为什么这条在 Windows 上尤其重要：unix 那一半靠 `chmod(endpoint, 0o600)` 限制 socket，
 * 而命名管道不支持 chmod（那次调用被 `.catch` 吞掉），Windows 上只剩创建者自身的默认 DACL。
 *
 * 关键不变量：**未配置令牌时行为与从前完全一致**——否则升级后旧客户端会连不上控制通道。
 */

async function withTempDir<T>(run: (dir: string) => Promise<T>): Promise<T> {
  const dir = await mkdtemp(join(tmpdir(), "luan-control-token-"));
  try {
    return await run(dir);
  } finally {
    await rm(dir, { force: true, recursive: true });
  }
}

/** Windows 用命名管道，unix 用 socket 文件：跟随 createControlServer 自身的判定。 */
function endpointFor(dir: string): string {
  return process.platform === "win32"
    ? `\\\\.\\pipe\\luan-control-token-test-${process.pid}-${Date.now()}`
    : join(dir, "control.sock");
}

test("未配置令牌：任何请求照常通过（升级不破坏旧客户端）", async () => {
  await withTempDir(async (dir) => {
    // 端点必须只算一次：命名管道名里带时间戳，算两次会得到两个不同的名字。
    const endpoint = endpointFor(dir);
    const server = await createControlServer(endpoint, async () => ({ pong: true }));
    try {
      const result = await requestControl(endpoint, { command: "ping" });
      assert.deepEqual(result, { pong: true });
    } finally {
      await server.close();
    }
  });
});

test("配置令牌：不带 token 被拒（unauthorized）", async () => {
  await withTempDir(async (dir) => {
    // 端点必须只算一次：命名管道名里带时间戳，算两次会得到两个不同的名字。
    const endpoint = endpointFor(dir);
    const server = await createControlServer(endpoint, async () => ({ pong: true }), {
      token: "expected-token",
    });
    try {
      await assert.rejects(
        () => requestControl(endpoint, { command: "ping" }),
        (error: unknown) =>
          error instanceof ControlRequestError && error.code === "unauthorized",
      );
    } finally {
      await server.close();
    }
  });
});

test("配置令牌：token 不对被拒，正确时通过", async () => {
  await withTempDir(async (dir) => {
    // 端点必须只算一次：命名管道名里带时间戳，算两次会得到两个不同的名字。
    const endpoint = endpointFor(dir);
    const server = await createControlServer(endpoint, async () => ({ pong: true }), {
      token: "expected-token",
    });
    try {
      await assert.rejects(
        () => requestControl(endpoint, { command: "ping" }, 10_000, { token: "wrong" }),
        (error: unknown) =>
          error instanceof ControlRequestError && error.code === "unauthorized",
      );
      const result = await requestControl(endpoint, { command: "ping" }, 10_000, {
        token: "expected-token",
      });
      assert.deepEqual(result, { pong: true });
    } finally {
      await server.close();
    }
  });
});

test("令牌文件：ensure 生成一次并复用；read 在缺失时返回 undefined", async () => {
  await withTempDir(async (dir) => {
    const tokenFile = join(dir, "run", "control.token");
    assert.equal(await readControlToken({ tokenFile, env: {} }), undefined);

    const created = await ensureControlToken({ tokenFile, env: {} });
    assert.ok(created && created.length >= 20, "应生成足够长的随机令牌");
    assert.equal(await readControlToken({ tokenFile, env: {} }), created);

    // 复用而不是重新生成：否则重启 Supervisor 会让在途客户端全部失效。
    assert.equal(await ensureControlToken({ tokenFile, env: {} }), created);
    assert.equal((await readFile(tokenFile, "utf8")).trim(), created);

    if (process.platform !== "win32") {
      const info = await stat(tokenFile);
      assert.equal(info.mode & 0o777, 0o600, "令牌文件必须只允许创建者读写");
    }
  });
});

test("环境变量优先于文件，且此时不落盘", async () => {
  await withTempDir(async (dir) => {
    const tokenFile = join(dir, "run", "control.token");
    const env = { [CONTROL_TOKEN_ENV]: "from-env" } as NodeJS.ProcessEnv;

    assert.equal(await readControlToken({ tokenFile, env }), "from-env");
    assert.equal(await ensureControlToken({ tokenFile, env }), "from-env");
    await assert.rejects(() => stat(tokenFile), "环境变量模式不应写文件");
  });
});

test("客户端便捷入口：未配置令牌时返回空 options", async () => {
  await withTempDir(async (dir) => {
    const tokenFile = join(dir, "run", "control.token");

    assert.deepEqual(await controlTokenOptions({ controlTokenFile: tokenFile }, {} as NodeJS.ProcessEnv), {});

    await ensureControlToken({ tokenFile, env: {} });
    const options = await controlTokenOptions({ controlTokenFile: tokenFile }, {} as NodeJS.ProcessEnv);
    assert.equal(typeof options.token, "string");
  });
});
