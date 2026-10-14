import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { AuditEventClass, AuditOutcome, createAuthThrottle, type AuditEvent } from "@luan/services";
import {
  MIN_PASSWORD_LENGTH,
  createAccountAuthService,
  createAccountsStore,
  type AccountAuthService,
  type AccountsStore,
} from "@luan/services/node";

/**
 * 账号认证服务契约（PRD-Luan-Work.md FR-4.2，P0）。
 *
 * 这一层的价值在于「三件事必须同时发生」：登录成功要发会话、失败要计数、两种结果都要留痕。
 * 漏掉任何一个都不会报错，只会静默失效——所以这里逐条验证三者确实一起工作。
 */

const PASSWORD = "correct horse battery staple";
const NEW_PASSWORD = "another perfectly good passphrase";

interface Harness {
  auth: AccountAuthService;
  audit: AuditEvent[];
  store: AccountsStore;
}

async function withAuth<T>(
  run: (harness: Harness) => Promise<T> | T,
  options: { throttle?: Parameters<typeof createAuthThrottle>[0]; failAudit?: boolean } = {},
): Promise<T> {
  const directory = await mkdtemp(join(tmpdir(), "luan-account-auth-"));
  const store = createAccountsStore({ path: join(directory, "accounts.db") });
  const audit: AuditEvent[] = [];
  const auth = createAccountAuthService({
    appendAudit: async (event) => {
      if (options.failAudit) throw new Error("audit sink down");
      audit.push(event);
    },
    onAuditFailure: () => undefined,
    store,
    ...(options.throttle ? { throttle: createAuthThrottle(options.throttle) } : {}),
  });
  try {
    return await run({ audit, auth, store });
  } finally {
    store.close();
    await rm(directory, { force: true, recursive: true });
  }
}

const reasonsOf = (audit: readonly AuditEvent[]): unknown[] =>
  audit.map((event) => event.detail?.reason);

// -----------------------------------------------
// 首个管理员
// -----------------------------------------------

test("首个管理员：空库时创建并返回一次性口令，可用它登录", async () => {
  await withAuth(async ({ auth, audit }) => {
    const created = await auth.ensureInitialAdmin({ email: "ops@example.com" });

    assert.equal(created.created, true);
    assert.ok(created.created && created.password.length >= 32);
    assert.equal(created.created && created.user.role, "admin");
    assert.equal(created.created && created.user.username, "admin");

    const login = await auth.login({
      password: created.created ? created.password : "",
      throttleKey: "127.0.0.1",
      usernameOrEmail: "admin",
    });
    assert.equal(login.kind, "ok");
    assert.deepEqual(reasonsOf(audit).includes("initial_admin_created"), true);
  });
});

test("首个管理员：只要库里还有任何用户就不再创建（不论角色）", async () => {
  await withAuth(async ({ auth }) => {
    // 只有一个普通成员时也不该引导出管理员——「已有用户」就是终止条件。
    await auth.register({ password: PASSWORD, username: "someone" });
    assert.equal((await auth.ensureInitialAdmin()).created, false);
    assert.equal((await auth.ensureInitialAdmin()).created, false, "重复调用必须稳定为 false");
  });
});

test("首个管理员：库被清空后可以重新引导（这是唯一的重置路径）", async () => {
  await withAuth(async ({ auth, store }) => {
    const first = await auth.ensureInitialAdmin();
    assert.equal(first.created, true);
    if (first.created) store.deleteUser(first.user.userId);
    assert.equal(store.countUsers(), 0);

    // 没有额外的「已引导过」标记表，判据就是「库是否为空」。
    // 对自托管部署来说这是必要的恢复出口：管理员凭据丢失 = 清空库后重新引导。
    const again = await auth.ensureInitialAdmin();
    assert.equal(again.created, true);
    assert.notEqual(again.created && again.password, first.created && first.password);
  });
});

