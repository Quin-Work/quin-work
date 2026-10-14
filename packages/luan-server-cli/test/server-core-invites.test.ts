import assert from "node:assert/strict";
import test from "node:test";
import {
  INVITE_REDEEM_PATH,
  asSession,
  createInvite,
  get,
  post,
  seedTeam as seed,
  withInviteServer as withServer,
} from "./helpers/inviteTestHarness.js";

/**
 * 邀请码契约（PRD-Luan-Work.md FR-5.2，P0）。
 *
 * 这一层有两个真实的提权面，都必须钉住：
 *   ① **`owner` 不能被邀请**——否则邀请码就是提权工具；
 *   ② **不得授出高于自己的角色**——否则 member 邀请一个 admin 就完成了自我复制。
 *
 * 另有两条「不该有反馈」的性质：兑换失败不区分原因（差异是给爆破者的反馈）、
 * 列表里不出现明文码（库里本来就只有摘要）。
 *
 * 装置在 `./helpers/inviteTestHarness.ts`（真起 Core + 真登录）。
 */

// -----------------------------------------------
// 提权面
// -----------------------------------------------

test("不接受 owner 角色的邀请——否则邀请码就是提权工具", async () => {
  await withServer(async ({ base, login, userIdOf }) => {
    const owner = asSession(await login("owner"));
    const teamId = await seed(base, owner, {
      invitee: userIdOf("invitee"),
      memberAccount: userIdOf("member"),
    });

    const rejected = await createInvite(base, teamId, owner, { role: "owner" });
    assert.equal(rejected.status, 400);
    assert.match(
      String(((await rejected.json()) as { error?: string }).error),
      /admin, member or viewer/,
    );
  });
});

test("不得授出高于自己的角色：member 连创建邀请的权限都没有", async () => {
  await withServer(async ({ base, login, userIdOf }) => {
    const owner = asSession(await login("owner"));
    const member = asSession(await login("member"));
    const teamId = await seed(base, owner, {
      invitee: userIdOf("invitee"),
      memberAccount: userIdOf("member"),
    });

    // member 没有 manage_members，所以整条路径都不可达。
    assert.equal((await createInvite(base, teamId, member, { role: "viewer" })).status, 404);

    // admin 有 manage_members，**允许**邀请同级（admin）；拒绝的是越级与 owner。
    const inviteeId = userIdOf("invitee") as string;
    // 先成为成员，再升为 admin（不能直接改非成员的角色）。
    assert.equal(
      (
        await post(base, `/api/teams/${teamId}/members`, owner, {
          role: "member",
          userId: inviteeId,
        })
      ).status,
      201,
    );
    assert.equal(
      (await post(base, `/api/teams/${teamId}/members/${inviteeId}/role`, owner, { role: "admin" }))
        .status,
      200,
    );

    const invitee = asSession(await login("invitee"));
    assert.equal(
      (await createInvite(base, teamId, invitee, { role: "admin" })).status,
      201,
      "同级允许",
    );
    assert.equal((await createInvite(base, teamId, invitee, { role: "owner" })).status, 400);
  });
});

// -----------------------------------------------
// 创建与列表
// -----------------------------------------------

test("创建邀请：返回明文码一次，列表里只有摘要信息、没有明文", async () => {
  await withServer(async ({ base, login, userIdOf }) => {
    const owner = asSession(await login("owner"));
    const teamId = await seed(base, owner, {
      invitee: userIdOf("invitee"),
      memberAccount: userIdOf("member"),
    });

    const created = await createInvite(base, teamId, owner, { label: "new hires", role: "member" });
    assert.equal(created.status, 201);
    const body = (await created.json()) as {
      code: string;
      invite: { maxUses: number; usedCount: number };
    };
    assert.ok(body.code.length >= 20, "码要有足够熵");
    assert.equal(body.invite.maxUses, 1, "默认一次性");
    assert.equal(body.invite.usedCount, 0);

    const listed = (await (await get(base, `/api/teams/${teamId}/invites`, owner)).json()) as {
      invites: Record<string, unknown>[];
    };
    assert.equal(listed.invites.length, 1);
    assert.equal(JSON.stringify(listed.invites).includes(body.code), false, "列表不得含明文码");
    assert.equal(listed.invites[0]?.label, "new hires");
  });
});

