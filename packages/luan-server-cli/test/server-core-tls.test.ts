import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createAuthThrottle } from "@luan/services";
import { createAccountAuthService, createAccountsStore } from "@luan/services/node";
import { resolveServerAdminCredential } from "../src/server-core/adminCredential.js";
import { createCoreHttpServer } from "../src/server-core/http.js";
import {
  TLS_CERTIFICATE_ENV,
  TLS_PRIVATE_KEY_ENV,
  resolveServerTlsConfig,
} from "../src/server-core/tls.js";

/**
 * 原生 TLS 终止（PRD-Luan-Work.md FR-4.5，P0）。
 *
 * 两条刻意的决定，各自都要钉住：
 *   ① **未配置时保持明文**——强制 TLS 会让「本机回环」和「前面已有反代」两种合法部署起不来；
 *   ② **半配置必须失败**——只给证书或只给私钥几乎一定是配置错误，静默忽略会让人以为
 *      已经加密，实际仍在明文传输。
 *
 * 最后一条是**真的握手**：不只是断言配置对象，而是启动 https 监听并发一次请求。
 */

/** 用 openssl 现造一对自签证书；没有 openssl 就跳过依赖它的用例。 */
function hasOpenssl(): boolean {
  try {
    execFileSync("openssl", ["version"], { stdio: "pipe" });
    return true;
  } catch {
    return false;
  }
}

async function withCertificate<T>(
  run: (paths: { certificatePath: string; privateKeyPath: string }) => Promise<T>,
): Promise<T> {
  const directory = await mkdtemp(join(tmpdir(), "luan-tls-"));
  const certificatePath = join(directory, "cert.pem");
  const privateKeyPath = join(directory, "key.pem");
  try {
    execFileSync(
      "openssl",
      [
        "req",
        "-x509",
        "-newkey",
        "rsa:2048",
        "-nodes",
        "-keyout",
        privateKeyPath,
        "-out",
        certificatePath,
        "-days",
        "1",
        "-subj",
        "/CN=localhost",
      ],
      { stdio: "pipe" },
    );
    return await run({ certificatePath, privateKeyPath });
  } finally {
    await rm(directory, { force: true, recursive: true });
  }
}

// -----------------------------------------------
// 配置解析
// -----------------------------------------------

test("两个变量都没给时返回 undefined——不启用 TLS，保持明文", async () => {
  assert.equal(await resolveServerTlsConfig({}), undefined);
  assert.equal(
    await resolveServerTlsConfig({ [TLS_CERTIFICATE_ENV]: "  ", [TLS_PRIVATE_KEY_ENV]: "" }),
    undefined,
    "空白等同于未设置",
  );
});

test("半配置必须失败，且错误信息点明缺哪个变量", async () => {
  await assert.rejects(
    () => resolveServerTlsConfig({ [TLS_CERTIFICATE_ENV]: "/tmp/cert.pem" }),
    (error: Error) => {
      assert.match(error.message, new RegExp(TLS_PRIVATE_KEY_ENV));
      assert.match(error.message, /refusing to start in plaintext/);
      return true;
    },
  );
  await assert.rejects(
    () => resolveServerTlsConfig({ [TLS_PRIVATE_KEY_ENV]: "/tmp/key.pem" }),
    new RegExp(TLS_CERTIFICATE_ENV),
  );
});

test("证书路径不可读时在**启动**报错，而不是等第一个客户端握手失败", async () => {
  const directory = await mkdtemp(join(tmpdir(), "luan-tls-missing-"));
  try {
    await assert.rejects(
      () =>
        resolveServerTlsConfig({
          [TLS_CERTIFICATE_ENV]: join(directory, "nope.pem"),
          [TLS_PRIVATE_KEY_ENV]: join(directory, "also-nope.pem"),
        }),
      /could not be read/,
    );
  } finally {
    await rm(directory, { force: true, recursive: true });
  }
});

// -----------------------------------------------
// 真实握手
// -----------------------------------------------

