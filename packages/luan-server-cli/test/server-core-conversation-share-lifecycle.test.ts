import assert from "node:assert/strict";
import test from "node:test";
import {
  CONVERSATION_SHARE_SCHEMA_VERSION,
  conversationShareRevokeRequestSchema,
  type ApiClient,
} from "@luan/shared";
import { ConversationShareHttpClient } from "@luan/services/node";
import { bearer, expectFailure, publishShare, withCoreServer } from "./helpers/shareTestHarness.js";
import { ERROR_CODES } from "../src/server-core/shareWire.js";
import { createShareReadThrottle } from "../src/server-core/shareReadThrottle.js";

/**
 * 撤销请求体走**客户端同一份出站 schema**：少 `schema_version` 会被服务端按 3203 拒掉，
 * 而这是有意的——撤销不可逆，宁可拒一个手写的请求体，也不要撤掉别的码。
 */
const revokeBody = (shareCode: string): string =>
  JSON.stringify(
    conversationShareRevokeRequestSchema.parse({
      schema_version: CONVERSATION_SHARE_SCHEMA_VERSION,
      share_code: shareCode,
    }),
  );

/**
 * 分享的生命周期（FR-4.8 的剩余三件）：撤销端点、读端点限流、private 的凭据化读取。
 *
 * 三件事放在一起是因为它们共用同一条判定——`mayManageShare`（发布者本人 / 管理员 / 共享凭据）。
 * private 用「能不能读」问它，撤销用「能不能删」问它；两份实现漂移的表现是
 * 「撤得掉但读不了」这类自相矛盾的边界。
 */

test("撤销：发布者（共享凭据）能撤，撤销后预览与制品都回到不存在", async () => {
  await withCoreServer(async (context) => {
    const shareCode = await publishShare(context, {
      accessMode: "public_readonly",
      clientRequestId: "req-revoke-ok",
    });
    assert.equal((await fetch(`${context.base}/shares/${shareCode}/preview`)).status, 200);

    const revoked = await fetch(`${context.base}/shares/revocations`, {
      body: JSON.stringify({ schema_version: 1, share_code: shareCode }),
      headers: { "content-type": "application/json", ...bearer(context.token) },
      method: "POST",
    });
    assert.equal(revoked.status, 200);
    assert.deepEqual((await revoked.json()) as unknown, {
      code: 0,
      data: { revoked: true, share_code: shareCode },
      msg: "",
    });

    // 撤销之后与「码不存在」不可区分：既没有内容，也不泄露"这里曾经有个分享"。
    await expectFailure(
      await fetch(`${context.base}/shares/${shareCode}/preview`),
      404,
      ERROR_CODES.not_found,
      "撤销后不得再读到内容",
    );
    // 再撤一次是 404，而不是「成功」——否则调用方无法区分"我撤掉了"和"它本来就不在"。
    await expectFailure(
      await fetch(`${context.base}/shares/revocations`, {
        body: revokeBody(shareCode),
        headers: { "content-type": "application/json", ...bearer(context.token) },
        method: "POST",
      }),
      404,
      ERROR_CODES.not_found,
      "重复撤销",
    );
  });
});

test("撤销：真实客户端 ConversationShareHttpClient 能撤掉自己发布的分享", async () => {
  await withCoreServer(async (context) => {
    const apiClient: ApiClient = {
      async request(input, init = {}) {
        const { body, headers, method } = init;
        return await fetch(input, { body, headers, method } as RequestInit);
      },
    };
    const client = new ConversationShareHttpClient({
      apiClient,
      baseUrl: context.base,
      tokenProvider: async () => context.token,
    });

    const shareCode = await publishShare(context, {
      accessMode: "public_readonly",
      clientRequestId: "req-revoke-client",
    });
    const result = await client.revokeShare(shareCode);
    assert.deepEqual(result, { share_code: shareCode, revoked: true });
    // 撤销后客户端读到的是「不存在」这一类的错误，而不是静默的空内容。
    await assert.rejects(
      () => client.getPreview(shareCode),
      (error: unknown) => {
        const kind = (error as { kind?: string }).kind;
        assert.equal(kind, "not_found");
        return true;
      },
    );
  });
});

