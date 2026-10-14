import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createAuthThrottle } from "@quin/services";
import {
  AUDIT_LOG_DIRECTORY_NAME,
  createAccountAuthService,
  createAccountsStore,
  createFileAuditLog,
  setDataBaseDir,
  type AuditLog,
} from "@quin/services/node";
import { resolveServerAdminCredential } from "../src/server-core/adminCredential.js";
import { createCoreHttpServer } from "../src/server-core/http.js";
import { createTeamAuditRecorder } from "../src/server-core/teamAudit.js";
import { AUDIT_EXPORT_PATH } from "../src/server-core/auditRoutes.js";

/**
 * 审计日志导出（PRD-Quin-Work.md FR-9.10：JSONL + CEF，按时间/事件类型/用户过滤）。
 *
 * 存储层的 `read` / `exportJsonl` 早就有了，本轮补的是**入口**与 CEF 序列化，
 * 所以这里断言的是三条边界：谁能导出（管理员）、导出什么（过滤生效）、
 * 以及参数写错时**报错而不是静默忽略**。
 */

const PASSWORD = "correct horse battery staple";

async function withExportServer<T>(
  run: (ctx: {
    auditLog: AuditLog;
    base: string;
    login: (usernameOrEmail: string) => Promise<string>;
    rootToken: string;
    userIdOf: (username: string) => string | undefined;
  }) => Promise<T>,
): Promise<T> {
  const configDir = await mkdtemp(join(tmpdir(), "quin-audit-export-"));
  const appConfigDir = join(configDir, ".quin", "v2");
  setDataBaseDir(configDir);
  const credential = await resolveServerAdminCredential({ configDir: appConfigDir, env: {} });
  const rootToken = (await readFile(join(appConfigDir, "server-admin-token.txt"), "utf8")).trim();

  const auditLog = createFileAuditLog({
    directory: join(appConfigDir, AUDIT_LOG_DIRECTORY_NAME),
  });
  const store = createAccountsStore({ path: join(appConfigDir, "accounts.db") });
  const accountAuth = createAccountAuthService({
    appendAudit: (event) => auditLog.append(event),
    store,
    throttle: createAuthThrottle({
      baseCooldownMs: 1_000,
      maxCooldownMs: 1_000,
      maxConsecutiveFailures: 50,
    }),
  });
  // 一个管理员与一个普通成员：导出权限必须区分这两者。
  await accountAuth.register({ password: PASSWORD, role: "admin", username: "admin" });
  await accountAuth.register({ password: PASSWORD, username: "member" });

  // 团队事件的生产者要显式接上：导出端点读的是存储，而**写**存储需要 onTeamEvent。
  // 漏接的表现是「导出成功但里面没有团队变更」——比报错更难发现。
  const teamAudit = createTeamAuditRecorder(auditLog);
  const server = await createCoreHttpServer({} as never, {
    accountAuth,
    adminCredential: credential,
    auditLog,
    configDir: appConfigDir,
    host: "0.0.0.0",
    onTeamEvent: teamAudit.record,
    teamRepository: store.teams,
  } as never);
  const base = `http://127.0.0.1:${server.port}`;

  try {
    return await run({
      auditLog,
      base,
      login: async (usernameOrEmail) => {
        const response = await fetch(`${base}/api/auth/login`, {
          body: JSON.stringify({ password: PASSWORD, usernameOrEmail }),
          headers: { "content-type": "application/json" },
          method: "POST",
        });
        assert.equal(response.status, 200, `登录失败：${usernameOrEmail}`);
        return ((await response.json()) as { token: string }).token;
      },
      rootToken,
      userIdOf: (username) => store.listUsers().find((user) => user.username === username)?.userId,
    });
  } finally {
    await server.close().catch(() => undefined);
    store.close();
    await rm(configDir, { force: true, recursive: true });
  }
}

/**
 * 审计写入是**异步排队**的（生产者不等它落盘，理由见 accountAuthService 的注释），
 * 所以「刚登录完就导出」可能还没落盘。这里轮询等一下，而不是让测试变成偶发失败。
 */
async function waitForAudit(
  auditLog: AuditLog,
  predicate: (events: Awaited<ReturnType<AuditLog["read"]>>) => boolean,
  description: string,
  timeoutMs = 5_000,
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (predicate(await auditLog.read())) return;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  assert.fail(`等待审计事件超时：${description}`);
}

const exportUrl = (base: string, params: string) => `${base}${AUDIT_EXPORT_PATH}?${params}`;

test("鉴权：匿名 401、普通成员 403、管理员与共享凭据 200", async () => {
  await withExportServer(async ({ base, login, rootToken }) => {
    assert.equal((await fetch(exportUrl(base, "format=jsonl"))).status, 401, "匿名必须被闸门拦下");

    const memberToken = await login("member");
    assert.equal(
      (
        await fetch(exportUrl(base, "format=jsonl"), {
          headers: { authorization: `Bearer ${memberToken}` },
        })
      ).status,
      403,
      "普通成员能读团队内容，但不该能整体拉走审计（里面是所有人的行为记录）",
    );

    const adminToken = await login("admin");
    assert.equal(
      (
        await fetch(exportUrl(base, "format=jsonl"), {
          headers: { authorization: `Bearer ${adminToken}` },
        })
      ).status,
      200,
    );
    assert.equal((await fetch(exportUrl(base, `format=jsonl&token=${rootToken}`))).status, 200);
  });
});