test("首个管理员：可自定义用户名与邮箱", async () => {
  await withAuth(async ({ auth }) => {
    const created = await auth.ensureInitialAdmin({
      email: "root@example.com",
      username: " root ",
    });
    assert.equal(created.created && created.user.username, "root");
    assert.equal(created.created && created.user.email, "root@example.com");
  });
});

// -----------------------------------------------
// 登录：三种结果
// -----------------------------------------------

test("登录成功：返回令牌，并留一条成功审计（不含口令）", async () => {
  await withAuth(async ({ auth, audit }) => {
    await auth.register({ password: PASSWORD, username: "alice" });
    const result = await auth.login({
      password: PASSWORD,
      throttleKey: "1.2.3.4",
      usernameOrEmail: "alice",
    });

    assert.equal(result.kind, "ok");
    const loginEvents = audit.filter((event) => event.class === AuditEventClass.Login);
    assert.equal(loginEvents.length, 1);
    assert.equal(loginEvents[0]?.outcome, AuditOutcome.Succeeded);
    assert.equal(loginEvents[0]?.actor, "1.2.3.4");
    assert.equal(loginEvents[0]?.detail?.username, "alice");
    // 口令绝不能出现在审计里——这是长期留存的归档文件。
    assert.equal(JSON.stringify(audit).includes(PASSWORD), false);
  });
});

test("登录失败：结果为 invalid、计入限流、留一条拒绝审计", async () => {
  await withAuth(async ({ auth, audit }) => {
    await auth.register({ password: PASSWORD, username: "alice" });
    const result = await auth.login({
      password: "wrong password value",
      throttleKey: "1.2.3.4",
      usernameOrEmail: "alice",
    });

    assert.equal(result.kind, "invalid");
    const denied = audit.filter((event) => event.outcome === AuditOutcome.Denied);
    assert.equal(denied.length, 1);
    assert.equal(denied[0]?.detail?.reason, "invalid_credentials");
  });
});

test("登录：账号不存在与口令错误都不带用户信息，不可区分", async () => {
  await withAuth(async ({ auth }) => {
    await auth.register({ password: PASSWORD, username: "alice" });

    const existing = await auth.login({
      password: "wrong password value",
      throttleKey: "k",
      usernameOrEmail: "alice",
    });
    const missing = await auth.login({
      password: PASSWORD,
      throttleKey: "k",
      usernameOrEmail: "nobody",
    });

    assert.deepEqual(existing, { kind: "invalid" });
    assert.deepEqual(missing, { kind: "invalid" });
  });
});

// -----------------------------------------------
// 登录限流
// -----------------------------------------------

test("登录限流：连续失败到阈值后返回 rate_limited，且冷却期内正确口令也过不去", async () => {
  await withAuth(
    async ({ auth, audit }) => {
      await auth.register({ password: PASSWORD, username: "alice" });

      assert.equal(
        (
          await auth.login({
            password: "bad password value",
            throttleKey: "5.5.5.5",
            usernameOrEmail: "alice",
          })
        ).kind,
        "invalid",
      );
      assert.equal(
        (
          await auth.login({
            password: "bad password value",
            throttleKey: "5.5.5.5",
            usernameOrEmail: "alice",
          })
        ).kind,
        "invalid",
      );

      const third = await auth.login({
        password: "bad password value",
        throttleKey: "5.5.5.5",
        usernameOrEmail: "alice",
      });
      assert.equal(third.kind, "rate_limited");
      assert.ok(third.kind === "rate_limited" && third.retryAfterMs > 0);

      // 关键：冷却期内正确口令也必须被拦——否则「多试几次总有一次落在放行窗口」就是可爆破的。
      const correct = await auth.login({
        password: PASSWORD,
        throttleKey: "5.5.5.5",
        usernameOrEmail: "alice",
      });
      assert.equal(correct.kind, "rate_limited", "冷却期内正确凭据也不得放行");

      // 限流必须被审计，否则「有人在爆破」这件事无人察觉。
      assert.equal(reasonsOf(audit).filter((reason) => reason === "rate_limited").length, 2);
    },
    { throttle: { baseCooldownMs: 60_000, maxConsecutiveFailures: 2, maxCooldownMs: 60_000 } },
  );
});

