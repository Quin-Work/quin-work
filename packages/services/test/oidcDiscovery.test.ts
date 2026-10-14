import assert from "node:assert/strict";
import test from "node:test";
import {
  OIDC_JWKS_TTL_MS,
  createOidcMetadataCache,
  planSsoAccount,
  type OidcFetch,
  type OidcFetchResponse,
} from "@luan/services/sso";

/**
 * 发现文档/JWKS 的缓存与刷新（FR-9.8）、SSO 身份到本地账号的映射（FR-9.8）。
 *
 * 缓存这块测三件真实会出事的：**并发只打一个请求**（否则 IdP 限流会让登录集体失败）、
 * **失败不缓存**（一次抖动不该变成一分钟不可用）、**轮换后能强制刷新**（否则 IdP 换密钥
 * 就等于所有人登录失败，而且看起来像"令牌是伪造的"）。
 *
 * 映射这块测的是安全规则：未验证邮箱不得登录、被禁用账号不得被 SSO 绕过、自动开户只给 member。
 */

const ISSUER = "https://idp.example.com";

function jsonResponse(value: unknown, status = 200): OidcFetchResponse {
  return { json: async () => value, status };
}

function discoveryDocument(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    authorization_endpoint: `${ISSUER}/authorize`,
    code_challenge_methods_supported: ["S256"],
    issuer: ISSUER,
    jwks_uri: `${ISSUER}/jwks`,
    response_types_supported: ["code"],
    token_endpoint: `${ISSUER}/token`,
    ...overrides,
  };
}

interface FetchLog {
  readonly calls: string[];
  readonly fake: OidcFetch;
}

function loggingFetch(handler: (url: string) => OidcFetchResponse | Promise<OidcFetchResponse>): FetchLog {
  const calls: string[] = [];
  return {
    calls,
    fake: async (url) => {
      calls.push(url);
      return await handler(url);
    },
  };
}

test("发现文档缓存：TTL 内不再请求；TTL 过后重新取", async () => {
  let now = 1_000;
  const log = loggingFetch(() => jsonResponse(discoveryDocument()));
  const cache = createOidcMetadataCache({ fetch: log.fake, issuer: ISSUER, now: () => now });

  const first = await cache.discovery();
  assert.equal(first.ok, true);
  assert.equal(log.calls.length, 1);

  await cache.discovery();
  assert.equal(log.calls.length, 1, "TTL 内必须命中缓存");

  now += 13 * 60 * 60 * 1000;
  await cache.discovery();
  assert.equal(log.calls.length, 2);
});

test("并发只打一个请求（single-flight）：冷启动后的并发登录不该打出 N 个请求", async () => {
  const log = loggingFetch(async () => {
    await new Promise((resolve) => setTimeout(resolve, 5));
    return jsonResponse(discoveryDocument());
  });
  const cache = createOidcMetadataCache({ fetch: log.fake, issuer: ISSUER });

  const results = await Promise.all([cache.discovery(), cache.discovery(), cache.discovery()]);
  assert.equal(results.every((result) => result.ok), true);
  assert.equal(log.calls.length, 1);
});

test("失败不缓存：一次抖动不能让随后一分钟的登录全部失败", async () => {
  let fail = true;
  const log = loggingFetch(() =>
    fail ? jsonResponse({ error: "boom" }, 500) : jsonResponse(discoveryDocument()),
  );
  const cache = createOidcMetadataCache({ fetch: log.fake, issuer: ISSUER });

  const first = await cache.discovery();
  assert.equal(first.ok, false);
  if (!first.ok) assert.match(first.reason, /500/u);

  fail = false;
  const second = await cache.discovery();
  assert.equal(second.ok, true);
  assert.equal(log.calls.length, 2, "失败的那次不能进缓存");
});

test("刷新失败时用旧值兜底并标 stale；超过宽限期则暴露为失败", async () => {
  let now = 1_000;
  let fail = false;
  const log = loggingFetch(() =>
    fail ? jsonResponse({ error: "boom" }, 503) : jsonResponse(discoveryDocument()),
  );
  const diagnostics: string[] = [];
  const cache = createOidcMetadataCache({
    fetch: log.fake,
    issuer: ISSUER,
    now: () => now,
    onDiagnostic: (event) => diagnostics.push(`${event.level}:${event.message}`),
  });

  assert.equal((await cache.discovery()).ok, true);

  fail = true;
  now += 13 * 60 * 60 * 1000;
  const stale = await cache.discovery();
  assert.equal(stale.ok, true);
  if (stale.ok) assert.equal(stale.stale, true, "网络故障时应继续用缓存但标明 stale");
  assert.equal(diagnostics.length, 1);
  assert.match(diagnostics[0] as string, /^warn:/u);

  // 到了宽限期之外，长期故障必须暴露：不能永远靠旧值假装健康。
  now += 25 * 60 * 60 * 1000;
  const expired = await cache.discovery();
  assert.equal(expired.ok, false);
});