test("创建邀请：字段非法返回 400；非成员 404", async () => {
  await withServer(async ({ base, login, userIdOf }) => {
    const owner = asSession(await login("owner"));
    const outsider = asSession(await login("outsider"));
    const teamId = await seed(base, owner, {
      invitee: userIdOf("invitee"),
      memberAccount: userIdOf("member"),
    });

    assert.equal((await createInvite(base, teamId, owner, {})).status, 400, "缺 role");
    assert.equal(
      (await createInvite(base, teamId, owner, { maxUses: 0, role: "member" })).status,
      400,
    );
    assert.equal(
      (await createInvite(base, teamId, owner, { maxUses: 1.5, role: "member" })).status,
      400,
    );
    assert.equal(
      (await createInvite(base, teamId, owner, { expiresAt: "soon", role: "member" })).status,
      400,
    );
    assert.equal((await createInvite(base, teamId, outsider, { role: "member" })).status, 404);
  });
});

// -----------------------------------------------
// 兑换
// -----------------------------------------------

test("兑换：新用户加入团队并拿到邀请指定的角色", async () => {
  await withServer(async ({ base, login, userIdOf }) => {
    const owner = asSession(await login("owner"));
    const invitee = asSession(await login("invitee"));
    const teamId = await seed(base, owner, {
      invitee: userIdOf("invitee"),
      memberAccount: userIdOf("member"),
    });

    const created = (await (
      await createInvite(base, teamId, owner, { role: "viewer" })
    ).json()) as { code: string };
    const redeemed = await post(base, INVITE_REDEEM_PATH, invitee, { code: created.code });
    assert.equal(redeemed.status, 200);

    const members = (await (await get(base, `/api/teams/${teamId}/members`, owner)).json()) as {
      members: { role: string; userId: string }[];
    };
    assert.equal(members.members.find((m) => m.userId === userIdOf("invitee"))?.role, "viewer");
    // 兑换后就能看到团队的工作区了。
    assert.equal((await get(base, "/api/teams", invitee)).status, 200);
  });
});

test("兑换：一次性码用第二次即失效，且失败原因不可区分", async () => {
  await withServer(async ({ base, login, userIdOf }) => {
    const owner = asSession(await login("owner"));
    const invitee = asSession(await login("invitee"));
    const outsider = asSession(await login("outsider"));
    const teamId = await seed(base, owner, {
      invitee: userIdOf("invitee"),
      memberAccount: userIdOf("member"),
    });

    const created = (await (
      await createInvite(base, teamId, owner, { role: "member" })
    ).json()) as { code: string };
    assert.equal(
      (await post(base, INVITE_REDEEM_PATH, invitee, { code: created.code })).status,
      200,
    );

    // 已用尽
    const exhausted = await post(base, INVITE_REDEEM_PATH, outsider, { code: created.code });
    // 码不存在
    const unknown = await post(base, INVITE_REDEEM_PATH, outsider, {
      code: "definitely-not-a-code",
    });

    assert.equal(exhausted.status, 400);
    assert.equal(unknown.status, 400);
    // 两者必须完全一致——差异就是给爆破者的反馈。
    assert.deepEqual(await exhausted.json(), await unknown.json());
  });
});

test("兑换：已是成员的人不能重复兑换", async () => {
  await withServer(async ({ base, login, userIdOf }) => {
    const owner = asSession(await login("owner"));
    const member = asSession(await login("member"));
    const teamId = await seed(base, owner, {
      invitee: userIdOf("invitee"),
      memberAccount: userIdOf("member"),
    });

    const created = (await (
      await createInvite(base, teamId, owner, { role: "viewer" })
    ).json()) as { code: string };
    // member 已经是成员（seed 里加的），兑换应被拒。
    assert.equal(
      (await post(base, INVITE_REDEEM_PATH, member, { code: created.code })).status,
      400,
    );
  });
});