test("配置证书后真的用 https 监听，并完成一次请求", async (t) => {
  if (!hasOpenssl()) {
    t.skip("本机没有 openssl，无法生成自签证书");
    return;
  }

  await withCertificate(async ({ certificatePath, privateKeyPath }) => {
    const tls = await resolveServerTlsConfig({
      [TLS_CERTIFICATE_ENV]: certificatePath,
      [TLS_PRIVATE_KEY_ENV]: privateKeyPath,
    });
    assert.ok(tls);
    assert.equal(tls.certificatePath, certificatePath);

    const configDir = await mkdtemp(join(tmpdir(), "luan-tls-server-"));
    const store = createAccountsStore({ path: join(configDir, "accounts.db") });
    const accountAuth = createAccountAuthService({
      onAuditFailure: () => undefined,
      store,
      throttle: createAuthThrottle({ baseCooldownMs: 1_000, maxCooldownMs: 1_000, maxConsecutiveFailures: 50 }),
    });
    const credential = await resolveServerAdminCredential({ configDir, env: {} });
    const token = (await readFile(join(configDir, "server-admin-token.txt"), "utf8")).trim();

    const server = await createCoreHttpServer({} as never, {
      accountAuth,
      adminCredential: credential,
      host: "127.0.0.1",
      tls,
    } as never);

    try {
      // `undici` 的 fetch 不接受自签证书，所以用 node:https 直连并放宽校验。
      const { request } = await import("node:https");
      const body = await new Promise<string>((resolve, reject) => {
        const call = request(
          {
            headers: { authorization: `Bearer ${token}` },
            host: "127.0.0.1",
            path: `/api/server-info?token=${token}`,
            port: server.port,
            rejectUnauthorized: false,
          },
          (response) => {
            let text = "";
            response.setEncoding("utf8");
            response.on("data", (chunk: string) => {
              text += chunk;
            });
            response.on("end", () => resolve(text));
          },
        );
        call.on("error", reject);
        call.end();
      });

      const parsed = JSON.parse(body) as { authRequired?: boolean; serverId?: string };
      assert.ok(parsed.serverId, "TLS 握手成功并拿到了正常响应体");
      // 绑定回环时不强制鉴权（FR-4.1 的既有语义），这里只确认 TLS 之后仍走同一套逻辑。
      assert.equal(parsed.authRequired, false);

      // 反向确认：用明文 http 连同一个端口必须失败（说明确实不是 http 监听）。
      const { request: httpRequest } = await import("node:http");
      await new Promise<void>((resolve) => {
        const call = httpRequest({ host: "127.0.0.1", path: "/api/server-info", port: server.port }, () =>
          resolve(),
        );
        call.on("error", () => resolve());
        call.on("response", (response) => {
          // 明文请求打到 TLS 端口会拿到 400/错误响应，而不是 200。
          assert.notEqual(response.statusCode, 200, "TLS 端口不应接受明文 http 请求");
          resolve();
        });
        call.end();
      });
    } finally {
      await server.close();
      store.close();
      await rm(configDir, { force: true, recursive: true });
    }
  });
});

test("未配置 TLS 时仍能用明文 http 访问——本机回环与反代部署不该被阻断", async () => {
  const configDir = await mkdtemp(join(tmpdir(), "luan-tls-off-"));
  const store = createAccountsStore({ path: join(configDir, "accounts.db") });
  const accountAuth = createAccountAuthService({
    onAuditFailure: () => undefined,
    store,
    throttle: createAuthThrottle({ baseCooldownMs: 1_000, maxCooldownMs: 1_000, maxConsecutiveFailures: 50 }),
  });
  try {
    const server = await createCoreHttpServer({} as never, { accountAuth } as never);
    try {
      const response = await fetch(`http://127.0.0.1:${server.port}/api/server-info`);
      assert.equal(response.status, 200);
      assert.equal(((await response.json()) as { authRequired?: boolean }).authRequired, false);
    } finally {
      await server.close();
    }
  } finally {
    store.close();
    await rm(configDir, { force: true, recursive: true });
  }
});

test("半配置的 PEM 内容也会在启动期暴露（不是有效证书）", async () => {
  const directory = await mkdtemp(join(tmpdir(), "luan-tls-badpem-"));
  const certificatePath = join(directory, "cert.pem");
  const privateKeyPath = join(directory, "key.pem");
  try {
    await writeFile(certificatePath, "not a certificate\n", "utf8");
    await writeFile(privateKeyPath, "not a key\n", "utf8");
    // 读得到但内容无效：`resolveServerTlsConfig` 只负责"读得到"，
    // 内容合法性由 `https.createServer` 在监听时暴露——这里断言不会静默通过。
    const tls = await resolveServerTlsConfig({
      [TLS_CERTIFICATE_ENV]: certificatePath,
      [TLS_PRIVATE_KEY_ENV]: privateKeyPath,
    });
    assert.ok(tls, "读得到就返回配置，内容校验交给 createServer");
    assert.throws(() => tls.createHttpsServer({}, () => undefined), "无效 PEM 必须在建服务器时报错");
  } finally {
    await rm(directory, { force: true, recursive: true });
  }
});
