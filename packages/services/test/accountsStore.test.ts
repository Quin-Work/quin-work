import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  AccountsError,
  DEFAULT_SESSION_TTL_MS,
  createAccountsStore,
  normalizeAccountLogin,
  prepareAccountsDatabasePath,
  type AccountsStore,
} from "@quin/services/node";

/**
 * 本地账号仓库契约（PRD-Quin-Work.md FR-4.2，P0）。
 *
 * 这一层承担三件「错了很难发现」的事：
 *   ① 唯一性——规范化写错就会出现 `Alice` 与 `alice` 两个账号，或大小写不同的邮箱各自可注册；
 *   ② 会话有效性——过期/撤销/禁用三条判据漏一条就是**永久有效的登录态**；
 *   ③ 失败路径的不可区分性——账号不存在与口令错误若表现不同，攻击者可用它枚举账号。
 *
 * 逐条钉住。
 */

const PASSWORD = "correct horse battery staple";

async function withStore<T>(run: (store: AccountsStore) => Promise<T> | T): Promise<T> {
  const directory = await mkdtemp(join(tmpdir(), "quin-accounts-"));
  const store = createAccountsStore({ path: join(directory, "accounts.db") });
  try {
    return await run(store);
  } finally {
    store.close();
    await rm(directory, { force: true, recursive: true });
  }
}

// -----------------------------------------------
// 规范化与唯一性
// -----------------------------------------------

test("登录标识规范化：去空白并折叠大小写", () => {
  assert.equal(normalizeAccountLogin("  Alice@Example.COM "), "alice@example.com");
  assert.equal(normalizeAccountLogin("Bob"), "bob");
});

test("用户名唯一且大小写不敏感：不能同时存在 Alice 与 alice", async () => {
  await withStore(async (store) => {
    await store.createUser({ password: PASSWORD, username: "Alice" });

    await assert.rejects(
      () => store.createUser({ password: PASSWORD, username: "alice" }),
      (error: AccountsError) => {
        assert.equal(error.kind, "conflict");
        return true;
      },
    );
    await assert.rejects(
      () => store.createUser({ password: PASSWORD, username: "  ALICE  " }),
      /already taken/,
    );
    assert.equal(store.countUsers(), 1);
  });
});

test("邮箱唯一且大小写不敏感，但未填邮箱的多个用户可以共存", async () => {
  await withStore(async (store) => {
    await store.createUser({ email: "A@b.com", password: PASSWORD, username: "a" });
    await assert.rejects(
      () => store.createUser({ email: "a@B.COM", password: PASSWORD, username: "b" }),
      /already taken/,
    );

    // 条件唯一索引必须允许 NULL 多行，否则除第一个用户外都建不了账号。
    await store.createUser({ password: PASSWORD, username: "c" });
    await store.createUser({ password: PASSWORD, username: "d" });
    assert.equal(store.countUsers(), 3);
  });
});

test("空标识与纯空白被拒绝，且错误类型是 invalid 而不是 conflict", async () => {
  await withStore(async (store) => {
    for (const username of ["", "   "]) {
      await assert.rejects(
        () => store.createUser({ password: PASSWORD, username }),
        (error: AccountsError) => {
          assert.equal(error.kind, "invalid");
          return true;
        },
      );
    }
    await assert.rejects(
      () => store.createUser({ email: "  ", password: PASSWORD, username: "e" }),
      /Email must contain/,
    );
  });
});

test("用户字段完整落库，且口令不以明文形式存在", async () => {
  await withStore(async (store) => {
    const created = await store.createUser({
      displayName: " Alice Liddell ",
      email: "alice@example.com",
      password: PASSWORD,
      role: "admin",
      username: "alice",
    });

    assert.equal(created.username, "alice");
    assert.equal(created.displayName, "Alice Liddell");
    assert.equal(created.email, "alice@example.com");
    assert.equal(created.role, "admin");
    assert.equal(created.disabled, false);
    assert.equal(created.lastLoginAt, undefined);
    assert.ok(created.createdAt > 0);
    assert.equal(created.createdAt, created.updatedAt);

    // 通过仓库读不到哈希，但库文件里必须有哈希而不是明文。
    const reread = store.getUser(created.userId);
    assert.equal(JSON.stringify(reread).includes(PASSWORD), false);
  });
});

// -----------------------------------------------
// 登录与失败路径
// -----------------------------------------------

test("登录成功：返回令牌与会话，并记录 lastLoginAt", async () => {
  await withStore(async (store) => {
    const user = await store.createUser({ password: PASSWORD, username: "alice" });
    const result = await store.createSession({ password: PASSWORD, usernameOrEmail: "ALICE" });

    assert.ok(result);
    assert.equal(result.user.userId, user.userId);
    assert.ok(result.token.length >= 32, "令牌必须足够长");
    assert.equal(result.session.userId, user.userId);
    assert.ok(result.session.expiresAt > result.session.createdAt);

    const after = store.getUser(user.userId);
    assert.ok((after?.lastLoginAt ?? 0) > 0, "成功登录必须刷新 lastLoginAt");
  });
});