test("登录限流：按限流键隔离，一次成功清除该键的失败计数", async () => {
  await withAuth(
    async ({ auth }) => {
      await auth.register({ password: PASSWORD, username: "alice" });

      await auth.login({
        password: "bad password value",
        throttleKey: "a",
        usernameOrEmail: "alice",
      });
      // 另一个来源不受影响。
      assert.equal(
        (await auth.login({ password: PASSWORD, throttleKey: "b", usernameOrEmail: "alice" })).kind,
        "ok",
      );

      // 成功清除后，该键再失败一次不应立即进入冷却。
      assert.equal(
        (await auth.login({ password: PASSWORD, throttleKey: "a", usernameOrEmail: "alice" })).kind,
        "ok",
      );
      assert.equal(
        (
          await auth.login({
            password: "bad password value",
            throttleKey: "a",
            usernameOrEmail: "alice",
          })
        ).kind,
        "invalid",
      );
    },
    { throttle: { baseCooldownMs: 60_000, maxConsecutiveFailures: 2, maxCooldownMs: 60_000 } },
  );
});

// -----------------------------------------------
// 登出与改口令
// -----------------------------------------------

test("登出：令牌立即失效，重复登出返回 false", async () => {
  await withAuth(async ({ auth, audit, store }) => {
    await auth.register({ password: PASSWORD, username: "alice" });
    const login = await auth.login({
      password: PASSWORD,
      throttleKey: "k",
      usernameOrEmail: "alice",
    });
    assert.equal(login.kind, "ok");
    const token = login.kind === "ok" ? login.token : "";

    assert.ok(store.resolveSession(token));
    assert.equal(auth.logout(token), true);
    assert.equal(store.resolveSession(token), undefined, "登出后令牌必须立即失效");
    assert.equal(auth.logout(token), false);
    assert.deepEqual(reasonsOf(audit).includes("logout"), true);
  });
});

test("改口令：验证当前口令；成功后旧会话全部失效", async () => {
  await withAuth(async ({ auth, store }) => {
    const user = await auth.register({ password: PASSWORD, username: "alice" });
    const login = await auth.login({
      password: PASSWORD,
      throttleKey: "k",
      usernameOrEmail: "alice",
    });
    assert.equal(login.kind, "ok");
    const token = login.kind === "ok" ? login.token : "";
    assert.ok(store.resolveSession(token));

    assert.equal(
      await auth.changePassword({
        currentPassword: "wrong password value",
        newPassword: NEW_PASSWORD,
        userId: user.userId,
      }),
      "invalid",
    );
    assert.ok(store.resolveSession(token), "验证失败时不得影响既有会话");

    assert.equal(
      await auth.changePassword({
        currentPassword: PASSWORD,
        newPassword: NEW_PASSWORD,
        userId: user.userId,
      }),
      "ok",
    );
    // 不撤销的话，旧口令泄露后攻击者已建立的会话在改口令之后仍然有效，改口令就白做了。
    assert.equal(store.resolveSession(token), undefined, "改口令必须撤销全部既有会话");

    assert.equal(
      (await auth.login({ password: PASSWORD, throttleKey: "k", usernameOrEmail: "alice" })).kind,
      "invalid",
    );
    assert.equal(
      (await auth.login({ password: NEW_PASSWORD, throttleKey: "k", usernameOrEmail: "alice" }))
        .kind,
      "ok",
    );
  });
});