test("JSONL 导出：登录事件在内、Content-Disposition 是附件、不缓存", async () => {
  await withExportServer(async ({ auditLog, base, rootToken }) => {
    // 先制造一条真实事件（登录会写 audit）。
    const response = await fetch(`${base}/api/auth/login`, {
      body: JSON.stringify({ password: PASSWORD, usernameOrEmail: "admin" }),
      headers: { "content-type": "application/json" },
      method: "POST",
    });
    assert.equal(response.status, 200);

    // 审计是**异步落盘**的：不等它写完就导出会读到旧快照（与 CEF 那条同因）。
    // 这条断言曾经 flaky：全量测试并行跑得慢时偶发"刚发生的登录不在导出里"。
    await waitForAudit(auditLog, (events) => events.some((event) => event.class === "login"), "登录事件落盘");

    const exported = await fetch(exportUrl(base, `format=jsonl&token=${rootToken}`));
    assert.equal(exported.status, 200);
    assert.match(exported.headers.get("content-type") ?? "", /application\/x-ndjson/u);
    assert.match(exported.headers.get("content-disposition") ?? "", /attachment; filename="quin-audit-/u);
    assert.equal(exported.headers.get("cache-control"), "no-store");

    const text = await exported.text();
    const rows = text.trim().split("\n").filter(Boolean).map((line) => JSON.parse(line) as { class: string });
    assert.ok(rows.length > 0, "导出不能是空的");
    assert.ok(rows.some((row) => row.class === "login"), "刚发生的登录必须在导出里");
  });
});

test("CEF 导出：每行一条、头形状正确，且与 JSONL 是同一批事件", async () => {
  await withExportServer(async ({ auditLog, base, rootToken }) => {
    // 前置的注册事件是**异步落盘**的：不等它写完就导出，会读到比存储少一条的快照。
    // （这条断言曾经是 flaky 的：全量测试跑得慢时偶发 1 !== 2。）
    await waitForAudit(auditLog, (events) => events.length >= 2, "两条注册事件");

    const exported = await fetch(exportUrl(base, `format=cef&token=${rootToken}`));
    assert.equal(exported.status, 200);
    assert.match(exported.headers.get("content-type") ?? "", /text\/plain/u);

    const body = await exported.text();
    const lines = body.split("\n").filter((line) => line.length > 0);
    const events = await auditLog.read();
    assert.equal(lines.length, events.length, "CEF 与 JSONL 读的是同一份存储");
    assert.ok(lines.length > 0, "前置的注册/登录已经写了审计，这里不该为空");
    for (const line of lines) assert.match(line, /^CEF:0\|Quin\|Quin Work\|1\|/u);
  });
});

test("过滤：类别、时间窗、主体都生效；参数写错报 400 而不是静默忽略", async () => {
  await withExportServer(async ({ auditLog, base, login, rootToken, userIdOf }) => {
    await login("admin");
    await login("member");
    await waitForAudit(auditLog, (events) => events.filter((event) => event.class === "login").length >= 2, "两条登录事件");
    const adminId = userIdOf("admin");
    assert.ok(adminId);

    const parse = async (params: string): Promise<Array<{ actor?: string; class: string }>> => {
      const response = await fetch(exportUrl(base, `format=jsonl&token=${rootToken}&${params}`));
      assert.equal(response.status, 200, `${params} 应可导出`);
      return (await response.text())
        .trim()
        .split("\n")
        .filter(Boolean)
        .map((line) => JSON.parse(line) as { actor?: string; class: string });
    };

    const logins = await parse("class=login");
    assert.ok(logins.length >= 2);
    assert.ok(logins.every((row) => row.class === "login"), "类别过滤必须真的过滤");

    // 主体过滤：注意 `actor` 的含义**按类别不同**——凭据/登录事件记的是来源地址
    // （有既有测试钉住：accountAuthService.test.ts 断言 actor === "1.2.3.4"），
    // 而团队/分享事件记的是 userId。所以这里用一条团队事件来验主体过滤。
    const adminToken = await login("admin");
    const created = await fetch(`${base}/api/teams`, {
      body: JSON.stringify({ name: "Audit Filter" }),
      headers: { authorization: `Bearer ${adminToken}`, "content-type": "application/json" },
      method: "POST",
    });
    assert.equal(created.status, 201);
    await waitForAudit(auditLog, (events) => events.some((event) => event.actor === adminId), "一条以 adminId 为主体的团队变更");

    const byActor = await parse(`actor=${encodeURIComponent(adminId)}`);
    assert.ok(byActor.length > 0, "团队变更以 userId 为 actor，按主体必须能筛到");
    assert.ok(byActor.every((row) => row.actor === adminId), "主体过滤必须真的过滤");

    // 时间窗：把 since 放到未来，结果必须是空——空是**过滤生效**的证据，不是错误。
    const future = await parse(`since=${Date.now() + 60_000}`);
    assert.equal(future.length, 0);

    // 参数写错：报错，而不是当成「不过滤」导出一份看起来完整的数据。
    assert.equal(
      (await fetch(exportUrl(base, `format=jsonl&token=${rootToken}&class=bogus`))).status,
      400,
    );
    assert.equal(
      (await fetch(exportUrl(base, `format=jsonl&token=${rootToken}&since=not-a-date`))).status,
      400,
    );
    assert.equal(
      (await fetch(exportUrl(base, `format=xml&token=${rootToken}`))).status,
      400,
    );

    // 过滤参数不改变「读的是同一份存储」这一事实。注意要在**所有登录都发生之后**再比，
    // 否则比的是一个已经过期的数——这类断言很容易写成偶发失败。
    const loginsAfter = await parse("class=login");
    assert.equal(
      (await auditLog.read({ classes: ["login"] })).length,
      loginsAfter.length,
      "导出与直接读取读的是同一份存储",
    );
  });
});
