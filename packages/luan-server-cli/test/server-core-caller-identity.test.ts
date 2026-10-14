import assert from "node:assert/strict";
import test from "node:test";
import { Hono } from "hono";
import type { AccountAuthService, AccountUser } from "@luan/services/node";
import type { ServerAdminCredential } from "../src/server-core/adminCredential.js";
import { CORE_SESSION_COOKIE_NAME } from "../src/server-core/authRoutes.js";
import {
  describeCoreCaller,
  resolveCoreCallerIdentity,
  type CoreCallerIdentity,
} from "../src/server-core/authGate.js";

/**
 * 调用者身份解析（FR-4.4 的前置）。
 *
 * 为什么单独测它：闸门此前只产出「是否放行」这个布尔，于是认证与授权被压成一件事——
 * 业务通道（`/ws`）拿到的是「过了闸门」，无从知道调用者是谁，也就无法按团队/角色
 * 过滤可见范围。把「是谁」解析出来是给业务通道做授权的前提。
 *
 * 这里只断言**身份**，不断言授权：`kind === "account"` 不代表这个账号能看任何工作区
 * （账号的 `role: "admin"` 不会自动带来任何团队角色）。
 */

const ACCOUNT_USER: AccountUser = {
  createdAt: 1,
  displayName: "Example User",
  role: "member",
  updatedAt: 2,
  userId: "user-1",
  username: "example",
} as AccountUser;

function credentialAccepting(token: string): ServerAdminCredential {
  return {
    credentialFilePath: "/tmp/credential.json",
    verify: (presented) => presented === token,
  };
}

function accountAuthResolving(
  token: string,
  user: AccountUser = ACCOUNT_USER,
): AccountAuthService {
  return {
    resolveSession: (presented) =>
      presented === token ? ({ session: { sessionId: "session-1" }, user } as never) : undefined,
  } as AccountAuthService;
}

/** 用一个最小 app 拿到真实的 hono Context，从而直接驱动身份解析。 */
async function resolveIdentity(params: {
  path?: string;
  cookie?: string;
  query?: string;
  authorization?: string;
  accountAuth?: AccountAuthService;
  adminToken?: string;
}): Promise<CoreCallerIdentity> {
  const app = new Hono();
  let identity: CoreCallerIdentity = { kind: "none" };
  app.get("/probe", (context) => {
    identity = resolveCoreCallerIdentity(context, {
      accountAuth: params.accountAuth,
      adminCredential: credentialAccepting(params.adminToken ?? "admin-token"),
    });
    return context.json({ ok: true });
  });
  const query = params.query === undefined ? "" : `?token=${encodeURIComponent(params.query)}`;
  await app.request(`/probe${query}`, {
    headers: {
      ...(params.cookie === undefined ? {} : { cookie: params.cookie }),
      ...(params.authorization === undefined ? {} : { authorization: params.authorization }),
    },
  });
  return identity;
}

test("共享凭据识别为 shared-root（破窗路径）", async () => {
  const identity = await resolveIdentity({ cookie: "luan_lite_token=admin-token" });

  assert.equal(identity.kind, "shared-root");
});

test("账号会话识别为 account，并带回用户身份", async () => {
  const identity = await resolveIdentity({
    accountAuth: accountAuthResolving("session-token"),
    cookie: `${CORE_SESSION_COOKIE_NAME}=session-token`,
  });

  assert.equal(identity.kind, "account");
  assert.equal(identity.kind === "account" ? identity.user.username : null, "example");
});

test("账号会话也接受 Authorization 头（账号会话不走 query/cookie 那条破窗路径）", async () => {
  const identity = await resolveIdentity({
    accountAuth: accountAuthResolving("session-token"),
    authorization: "Bearer session-token",
  });

  assert.equal(identity.kind, "account");
});

test("两种凭据并存时按 shared-root 处理（顺序即语义）", async () => {
  const identity = await resolveIdentity({
    accountAuth: accountAuthResolving("session-token"),
    cookie: `luan_lite_token=admin-token; ${CORE_SESSION_COOKIE_NAME}=session-token`,
  });

  assert.equal(identity.kind, "shared-root");
});

test("凭据都不对时是 none", async () => {
  const identity = await resolveIdentity({
    accountAuth: accountAuthResolving("session-token"),
    cookie: `${CORE_SESSION_COOKIE_NAME}=wrong-token`,
  });

  assert.equal(identity.kind, "none");
});

test("未接入账号体系时只认共享凭据", async () => {
  const identity = await resolveIdentity({ cookie: `${CORE_SESSION_COOKIE_NAME}=session-token` });

  assert.equal(identity.kind, "none");
});

test("身份不等于授权：member 账号照样只解析出 account", async () => {
  const identity = await resolveIdentity({
    accountAuth: accountAuthResolving(
      "session-token",
      { ...ACCOUNT_USER, role: "member", username: "viewer-ish" } as AccountUser,
    ),
    cookie: `${CORE_SESSION_COOKIE_NAME}=session-token`,
  });

  assert.equal(identity.kind, "account");
  assert.equal(identity.kind === "account" ? identity.user.role : null, "member");
});

test("审计主体口径：三种身份各自成串，未认证是 anonymous 而不是空", () => {
  // 分享读端点对匿名访客合法（持码即访问），所以「未认证」必须有一个**可检索的取值**；
  // 用空字符串会让「谁发布的」这类查询把匿名事件与缺失 actor 的事件混在一起。
  assert.equal(describeCoreCaller({ kind: "shared-root" }), "shared-root");
  assert.equal(
    describeCoreCaller({ kind: "account", user: ACCOUNT_USER } satisfies CoreCallerIdentity),
    "user-1",
  );
  assert.equal(describeCoreCaller({ kind: "none" }), "anonymous");
});