test("改口令：不存在的用户返回 not_found；过短的新口令被拒且不改动任何东西", async () => {
  await withAuth(async ({ auth, store }) => {
    const user = await auth.register({ password: PASSWORD, username: "alice" });
    assert.equal(
      await auth.changePassword({
        currentPassword: PASSWORD,
        newPassword: NEW_PASSWORD,
        userId: "missing",
      }),
      "not_found",
    );

    await assert.rejects(
      () =>
        auth.changePassword({
          currentPassword: PASSWORD,
          newPassword: "short",
          userId: user.userId,
        }),
      new RegExp(`at least ${MIN_PASSWORD_LENGTH} characters`),
    );
    // 哈希失败发生在写库之前，所以旧口令必须仍然有效。
    assert.equal(
      (await auth.login({ password: PASSWORD, throttleKey: "k", usernameOrEmail: "alice" })).kind,
      "ok",
    );
    assert.equal(store.getUser(user.userId)?.username, "alice");
  });
});

test("改口令：验证用的是无副作用的校验，不会多留下一个会话", async () => {
  await withAuth(async ({ auth, store }) => {
    const user = await auth.register({ password: PASSWORD, username: "alice" });
    assert.equal(await store.verifyUserPassword(user.userId, PASSWORD), true);
    assert.deepEqual(store.listSessions(user.userId), [], "纯校验不得产生会话");

    assert.equal(await store.verifyUserPassword(user.userId, "wrong password value"), false);
    assert.equal(await store.verifyUserPassword("missing", PASSWORD), false);
  });
});

// -----------------------------------------------
// 禁用
// -----------------------------------------------

test("禁用账号：不能登录，既有会话立即失效，且留一条成员变更审计", async () => {
  await withAuth(async ({ auth, audit, store }) => {
    const user = await auth.register({ password: PASSWORD, username: "alice" });
    const login = await auth.login({
      password: PASSWORD,
      throttleKey: "k",
      usernameOrEmail: "alice",
    });
    assert.equal(login.kind, "ok");
    const token = login.kind === "ok" ? login.token : "";

    assert.equal(auth.setDisabled(user.userId, true), true);
    assert.equal(store.resolveSession(token), undefined, "禁用后既有会话必须失效");
    assert.equal(
      (await auth.login({ password: PASSWORD, throttleKey: "k", usernameOrEmail: "alice" })).kind,
      "invalid",
    );
    assert.equal(audit.filter((event) => event.detail?.reason === "account_disabled").length, 1);

    // 可逆：重新启用后能登录。
    assert.equal(auth.setDisabled(user.userId, false), true);
    assert.equal(
      (await auth.login({ password: PASSWORD, throttleKey: "k", usernameOrEmail: "alice" })).kind,
      "ok",
    );
  });
});

test("禁用账号：改口令路径同样被拒（不能绕过禁用）", async () => {
  await withAuth(async ({ auth }) => {
    const user = await auth.register({ password: PASSWORD, username: "alice" });
    auth.setDisabled(user.userId, true);

    assert.equal(
      await auth.changePassword({
        currentPassword: PASSWORD,
        newPassword: NEW_PASSWORD,
        userId: user.userId,
      }),
      "invalid",
      "禁用账号即便口令正确也不得改口令",
    );
  });
});

test("禁用：不存在的用户返回 false，且不写审计", async () => {
  await withAuth(async ({ auth, audit }) => {
    assert.equal(auth.setDisabled("missing", true), false);
    assert.equal(audit.length, 0);
  });
});

// -----------------------------------------------
// 角色变更（FR-4.2）
// -----------------------------------------------

test("改角色：提升生效、留一条成员变更审计（带 from/to 与 actor）", async () => {
  await withAuth(async ({ auth, audit, store }) => {
    const admin = await auth.register({ password: PASSWORD, role: "admin", username: "root" });
    const member = await auth.register({ password: PASSWORD, username: "alice" });

    assert.equal(auth.setRole({ actor: admin.userId, role: "admin", userId: member.userId }), "ok");
    assert.equal(store.getUser(member.userId)?.role, "admin");

    const event = audit.find((item) => item.detail?.reason === "role_changed");
    assert.ok(event, "改角色必须留痕");
    assert.equal(event.actor, admin.userId);
    assert.equal(event.target, member.userId);
    assert.deepEqual(event.detail, { from: "member", reason: "role_changed", to: "admin" });

    // 幂等：同角色不写第二条审计（重复调用不该反复刷审计）。
    assert.equal(auth.setRole({ actor: admin.userId, role: "admin", userId: member.userId }), "ok");
    assert.equal(audit.filter((item) => item.detail?.reason === "role_changed").length, 1);
  });
});