test("撤销：写端点受凭据保护；非发布者的账号被拒 403 且分享仍然可读", async () => {
  await withCoreServer(
    async (context) => {
      const shareCode = await publishShare(context, {
        accessMode: "public_readonly",
        clientRequestId: "req-revoke-forbidden",
      });

      // 匿名与错误 bearer：闸门拦下（401），连 403 都不该给到。
      assert.equal(
        (
          await fetch(`${context.base}/shares/revocations`, {
            body: revokeBody(shareCode),
            headers: { "content-type": "application/json" },
            method: "POST",
          })
        ).status,
        401,
      );
      assert.equal(
        (
          await fetch(`${context.base}/shares/revocations`, {
            body: revokeBody(shareCode),
            headers: { "content-type": "application/json", ...bearer("wrong-token") },
            method: "POST",
          })
        ).status,
        401,
      );

      // 另一个账号（成员）能过闸门，但**不是发布者** → 403。
      const member = context.member;
      assert.ok(member, "这组断言需要账号体系");
      const login = await fetch(`${context.base}/api/auth/login`, {
        body: JSON.stringify({ password: member.password, usernameOrEmail: member.username }),
        headers: { "content-type": "application/json" },
        method: "POST",
      });
      assert.equal(login.status, 200);
      const { token: memberToken } = (await login.json()) as { token: string };

      await expectFailure(
        await fetch(`${context.base}/shares/revocations`, {
          body: revokeBody(shareCode),
          headers: { "content-type": "application/json", ...bearer(memberToken) },
          method: "POST",
        }),
        403,
        ERROR_CODES.forbidden,
        "非发布者不得撤销",
      );
      // 被拒之后分享仍在：拒绝不能是"半个执行"。
      assert.equal((await fetch(`${context.base}/shares/${shareCode}/preview`)).status, 200);
    },
    { withAccounts: true },
  );
});

test("private：发布者凭据可读，其他人与匿名一律按不存在", async () => {
  await withCoreServer(
    async (context) => {
      const shareCode = await publishShare(context, {
        accessMode: "private",
        clientRequestId: "req-private-read",
        title: "私密",
      });

      // 匿名：和"码不存在"完全同形（这不是权限不足，而是"这里没有东西"）。
      await expectFailure(
        await fetch(`${context.base}/shares/${shareCode}/preview`),
        404,
        ERROR_CODES.not_found,
        "匿名读 private",
      );

      // 发布者本人（共享凭据）：能读——private 的语义是"只有我和运维能看"。
      const asPublisher = await fetch(`${context.base}/shares/${shareCode}/preview`, {
        headers: bearer(context.token),
      });
      assert.equal(asPublisher.status, 200);
      const body = (await asPublisher.json()) as { data: { share: { access_mode: string } } };
      assert.equal(body.data.share.access_mode, "private");

      // 另一个账号：过得了闸门但读不到，仍然是 404（确认存在本身就是泄露）。
      const member = context.member;
      assert.ok(member, "这组断言需要账号体系");
      const login = await fetch(`${context.base}/api/auth/login`, {
        body: JSON.stringify({ password: member.password, usernameOrEmail: member.username }),
        headers: { "content-type": "application/json" },
        method: "POST",
      });
      assert.equal(login.status, 200);
      const { token: memberToken } = (await login.json()) as { token: string };
      await expectFailure(
        await fetch(`${context.base}/shares/${shareCode}/preview`, {
          headers: bearer(memberToken),
        }),
        404,
        ERROR_CODES.not_found,
        "别人读 private",
      );
    },
    { withAccounts: true },
  );
});

test("读端点限流：超过阈值返回 429 与 Retry-After（业务码 3002 = rate_limited）", async () => {
  await withCoreServer(async (context) => {
    const shareCode = await publishShare(context, {
      accessMode: "public_readonly",
      clientRequestId: "req-read-throttle",
    });

    // 默认上限 120/60s。第 121 次必须被拒，并且带可执行的 Retry-After。
    let throttled: Response | undefined;
    for (let index = 0; index < 121 && throttled === undefined; index += 1) {
      const response = await fetch(`${context.base}/shares/${shareCode}/preview`);
      if (response.status === 429) throttled = response;
      else assert.equal(response.status, 200, `第 ${index + 1} 次读不该被拒`);
    }
    assert.ok(throttled, "超过窗口上限必须出现 429");
    assert.equal(((await throttled.json()) as { code: number }).code, ERROR_CODES.rate_limited);
    const retryAfter = Number(throttled.headers.get("retry-after"));
    assert.ok(
      Number.isFinite(retryAfter) && retryAfter >= 1,
      `Retry-After 必须是正整数秒：${retryAfter}`,
    );
  });
});

test("限流器：按来源隔离，窗口到期后重新计数", () => {
  let now = 1_700_000_000_000;
  const throttle = createShareReadThrottle({ maxRequests: 2, windowMs: 1000 }, () => now);

  assert.equal(throttle.check("a").allowed, true);
  assert.equal(throttle.check("a").allowed, true);
  const denied = throttle.check("a");
  assert.equal(denied.allowed, false);
  assert.ok((denied.retryAfterMs ?? 0) > 0, "被拒时必须给出还要等多久");

  // 另一个来源不受影响：否则一个吵的客户端会把所有人限死。
  assert.equal(throttle.check("b").allowed, true);

  now += 1000;
  assert.equal(throttle.check("a").allowed, true, "窗口到期后重新计数");
});