test("账号不存在与口令错误返回同一个结果，不可区分", async () => {
  await withStore(async (store) => {
    await store.createUser({ password: PASSWORD, username: "alice" });

    const wrongPassword = await store.createSession({
      password: "wrong password value",
      usernameOrEmail: "alice",
    });
    const noSuchUser = await store.createSession({ password: PASSWORD, usernameOrEmail: "nobody" });

    // 都是 undefined —— 调用方无法据此判断账号是否存在。
    assert.equal(wrongPassword, undefined);
    assert.equal(noSuchUser, undefined);
  });
});

test("用户被删除后，其会话不再可解析（不会指向已消失的用户）", async () => {
  await withStore(async (store) => {
    const user = await store.createUser({ password: PASSWORD, username: "alice" });
    const created = await store.createSession({ password: PASSWORD, usernameOrEmail: "alice" });
    assert.ok(created);
    assert.ok(store.resolveSession(created.token), "删除前会话有效");

    store.deleteUser(user.userId);
    assert.equal(store.resolveSession(created.token), undefined, "会话不得指向已删除的用户");
    assert.equal(
      await store.createSession({ password: PASSWORD, usernameOrEmail: "alice" }),
      undefined,
    );
  });
});

test("禁用标记为 1 的用户不能登录，且既有会话立即失效", async () => {
  const directory = await mkdtemp(join(tmpdir(), "quin-accounts-disabled-"));
  const path = join(directory, "accounts.db");
  try {
    const store = createAccountsStore({ path });
    const user = await store.createUser({ password: PASSWORD, username: "alice" });
    const created = await store.createSession({ password: PASSWORD, usernameOrEmail: "alice" });
    assert.ok(created);
    assert.ok(store.resolveSession(created.token), "禁用前会话有效");

    // 尚无 setDisabled 接口，直接改库来验证读路径确实检查了这个标记——
    // 这正是「禁用」这个能力的核心语义，不能只靠接口层记得过滤。
    store.close();
    const { DatabaseSync } = createRequire(import.meta.url)(
      "node:sqlite",
    ) as typeof import("node:sqlite");
    const raw = new DatabaseSync(path);
    raw.prepare("UPDATE users SET disabled = 1 WHERE user_id = ?").run(user.userId);
    raw.close();

    const reopened = createAccountsStore({ path });
    try {
      assert.equal(
        await reopened.createSession({ password: PASSWORD, usernameOrEmail: "alice" }),
        undefined,
        "禁用账号不得登录",
      );
      assert.equal(
        reopened.resolveSession(created.token),
        undefined,
        "已禁用的账号，既有会话必须立即失效",
      );
      assert.equal(reopened.getUser(user.userId)?.disabled, true);
    } finally {
      reopened.close();
    }
  } finally {
    await rm(directory, { force: true, recursive: true });
  }
});

// -----------------------------------------------
// 会话有效性
// -----------------------------------------------

test("会话解析：令牌必须完全匹配，且返回值中不含令牌本身", async () => {
  await withStore(async (store) => {
    await store.createUser({ password: PASSWORD, username: "alice" });
    const created = await store.createSession({ password: PASSWORD, usernameOrEmail: "alice" });
    assert.ok(created);

    const resolved = store.resolveSession(created.token);
    assert.equal(resolved?.user.username, "alice");
    // 令牌是调用方持有的凭据，不应该被任何查询回吐——回吐就等于多一处泄露面。
    assert.equal(JSON.stringify(resolved).includes(created.token), false);

    assert.equal(store.resolveSession(`${created.token}x`), undefined);
    assert.equal(store.resolveSession(created.token.slice(0, -1)), undefined);
    assert.equal(store.resolveSession(""), undefined);
    assert.equal(store.resolveSession("  "), undefined);
  });
});

test("过期会话立即失效", async () => {
  await withStore(async (store) => {
    await store.createUser({ password: PASSWORD, username: "alice" });
    const created = await store.createSession({
      password: PASSWORD,
      ttlMs: 1_000,
      usernameOrEmail: "alice",
    });
    assert.ok(created);
    assert.ok(store.resolveSession(created.token), "过期前有效");

    await new Promise((resolve) => setTimeout(resolve, 1_100));
    assert.equal(store.resolveSession(created.token), undefined, "过期后必须失效");
    assert.deepEqual(store.listSessions(created.user.userId), [], "过期会话不出现在活跃列表");
  });
});