test("改角色：最后一个可用管理员不许被降级（否则账号体系里没人能再授权）", async () => {
  await withAuth(async ({ auth, audit, store }) => {
    const only = await auth.register({ password: PASSWORD, role: "admin", username: "root" });
    const member = await auth.register({ password: PASSWORD, username: "alice" });

    assert.equal(auth.setRole({ role: "member", userId: only.userId }), "last_admin");
    assert.equal(store.getUser(only.userId)?.role, "admin", "被拒时不得改动任何东西");
    assert.equal(audit.filter((item) => item.detail?.reason === "role_changed").length, 0);

    // 先提升另一个人，就能降级了——这正是提示里那句「先提升别人」。
    assert.equal(auth.setRole({ role: "admin", userId: member.userId }), "ok");
    assert.equal(auth.setRole({ role: "member", userId: only.userId }), "ok");
  });
});

test("改角色：被禁用的管理员不算可用，因此不构成恢复路径", async () => {
  await withAuth(async ({ auth, store }) => {
    const first = await auth.register({ password: PASSWORD, role: "admin", username: "root" });
    const second = await auth.register({ password: PASSWORD, role: "admin", username: "second" });

    auth.setDisabled(second.userId, true);
    assert.equal(
      auth.setRole({ role: "member", userId: first.userId }),
      "last_admin",
      "另一个管理员已被禁用，此时降级等于锁死",
    );

    auth.setDisabled(second.userId, false);
    assert.equal(auth.setRole({ role: "member", userId: first.userId }), "ok");
    assert.equal(store.getUser(first.userId)?.role, "member");
  });
});

test("改角色：不存在的用户 not_found，非法角色 invalid（都不写审计）", async () => {
  await withAuth(async ({ auth, audit }) => {
    assert.equal(auth.setRole({ role: "admin", userId: "missing" }), "not_found");
    assert.equal(auth.setRole({ role: "owner" as never, userId: "missing" }), "invalid");
    assert.equal(audit.filter((item) => item.detail?.reason === "role_changed").length, 0);
  });
});

// -----------------------------------------------
// 审计的可靠性边界
// -----------------------------------------------

test("审计写入失败不得让登录失败，但要交给观察点", async () => {
  const failures: unknown[] = [];
  const directory = await mkdtemp(join(tmpdir(), "luan-account-auth-auditfail-"));
  const store = createAccountsStore({ path: join(directory, "accounts.db") });
  const auth = createAccountAuthService({
    appendAudit: () => Promise.reject(new Error("audit sink down")),
    onAuditFailure: (error) => failures.push(error),
    store,
  });
  try {
    await auth.register({ password: PASSWORD, username: "alice" });
    const login = await auth.login({
      password: PASSWORD,
      throttleKey: "k",
      usernameOrEmail: "alice",
    });

    assert.equal(login.kind, "ok", "审计故障不该让登录不可用");
    await auth.flushAudit();
    assert.ok(failures.length >= 2, `注册与登录都应报告审计失败，实际 ${failures.length}`);
    assert.match((failures[0] as Error).message, /audit sink down/);
  } finally {
    store.close();
    await rm(directory, { force: true, recursive: true });
  }
});

test("flushAudit 幂等：等待全部在飞写入后再次调用不挂起", async () => {
  await withAuth(async ({ auth }) => {
    await auth.register({ password: PASSWORD, username: "alice" });
    for (let index = 0; index < 5; index += 1) {
      await auth.login({
        password: "bad password value",
        throttleKey: `k${index}`,
        usernameOrEmail: "alice",
      });
    }
    await auth.flushAudit();
    await auth.flushAudit();
  });
});

