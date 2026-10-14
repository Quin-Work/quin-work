import assert from "node:assert/strict";
import { createServer } from "node:net";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { setDataBaseDir } from "@luan/services/node";
import {
  SERVER_ADMIN_TOKEN_FILE_NAME,
  resolveServerAdminCredential,
} from "../src/server-core/adminCredential.js";
import { SERVER_PORT_ENV, resolveServerPort } from "../src/server-core/core.js";
import { createCoreHttpServer } from "../src/server-core/http.js";

/**
 * 部署形态（PRD-Luan-Work.md FR-4.11）里**能被自动化验证**的那部分：
 *
 * 1. `LUAN_SERVER_PORT` 必须能把随机端口固定住——容器要发布映射、k8s 要写探针，
 *    端口不可控这两件事都做不了；非法值必须当场失败，而不是静默回落成随机端口。
 * 2. `/healthz` 必须在**开启鉴权之后**依然匿名可访问：探针不会携带凭据。
 *
 * 镜像构建与 Helm chart 需要 docker/helm 才能验证，这里覆盖的是它们依赖的进程契约。
 */

test("LUAN_SERVER_PORT：未设置时保持随机端口，合法值被采纳，非法值当场失败", () => {
  // 未设置 / 空串 / 只有空白 → 不用固定端口（本机桌面与 Web 走 ready 消息拿端口）。
  for (const env of [{}, { [SERVER_PORT_ENV]: "" }, { [SERVER_PORT_ENV]: "   " }]) {
    assert.equal(resolveServerPort(env), undefined);
  }

  assert.equal(resolveServerPort({ [SERVER_PORT_ENV]: "8787" }), 8787);
  assert.equal(resolveServerPort({ [SERVER_PORT_ENV]: " 8787 " }), 8787);
  assert.equal(resolveServerPort({ [SERVER_PORT_ENV]: "1" }), 1);
  assert.equal(resolveServerPort({ [SERVER_PORT_ENV]: "65535" }), 65535);

  for (const raw of ["0", "-1", "65536", "abc", "8.5", "8080abc", "1e3"]) {
    assert.throws(
      () => resolveServerPort({ [SERVER_PORT_ENV]: raw }),
      /Invalid LUAN_SERVER_PORT/u,
      `${raw} 必须被拒（静默回落成随机端口比报错难查得多）`,
    );
  }
});

async function freePort(): Promise<number> {
  const probe = createServer();
  await new Promise<void>((resolve) => probe.listen(0, "127.0.0.1", () => resolve()));
  const address = probe.address();
  const port = typeof address === "object" && address ? address.port : 0;
  await new Promise<void>((resolve) => probe.close(() => resolve()));
  return port;
}

test("显式端口被真正采纳；/healthz 在开启鉴权后仍匿名可访问", async () => {
  const configDir = await mkdtemp(join(tmpdir(), "luan-deploy-"));
  const appConfigDir = join(configDir, ".luan", "v2");
  setDataBaseDir(configDir);
  const adminCredential = await resolveServerAdminCredential({ configDir: appConfigDir, env: {} });
  const token = (await readFile(join(appConfigDir, SERVER_ADMIN_TOKEN_FILE_NAME), "utf8")).trim();
  const port = await freePort();

  // host 非回环 → 闸门装上（这正是容器的配置：LUAN_SERVER_HOST=0.0.0.0）。
  const server = await createCoreHttpServer({} as never, {
    adminCredential,
    configDir: appConfigDir,
    host: "0.0.0.0",
    port,
  } as never);
  try {
    assert.equal(server.port, port, "声明的端口必须被采纳，否则容器映射指向空");

    // 探针路径：无凭据也要 200，且不泄露版本等信息。
    const health = await fetch(`http://127.0.0.1:${port}/healthz`);
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { service: "luan-work", status: "ok" });

    // 受保护路径在同一进程里仍然是受保护的——探针放行不等于把闸门打开。
    assert.equal((await fetch(`http://127.0.0.1:${port}/api/server-info`)).status, 401);
    assert.equal(
      (
        await fetch(`http://127.0.0.1:${port}/api/server-info`, {
          headers: { authorization: `Bearer ${token}` },
        })
      ).status,
      401,
      "共享凭据在 /api/* 上不接受 Bearer（防止出现第二种权威传输方式）",
    );
    assert.equal(
      (
        await fetch(`http://127.0.0.1:${port}/api/server-info?token=${token}`)
      ).status,
      200,
    );

    // 分享读端点同样匿名可达：容器里的健康检查与分享落地都不该需要凭据。
    assert.equal((await fetch(`http://127.0.0.1:${port}/shares/capabilities`)).status, 200);
  } finally {
    await server.close().catch(() => undefined);
    await rm(configDir, { force: true, recursive: true });
  }
});