test("兑换：未认证 401；缺 code 400；多用途码可多次兑换", async () => {
  await withServer(async ({ base, login, userIdOf }) => {
    const owner = asSession(await login("owner"));
    const invitee = asSession(await login("invitee"));
    const outsider = asSession(await login("outsider"));
    const teamId = await seed(base, owner, {
      invitee: userIdOf("invitee"),
      memberAccount: userIdOf("member"),
    });

    const created = (await (
      await createInvite(base, teamId, owner, { maxUses: 2, role: "member" })
    ).json()) as { code: string };

    assert.equal((await post(base, INVITE_REDEEM_PATH, {}, { code: created.code })).status, 401);
    assert.equal((await post(base, INVITE_REDEEM_PATH, invitee, {})).status, 400);

    assert.equal(
      (await post(base, INVITE_REDEEM_PATH, invitee, { code: created.code })).status,
      200,
    );
    assert.equal(
      (await post(base, INVITE_REDEEM_PATH, outsider, { code: created.code })).status,
      200,
    );
  });
});

test("撤销：撤销后无法兑换，且与其他失败原因不可区分", async () => {
  await withServer(async ({ base, login, userIdOf }) => {
    const owner = asSession(await login("owner"));
    const invitee = asSession(await login("invitee"));
    const teamId = await seed(base, owner, {
      invitee: userIdOf("invitee"),
      memberAccount: userIdOf("member"),
    });

    const created = (await (
      await createInvite(base, teamId, owner, { role: "member" })
    ).json()) as {
      code: string;
      invite: { inviteId: string };
    };

    const revokedResponse = await post(
      base,
      `/api/teams/${teamId}/invites/${created.invite.inviteId}/revocation`,
      owner,
    );
    assert.equal(revokedResponse.status, 200);
    // 重复撤销 404。
    assert.equal(
      (
        await post(
          base,
          `/api/teams/${teamId}/invites/${created.invite.inviteId}/revocation`,
          owner,
        )
      ).status,
      404,
    );

    const afterRevoke = await post(base, INVITE_REDEEM_PATH, invitee, { code: created.code });
    const neverExisted = await post(base, INVITE_REDEEM_PATH, invitee, { code: "nope" });
    assert.equal(afterRevoke.status, 400);
    assert.deepEqual(await afterRevoke.json(), await neverExisted.json());
  });
});

test("列表与撤销都受 manage_members 保护", async () => {
  await withServer(async ({ base, login, userIdOf }) => {
    const owner = asSession(await login("owner"));
    const member = asSession(await login("member"));
    const teamId = await seed(base, owner, {
      invitee: userIdOf("invitee"),
      memberAccount: userIdOf("member"),
    });

    assert.equal((await get(base, `/api/teams/${teamId}/invites`, member)).status, 404);
    assert.equal(
      (await post(base, `/api/teams/${teamId}/invites/some-id/revocation`, member)).status,
      404,
    );
  });
});

// -----------------------------------------------
// 邮件邀请链接与待接受状态（FR-5.2）
// -----------------------------------------------

test("创建邀请：一次性给出邀请链接，列表里既没有明文码也没有链接", async () => {
  await withServer(async ({ base, login, userIdOf }) => {
    const owner = asSession(await login("owner"));
    const teamId = await seed(base, owner, {
      invitee: userIdOf("invitee"),
      memberAccount: userIdOf("member"),
    });

    const created = await createInvite(base, teamId, owner, {
      email: "invitee@example.com",
      role: "member",
    });
    assert.equal(created.status, 201);
    const body = (await created.json()) as {
      code: string;
      invite: { email?: string; status?: string };
      invite_url: string;
    };
    assert.equal(body.invite.email, "invitee@example.com");
    assert.equal(body.invite.status, "pending");
    // 未配置对外基址时取请求的 origin——否则本地开发拿到的是一个打不开的链接。
    assert.equal(body.invite_url, `${base}/join/${body.code}`);

    const listed = (await (await get(base, `/api/teams/${teamId}/invites`, owner)).json()) as {
      invites: { email?: string; status?: string }[];
    };
    assert.equal(listed.invites[0]?.status, "pending");
    assert.equal(listed.invites[0]?.email, "invitee@example.com");
    // 链接里带码，所以它与明文码一样只能一次性交付。
    assert.equal(JSON.stringify(listed.invites).includes(body.code), false);
    assert.equal(JSON.stringify(listed.invites).includes(body.invite_url), false);
  });
});