test("JWKS：先拿发现文档，再取密钥；强制刷新受最小间隔保护", async () => {
  let now = 1_000;
  const log = loggingFetch((url) =>
    url.endsWith("/jwks") ? jsonResponse({ keys: [{ kty: "RSA", kid: "k1", n: "n", e: "AQAB" }] }) : jsonResponse(discoveryDocument()),
  );
  const cache = createOidcMetadataCache({ fetch: log.fake, issuer: ISSUER, now: () => now });

  const first = await cache.jwks();
  assert.equal(first.ok, true);
  if (first.ok) {
    assert.equal(first.refreshed, true);
    assert.equal(first.keys.length, 1);
  }
  assert.deepEqual(log.calls, [`${ISSUER}/.well-known/openid-configuration`, `${ISSUER}/jwks`]);

  // TTL 内：不刷新，`refreshed:false` 让调用方知道"没真的去取"。
  const cached = await cache.jwks();
  assert.equal(cached.ok, true);
  if (cached.ok) assert.equal(cached.refreshed, false);

  // 立刻强制刷新：受最小间隔保护，仍然不请求。
  const throttled = await cache.jwks({ forceRefresh: true });
  assert.equal(throttled.ok, true);
  if (throttled.ok) assert.equal(throttled.refreshed, false, "最小间隔内不得真的去取");
  assert.equal(log.calls.length, 2);

  // 过了最小间隔再强制刷新：这才是密钥轮换后重试验签该走的路。
  now += 31 * 1000;
  const forceFetched = await cache.jwks({ forceRefresh: true });
  assert.equal(forceFetched.ok, true);
  if (forceFetched.ok) assert.equal(forceFetched.refreshed, true);
  assert.equal(log.calls.length, 3);

  now += OIDC_JWKS_TTL_MS + 1;
  await cache.jwks();
  assert.equal(log.calls.length, 4, "TTL 过后自动刷新");
});

test("JWKS 结构不对（没有 keys、或全部条目非法）时报错，而不是「没有密钥地继续」", async () => {
  const log = loggingFetch((url) =>
    url.endsWith("/jwks") ? jsonResponse({ keys: [{ nope: true }] }) : jsonResponse(discoveryDocument()),
  );
  const cache = createOidcMetadataCache({ fetch: log.fake, issuer: ISSUER });
  const result = await cache.jwks();
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.reason, /密钥/u);
});

test("映射：邮箱缺失、显式未验证、本地已禁用 —— 三条都必须拒绝", () => {
  const lookup = () => undefined;
  assert.equal(planSsoAccount({ autoProvision: true, findUserByLogin: lookup, identity: { subject: "s" }, issuer: ISSUER }).kind, "reject");
  assert.equal(
    planSsoAccount({
      autoProvision: true,
      findUserByLogin: lookup,
      identity: { email: "a@example.com", emailVerified: false, subject: "s" },
      issuer: ISSUER,
    }).kind,
    "reject",
  );
  const disabled = planSsoAccount({
    autoProvision: true,
    findUserByLogin: () => ({ disabled: true, userId: "u1" }),
    identity: { email: "a@example.com", subject: "s" },
    issuer: ISSUER,
  });
  assert.equal(disabled.kind, "reject");
  if (disabled.kind === "reject") assert.match(disabled.reason, /禁用/u);
});

test("映射：email_verified 未声明不算未验证（Entra 默认不发这个声明）", () => {
  const plan = planSsoAccount({
    autoProvision: true,
    findUserByLogin: () => ({ disabled: false, userId: "u1" }),
    identity: { email: "ada@example.com", subject: "s" },
    issuer: ISSUER,
  });
  assert.equal(plan.kind, "link");
  if (plan.kind === "link") assert.equal(plan.userId, "u1");
});

test("映射：自动开户用邮箱本地部分作为用户名；撞车时补确定性的 subject 后缀", () => {
  const fresh = planSsoAccount({
    autoProvision: true,
    findUserByLogin: () => undefined,
    identity: { email: "Ada.Lovelace+work@example.com", name: "Ada", subject: "idp-1" },
    issuer: ISSUER,
  });
  assert.equal(fresh.kind, "provision");
  if (fresh.kind === "provision") {
    // `+work` 与非字母字符都要被收敛掉，否则用户名里会出现账号层不接受的字符。
    assert.equal(fresh.username, "ada.lovelace-work");
    assert.equal(fresh.email, "Ada.Lovelace+work@example.com");
    assert.equal(fresh.displayName, "Ada");
  }

  // 同一个本地用户名已被**别人**占用：补后缀，且同一 (issuer, subject) 每次都得到同一个名字。
  const collision = (subject: string) =>
    planSsoAccount({
      autoProvision: true,
      findUserByLogin: (login) => (login === "ada.lovelace-work" ? { disabled: false, userId: "other" } : undefined),
      identity: { email: "ada.lovelace+work@example.com", subject },
      issuer: ISSUER,
    });
  const first = collision("idp-1");
  const again = collision("idp-1");
  const other = collision("idp-2");
  assert.equal(first.kind, "provision");
  if (first.kind === "provision" && again.kind === "provision" && other.kind === "provision") {
    assert.match(first.username, /^ada\.lovelace-work-[0-9a-f]{8}$/u);
    assert.equal(first.username, again.username, "同一身份必须得到同一个用户名");
    assert.notEqual(first.username, other.username, "不同身份必须能区分开");
  }
});

test("映射：未开启自动开户时给出可执行的下一步，而不是只说失败", () => {
  const plan = planSsoAccount({
    autoProvision: false,
    findUserByLogin: () => undefined,
    identity: { email: "new@example.com", subject: "s" },
    issuer: ISSUER,
  });
  assert.equal(plan.kind, "reject");
  if (plan.kind === "reject") {
    assert.match(plan.reason, /自动开户/u);
    assert.match(plan.reason, /管理员/u);
  }
});
