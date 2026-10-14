import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createAuthThrottle } from "@quin/services";
import { createAccountAuthService, createAccountsStore } from "@quin/services/node";
import { resolveServerAdminCredential } from "../../src/server-core/adminCredential.js";
import { createCoreHttpServer } from "../../src/server-core/http.js";
import { INVITE_REDEEM_PATH } from "../../src/server-core/teamRoutes.js";

/**
 * 邀请端点测试的公共装置（FR-5.2）。
 *
 * 拆出来的理由与分享那份一样：邀请的用例从"提权面"一直铺到"邮件绑定 / 待接受状态"，
 * 每个用例都要一套真起 Core + 真登录的装置；抄一份必然漂移。
 */

export const PASSWORD = "correct horse battery staple";

export interface InviteTestHarness {
  base: string;
  close: () => Promise<void>;
  login: (username: string) => Promise<string>;
  userIdOf: (username: string) => string | undefined;
}

export async function withInviteServer<T>(
  run: (harness: InviteTestHarness) => Promise<T>,
): Promise<T> {
  const configDir = await mkdtemp(join(tmpdir(), "quin-invites-"));
  const credential = await resolveServerAdminCredential({ configDir, env: {} });
  void (await readFile(join(configDir, "server-admin-token.txt"), "utf8"));

  const store = createAccountsStore({ path: join(configDir, "accounts.db") });
  const accountAuth = createAccountAuthService({
    onAuditFailure: () => undefined,
    store,
    throttle: createAuthThrottle({
      baseCooldownMs: 1_000,
      maxCooldownMs: 1_000,
      maxConsecutiveFailures: 50,
    }),
  });
  // `invitee` 带邮箱：邮箱绑定的用例需要它；其余账号故意**不填**邮箱——那正是
  // 「拿不到邮箱不能成为绕过绑定的理由」这条断言的对照组。
  for (const [username, email] of [
    ["owner", undefined],
    ["member", undefined],
    ["invitee", "invitee@example.com"],
    ["outsider", undefined],
  ] as const) {
    await accountAuth.register({
      ...(email ? { email } : {}),
      password: PASSWORD,
      username,
    });
  }

  const server = await createCoreHttpServer(
    {} as never,
    {
      accountAuth,
      adminCredential: credential,
      host: "0.0.0.0",
      teamRepository: store.teams,
    } as never,
  );
  const base = `http://127.0.0.1:${server.port}`;

  const login = async (username: string): Promise<string> => {
    const response = await fetch(`${base}/api/auth/login`, {
      body: JSON.stringify({ password: PASSWORD, usernameOrEmail: username }),
      headers: { "content-type": "application/json" },
      method: "POST",
    });
    assert.equal(response.status, 200, `登录失败：${username}`);
    return ((await response.json()) as { token: string }).token;
  };

  try {
    return await run({
      base,
      close: server.close,
      login,
      userIdOf: (username) => store.listUsers().find((user) => user.username === username)?.userId,
    });
  } finally {
    await server.close();
    store.close();
    await rm(configDir, { force: true, recursive: true });
  }
}

export const asSession = (token: string) => ({ authorization: `Bearer ${token}` });

export const post = (
  base: string,
  path: string,
  headers: Record<string, string>,
  body: unknown = {},
) =>
  fetch(`${base}${path}`, {
    body: JSON.stringify(body),
    headers: { "content-type": "application/json", ...headers },
    method: "POST",
  });

export const get = (base: string, path: string, headers: Record<string, string> = {}) =>
  fetch(`${base}${path}`, { headers });

/** 建团队，并把 `member` 账号加成 member，返回 teamId。 */
export async function seedTeam(
  base: string,
  ownerHeaders: Record<string, string>,
  userIds: Record<string, string | undefined>,
): Promise<string> {
  const teamResponse = await post(base, "/api/teams", ownerHeaders, { name: "Alpha" });
  assert.equal(teamResponse.status, 201);
  const teamId = ((await teamResponse.json()) as { team: { teamId: string } }).team.teamId;

  // 把 `member` 账号加成团队成员——「已是成员」那条用例需要它。
  const added = await post(base, `/api/teams/${teamId}/members`, ownerHeaders, {
    role: "member",
    userId: userIds.memberAccount,
  });
  assert.equal(added.status, 201);
  return teamId;
}

export const createInvite = (
  base: string,
  teamId: string,
  headers: Record<string, string>,
  body: unknown,
) => post(base, `/api/teams/${teamId}/invites`, headers, body);

export { INVITE_REDEEM_PATH };