test("邮箱绑定：只有该邮箱的账号能兑换，别人（含没填邮箱的账号）一律 403", async () => {
  await withServer(async ({ base, login, userIdOf }) => {
    const owner = asSession(await login("owner"));
    const invitee = asSession(await login("invitee"));
    const outsider = asSession(await login("outsider"));
    const teamId = await seed(base, owner, {
      invitee: userIdOf("invitee"),
      memberAccount: userIdOf("member"),
    });

    // 发给别人的邮箱：invitee 的账号邮箱不匹配。
    const otherBound = (await (
      await createInvite(base, teamId, owner, { email: "someone-else@example.com", role: "member" })
    ).json()) as { code: string };
    const mismatch = await post(base, INVITE_REDEEM_PATH, invitee, { code: otherBound.code });
    assert.equal(mismatch.status, 403);
    assert.match(
      String(((await mismatch.json()) as { error?: string }).error),
      /different email address/,
      "被邀请的人要看得懂为什么打不开",
    );

    // 没填邮箱的账号兑换绑定邀请同样被拒——"拿不到邮箱"不能成为绕过绑定的理由。
    const bound = (await (
      await createInvite(base, teamId, owner, { email: "invitee@example.com", role: "member" })
    ).json()) as { code: string };
    assert.equal(
      (await post(base, INVITE_REDEEM_PATH, outsider, { code: bound.code })).status,
      403,
    );

    // 对上的那个：通过（大小写不敏感）。
    const created = (await (
      await createInvite(base, teamId, owner, { email: "INVITEE@example.com", role: "viewer" })
    ).json()) as { code: string };
    assert.equal(
      (await post(base, INVITE_REDEEM_PATH, invitee, { code: created.code })).status,
      200,
    );

    // 兑换后状态变 accepted（一次性码用尽）。
    const listed = (await (await get(base, `/api/teams/${teamId}/invites`, owner)).json()) as {
      invites: { inviteId: string; status: string }[];
    };
    assert.deepEqual(listed.invites.map((invite) => invite.status).sort(), [
      "accepted",
      "pending",
      "pending",
    ]);
  });
});

test("状态是派生值：撤销后 revoked，过期后 expired，多用途码用尽前仍是 pending", async () => {
  await withServer(async ({ base, login, userIdOf }) => {
    const owner = asSession(await login("owner"));
    const invitee = asSession(await login("invitee"));
    const teamId = await seed(base, owner, {
      invitee: userIdOf("invitee"),
      memberAccount: userIdOf("member"),
    });

    // 已过期：expiresAt 在过去，但 createInvite 不拒（它只是立即不可用）。
    const expired = (await (
      await createInvite(base, teamId, owner, { expiresAt: Date.now() - 1_000, role: "member" })
    ).json()) as { invite: { status?: string } };
    assert.equal(expired.invite.status, "expired");

    const revoked = (await (
      await createInvite(base, teamId, owner, { role: "member" })
    ).json()) as { invite: { inviteId: string } };
    assert.equal(
      (
        await post(
          base,
          `/api/teams/${teamId}/invites/${revoked.invite.inviteId}/revocation`,
          owner,
        )
      ).status,
      200,
    );

    // 多用途：用掉一次仍是 pending，用尽才 accepted。
    const multi = (await (
      await createInvite(base, teamId, owner, { maxUses: 2, role: "member" })
    ).json()) as { code: string };
    assert.equal((await post(base, INVITE_REDEEM_PATH, invitee, { code: multi.code })).status, 200);

    const listed = (await (await get(base, `/api/teams/${teamId}/invites`, owner)).json()) as {
      invites: { status: string }[];
    };
    const statuses = listed.invites.map((invite) => invite.status).sort();
    assert.deepEqual(statuses, ["expired", "pending", "revoked"]);
  });
});
