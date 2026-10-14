import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  SERVER_ADMIN_CREDENTIAL_ENV,
  SERVER_ADMIN_CREDENTIAL_FILE_NAME,
  SERVER_ADMIN_TOKEN_FILE_NAME,
  hashServerAdminToken,
  resolveServerAdminCredential,
} from "../src/server-core/adminCredential.js";
import { createCoreHttpServer } from "../src/server-core/http.js";

/**
 * Server Core 的非回环鉴权契约（PRD-Quin-Work.md FR-4.1，P0）。
 *
 * 这一层此前是整块缺口：Core **拒绝**非回环监听，`authRequired` 硬编码 false，
 * 也没有任何 token middleware。要打开「对外监听」这个能力，就必须同时保证
 * 它**不可能**以无鉴权状态对外服务——否则打开的就是一个公开的 RPC 入口。
 *
 * 关键不变量：`/api/server-info` 宣称的 `authRequired` 必须与 middleware 的实际安装一致，
 * 且「宣称需要鉴权却无人校验」这一状态在任何路径上都不成立。
 */

async function withTempConfigDir<T>(run: (configDir: string) => Promise<T>): Promise<T> {
  const configDir = await mkdtemp(join(tmpdir(), "quin-admin-cred-"));
  try {
    return await run(configDir);
  } finally {
    await rm(configDir, { force: true, recursive: true });
  }
}

async function startCoreServer(options: Record<string, unknown> = {}): Promise<{
  base: string;
  close: () => Promise<void>;
}> {
  // services 只在路由处理函数内部被解引用，构造期不触碰，这里只需占位。
  // 返回值是 CoreHttpServer 包装对象（已处于 listening），不是 Node 的 http.Server。
  const server = await createCoreHttpServer({} as never, options as never);
  return {
    // 绑定 0.0.0.0 时仍可用回环地址访问，正好覆盖「非回环监听」场景。
    base: `http://127.0.0.1:${server.port}`,
    close: server.close,
  };
}

const readGeneratedToken = async (configDir: string): Promise<string> =>
  (await readFile(join(configDir, SERVER_ADMIN_TOKEN_FILE_NAME), "utf8")).trim();

// -----------------------------------------------
// 凭据解析与生成
// -----------------------------------------------

test("首次解析生成凭据：明文只落一次盘，记录里只有哈希", async () => {
  await withTempConfigDir(async (configDir) => {
    const credential = await resolveServerAdminCredential({ configDir, env: {} });

    assert.ok(credential.generatedTokenFilePath, "首次必须给出一次性明文文件路径");
    const token = await readGeneratedToken(configDir);
    assert.ok(token.length >= 40, `生成的凭据长度不足：${token.length}`);
    assert.equal(credential.verify(token), true);
    assert.equal(credential.verify("wrong"), false);
    assert.equal(credential.verify(undefined), false);

    // 记录文件不得含明文——FR-4.6「哈希存储」的方向。
    const record = await readFile(join(configDir, SERVER_ADMIN_CREDENTIAL_FILE_NAME), "utf8");
    assert.equal(record.includes(token), false, "凭据记录里不得出现明文");
    assert.equal(record.includes(hashServerAdminToken(token)), true, "必须存 sha256");
  });
});

test("再次解析沿用既有凭据：不重新生成、不覆盖明文文件", async () => {
  await withTempConfigDir(async (configDir) => {
    const first = await resolveServerAdminCredential({ configDir, env: {} });
    const token = await readGeneratedToken(configDir);
    const before = await stat(join(configDir, SERVER_ADMIN_TOKEN_FILE_NAME));

    const second = await resolveServerAdminCredential({ configDir, env: {} });
    assert.equal(second.generatedTokenFilePath, undefined, "已存在凭据时不得再报「新生成」");
    assert.equal(second.verify(token), true, "既有明文必须继续有效");

    const after = await stat(join(configDir, SERVER_ADMIN_TOKEN_FILE_NAME));
    assert.equal(after.mtimeMs, before.mtimeMs, "明文文件不得被重写");
    assert.equal(await readGeneratedToken(configDir), token);
    assert.equal(first.credentialFilePath, second.credentialFilePath);
  });
});

test("环境变量注入优先：不落盘、只认注入值", async () => {
  await withTempConfigDir(async (configDir) => {
    const credential = await resolveServerAdminCredential({
      configDir,
      env: { [SERVER_ADMIN_CREDENTIAL_ENV]: "injected-token" },
    });

    assert.equal(credential.generatedTokenFilePath, undefined);
    assert.equal(credential.verify("injected-token"), true);
    assert.equal(credential.verify("wrong"), false);
    await assert.rejects(
      readFile(join(configDir, SERVER_ADMIN_CREDENTIAL_FILE_NAME), "utf8"),
      /ENOENT/,
      "注入模式下不应凭空创建凭据文件",
    );
  });
});