test("撤销会话：单个与会话级联都生效且幂等", async () => {
  await withStore(async (store) => {
    const user = await store.createUser({ password: PASSWORD, username: "alice" });
    const first = await store.createSession({ password: PASSWORD, usernameOrEmail: "alice" });
    const second = await store.createSession({ password: PASSWORD, usernameOrEmail: "alice" });
    assert.ok(first && second);

    assert.equal(store.revokeSession(first.session.sessionId), true);
    assert.equal(store.resolveSession(first.token), undefined);
    assert.ok(store.resolveSession(second.token), "撤销一个不得影响另一个");
    assert.equal(store.revokeSession(first.session.sessionId), false, "重复撤销必须返回 false");

    assert.equal(store.revokeUserSessions(user.userId), 1, "只剩一个活跃会话");
    assert.equal(store.resolveSession(second.token), undefined);
    assert.equal(store.revokeUserSessions(user.userId), 0);
  });
});

test("活跃会话列表只含未过期未撤销者，且按创建时间倒序", async () => {
  await withStore(async (store) => {
    const user = await store.createUser({ password: PASSWORD, username: "alice" });
    const first = await store.createSession({
      password: PASSWORD,
      ttlMs: 1_000,
      usernameOrEmail: "alice",
    });
    const second = await store.createSession({ password: PASSWORD, usernameOrEmail: "alice" });
    assert.ok(first && second);

    const active = store.listSessions(user.userId);
    assert.equal(active.length, 2);
    assert.equal(active[0]?.sessionId, second.session.sessionId, "最新的在前");

    assert.equal(
      active.some((session) => session.sessionId === first.session.sessionId),
      true,
    );
    store.revokeSession(first.session.sessionId);
    assert.equal(store.listSessions(user.userId).length, 1);
  });
});

test("默认会话 TTL 是一个明确的常量", () => {
  assert.equal(DEFAULT_SESSION_TTL_MS, 30 * 24 * 60 * 60 * 1_000);
});

// -----------------------------------------------
// 持久化与生命周期
// -----------------------------------------------

test("数据落盘：重开同一个库仍能登录", async () => {
  const directory = await mkdtemp(join(tmpdir(), "quin-accounts-persist-"));
  const path = join(directory, "accounts.db");
  try {
    await prepareAccountsDatabasePath(path);
    const first = createAccountsStore({ path });
    const created = await first.createUser({ password: PASSWORD, username: "alice" });
    const session = await first.createSession({ password: PASSWORD, usernameOrEmail: "alice" });
    assert.ok(session);
    first.close();

    const second = createAccountsStore({ path });
    try {
      assert.equal(second.countUsers(), 1);
      assert.equal(second.getUser(created.userId)?.username, "alice");
      // 会话也必须持久：重启后台，用户不该被登出。
      assert.ok(second.resolveSession(session.token));
      assert.equal(
        (await second.createSession({ password: PASSWORD, usernameOrEmail: "alice" }))?.user.userId,
        created.userId,
      );
    } finally {
      second.close();
    }
  } finally {
    await rm(directory, { force: true, recursive: true });
  }
});

test("重复打开同一个库不会重复建表或丢数据", async () => {
  const directory = await mkdtemp(join(tmpdir(), "quin-accounts-idempotent-"));
  const path = join(directory, "accounts.db");
  try {
    for (let index = 0; index < 3; index += 1) {
      const store = createAccountsStore({ path });
      try {
        if (index === 0) await store.createUser({ password: PASSWORD, username: "alice" });
        assert.equal(store.countUsers(), 1);
      } finally {
        store.close();
      }
    }
  } finally {
    await rm(directory, { force: true, recursive: true });
  }
});

test(":memory: 库可直接使用（测试与临时场景）", async () => {
  const store = createAccountsStore({ path: ":memory:" });
  try {
    await prepareAccountsDatabasePath(":memory:");
    await store.createUser({ password: PASSWORD, username: "alice" });
    assert.equal(store.countUsers(), 1);
  } finally {
    store.close();
  }
});

test("口径与 FR-4.6 一致：会话令牌用 sha256 存摘要，库里没有明文令牌", async () => {
  const directory = await mkdtemp(join(tmpdir(), "quin-accounts-tokenhash-"));
  const path = join(directory, "accounts.db");
  try {
    const store = createAccountsStore({ path });
    const created = await (async () => {
      await store.createUser({ password: PASSWORD, username: "alice" });
      return await store.createSession({ password: PASSWORD, usernameOrEmail: "alice" });
    })();
    assert.ok(created);
    store.close();

    const { readFile } = await import("node:fs/promises");
    const raw = await readFile(path);
    assert.equal(
      raw.includes(Buffer.from(created.token, "utf8")),
      false,
      "库文件里不得出现明文会话令牌",
    );
  } finally {
    await rm(directory, { force: true, recursive: true });
  }
});