test("注册：用户可被登录，并留一条成员变更审计", async () => {
  await withAuth(async ({ auth, audit, store }) => {
    const user = await auth.register({
      email: "alice@example.com",
      password: PASSWORD,
      username: " Alice ",
    });

    assert.equal(user.username, "Alice", "原样保留用户输入的显示形式");
    assert.equal(store.countUsers(), 1);
    assert.equal(audit.filter((event) => event.detail?.reason === "user_registered").length, 1);
    // 大小写不敏感地登录。
    assert.equal(
      (await auth.login({ password: PASSWORD, throttleKey: "k", usernameOrEmail: "alice" })).kind,
      "ok",
    );
    assert.equal(
      (
        await auth.login({
          password: PASSWORD,
          throttleKey: "k",
          usernameOrEmail: "ALICE@EXAMPLE.COM",
        })
      ).kind,
      "ok",
    );
  });
});


// -----------------------------------------------
// SSO 直接签发会话（FR-9.8）
// -----------------------------------------------
test("SSO 签发：身份已由 IdP 验过，这里只发会话——但绝不放行被禁用的账号", async () => {
  await withAuth(async ({ audit, auth, store }) => {
    const user = await auth.register({ password: PASSWORD, username: "ada" });

    const issued = auth.issueSessionForUser({
      reason: "sso",
      source: "203.0.113.7",
      userId: user.userId,
      username: user.username,
    });
    assert.ok(issued, "正常账号必须能签发会话");
    // 令牌是真的会话令牌：能解析回同一个人（而不是一张"看起来像"的凭据）。
    assert.equal(auth.resolveSession(issued.token)?.user.userId, user.userId);
    // 审计里必须能分出"通过外部目录进来的"，否则事后答不出"谁还能登录"。
    const ssoLogin = audit.filter((event) => event.detail?.reason === "sso");
    assert.equal(ssoLogin.length, 1);
    assert.equal(ssoLogin[0]?.class, AuditEventClass.Login);
    assert.equal(ssoLogin[0]?.outcome, AuditOutcome.Succeeded);
    assert.equal(ssoLogin[0]?.actor, "203.0.113.7");

    // 停用是明确的管理动作：任何认证路径都不该绕过它（这里连审计原因都要能区分）。
    store.setDisabled(user.userId, true);
    assert.equal(
      auth.issueSessionForUser({
        reason: "sso",
        source: "203.0.113.7",
        userId: user.userId,
        username: user.username,
      }),
      undefined,
    );
    const denied = audit.filter((event) => event.detail?.reason === "sso_account_unavailable");
    assert.equal(denied.length, 1);
    assert.equal(denied[0]?.outcome, AuditOutcome.Denied);

    // 不存在的账号同样不发（服务层不区分"不存在"与"被禁用"，但都不签）。
    assert.equal(
      auth.issueSessionForUser({ reason: "sso", source: "x", userId: "missing", username: "missing" }),
      undefined,
    );
  });
});

test("SSO 签发：会话与其他登录路径共用同一处实现（过期时间、会话列表口径一致）", async () => {
  await withAuth(async ({ auth, store }) => {
    const user = await auth.register({ password: PASSWORD, username: "grace" });
    const issued = auth.issueSessionForUser({
      reason: "sso",
      source: "127.0.0.1",
      ttlMs: 60_000,
      userId: user.userId,
      username: user.username,
    });
    assert.ok(issued);
    // 会话行真的进了 store（`listSessions` 是管理端看到的同一份事实）。
    assert.equal(store.listSessions(user.userId).length, 1);
    assert.equal(store.listSessions(user.userId)[0]?.sessionId, issued.session.sessionId);

    // 撤销路径对 SSO 会话同样有效：停用即踢下线。
    store.setDisabled(user.userId, true);
    assert.equal(auth.resolveSession(issued.token), undefined);
  });
});