test("凭据记录损坏时抛错而不是静默轮换", async () => {
  await withTempConfigDir(async (configDir) => {
    const path = join(configDir, SERVER_ADMIN_CREDENTIAL_FILE_NAME);
    await writeFile(path, "{ not json", "utf8");

    // 静默重新生成会让原本持有凭据的人突然失去访问权，
    // 而新凭据只写在本地文件里——故障表现是「所有人都连不上且不知道为什么」。
    await assert.rejects(
      resolveServerAdminCredential({ configDir, env: {} }),
      (error: Error) => {
        assert.match(error.message, /not valid JSON/);
        assert.match(error.message, /rotate/, "必须说明如何恢复");
        return true;
      },
    );
  });
});

test("凭据记录结构不受支持时抛错", async () => {
  await withTempConfigDir(async (configDir) => {
    const path = join(configDir, SERVER_ADMIN_CREDENTIAL_FILE_NAME);
    for (const record of [
      { algorithm: "sha256", hash: "not-a-hex-hash", version: 1 },
      { algorithm: "md5", hash: "a".repeat(64), version: 1 },
      { algorithm: "sha256", hash: "a".repeat(64), version: 99 },
    ]) {
      await writeFile(path, JSON.stringify(record), "utf8");
      await assert.rejects(
        resolveServerAdminCredential({ configDir, env: {} }),
        /not a supported record/,
        `应拒绝：${JSON.stringify(record)}`,
      );
    }
  });
});

test("明文文件在类 Unix 上是属主可读写的 0600", async (t) => {
  if (process.platform === "win32") {
    t.skip("Windows 不通过 POSIX mode 表达文件权限");
    return;
  }
  await withTempConfigDir(async (configDir) => {
    await resolveServerAdminCredential({ configDir, env: {} });
    for (const name of [SERVER_ADMIN_CREDENTIAL_FILE_NAME, SERVER_ADMIN_TOKEN_FILE_NAME]) {
      const { mode } = await stat(join(configDir, name));
      assert.equal(mode & 0o777, 0o600, `${name} 的权限应为 0600`);
    }
  });
});

// -----------------------------------------------
// Core 的鉴权闸门
// -----------------------------------------------

test("回环监听不强制鉴权：如实宣称无需鉴权且可直接访问", async () => {
  const running = await startCoreServer();
  try {
    const response = await fetch(`${running.base}/api/server-info`);
    assert.equal(response.status, 200);
    assert.equal((await response.json()).authRequired, false);
  } finally {
    await running.close();
  }
});

test("非回环监听强制鉴权：宣称与执行一致", async () => {
  await withTempConfigDir(async (configDir) => {
    const credential = await resolveServerAdminCredential({ configDir, env: {} });
    const token = await readGeneratedToken(configDir);
    const running = await startCoreServer({ host: "0.0.0.0", adminCredential: credential });
    try {
      const anonymous = await fetch(`${running.base}/api/server-info`);
      assert.equal(anonymous.status, 401, "非回环监听下 /api/* 必须要求凭据");

      const authorized = await fetch(`${running.base}/api/server-info?token=${token}`);
      assert.equal(authorized.status, 200);
      assert.equal(
        (await authorized.json()).authRequired,
        true,
        "宣称需要鉴权，且确实在鉴权——两者必须一致",
      );
    } finally {
      await running.close();
    }
  });
});

test("非回环监听缺少凭据时拒绝启动，并指出可行的两条路", async () => {
  await assert.rejects(
    () => createCoreHttpServer({} as never, { host: "0.0.0.0" } as never),
    (error: Error) => {
      assert.match(error.message, /requires authentication/);
      assert.match(error.message, /127\.0\.0\.1/, "必须给出回环 + 隧道的替代方案");
      return true;
    },
  );
});

test("凭据经 query 首跳后落成 HttpOnly cookie，可续期访问", async () => {
  await withTempConfigDir(async (configDir) => {
    const credential = await resolveServerAdminCredential({ configDir, env: {} });
    const token = await readGeneratedToken(configDir);
    const running = await startCoreServer({ host: "0.0.0.0", adminCredential: credential });
    try {
      const first = await fetch(`${running.base}/api/server-info?token=${token}`);
      const setCookie = first.headers.get("set-cookie");
      assert.ok(setCookie, "凭据通过后必须下发 cookie");
      assert.match(setCookie, /HttpOnly/);

      const replayed = await fetch(`${running.base}/api/server-info`, {
        headers: { cookie: setCookie.split(";")[0] ?? "" },
      });
      assert.equal(replayed.status, 200);

      const wrong = await fetch(`${running.base}/api/server-info?token=nope`);
      assert.equal(wrong.status, 401);
      assert.equal(wrong.headers.get("set-cookie"), null, "凭据错误时不得下发 cookie");
    } finally {
      await running.close();
    }
  });
});
