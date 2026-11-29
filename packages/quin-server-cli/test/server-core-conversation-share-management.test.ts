import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { Hono } from "hono";
import { CONVERSATION_SHARE_SCHEMA_VERSION } from "@quin/shared";
import { registerConversationShareRoutes } from "../src/server-core/shareRoutes.js";
import {
  ConversationShareStore,
  DEFAULT_CONVERSATION_SHARE_LIMITS,
} from "../src/server-core/shareStore.js";

/**
 * 分享管理（Q7）：可恢复撤销、永久删除、我的分享列表与有效期边界。
 *
 * 直接挂在 Hono app 上跑，不经过 `createCoreHttpServer`：这里要验的是**路由契约**，
 * 不是监听与凭据闸门（后者由 server-core-auth 系列覆盖）。调用者身份由 `x-test-actor`
 * 头注入，与闸门无关。
 */

const NOW = 1_700_000_000_000;

interface Harness {
  app: Hono;
  store: ConversationShareStore;
  actor: (value: string | undefined) => void;
  close: () => Promise<void>;
}

async function createHarness(): Promise<Harness> {
  const directory = await mkdtemp(join(tmpdir(), "quin-share-manage-"));
  const store = new ConversationShareStore({ directory, now: () => NOW });
  let currentActor: string | undefined = "publisher-1";
  const app = new Hono();
  registerConversationShareRoutes(app, {
    store,
    limits: DEFAULT_CONVERSATION_SHARE_LIMITS,
    logger: { warn: () => undefined },
    readThrottle: false,
    callerFor: () => ({
      actor: currentActor ?? "anonymous",
      isAdmin: false,
      isRoot: false,
    }),
    actorFor: () => currentActor ?? "anonymous",
  });
  return {
    app,
    store,
    actor: (value) => {
      currentActor = value;
    },
    close: () => rm(directory, { force: true, recursive: true }),
  };
}

function json(body: unknown, headers: Record<string, string> = {}) {
  return {
    body: JSON.stringify(body),
    headers: { "content-type": "application/json", ...headers },
    method: "POST",
  };
}

async function seedShare(
  store: ConversationShareStore,
  input: { createdBy?: string; title?: string; ttlMs?: number } = {},
) {
  const preparation = await store.createPreparation({
    accessMode: "public_readonly",
    artifactCount: 0,
    clientRequestId: `req-${input.title ?? "x"}`,
    ...(input.createdBy === undefined ? {} : { createdBy: input.createdBy }),
    limits: DEFAULT_CONVERSATION_SHARE_LIMITS,
    payloadSha256: "a".repeat(64),
    title: input.title ?? "分享",
    ...(input.ttlMs === undefined ? {} : { ttlMs: input.ttlMs }),
  });
  return await store.confirmShare({
    integrity: { artifact_set_sha256: "b".repeat(64), projection_sha256: "c".repeat(64) },
    preparationId: preparation.preparationId,
    rows: [],
  });
}

test("capabilities 下发可选有效期区间，缺省回落到 ttl_ms", async () => {
  const harness = await createHarness();
  try {
    const response = await harness.app.request("/shares/capabilities");
    assert.equal(response.status, 200);
    const body = (await response.json()) as { data: Record<string, number> };
    assert.equal(body.data.min_ttl_ms, DEFAULT_CONVERSATION_SHARE_LIMITS.minTtlMs);
    assert.equal(body.data.max_ttl_ms, DEFAULT_CONVERSATION_SHARE_LIMITS.maxTtlMs);
    assert.equal(body.data.ttl_ms, DEFAULT_CONVERSATION_SHARE_LIMITS.ttlMs);
  } finally {
    await harness.close();
  }
});

test("发布接受区间内的 ttl_ms，越界与非法值一律拒绝（不做静默夹取）", async () => {
  const harness = await createHarness();
  const request = (ttlMs?: number) =>
    harness.app.request(
      "/shares/preparations",
      json({
        access_mode: "public_readonly",
        artifact_count: 0,
        client_request_id: "req-ttl",
        payload_sha256: "a".repeat(64),
        schema_version: CONVERSATION_SHARE_SCHEMA_VERSION,
        title: "TTL",
        ...(ttlMs === undefined ? {} : { ttl_ms: ttlMs }),
      }),
    );
  try {
    const day = 24 * 60 * 60 * 1000;
    const withinRange = await request(3 * day);
    assert.equal(withinRange.status, 200);
    const withinBody = (await withinRange.json()) as { data: { expires_at: number } };
    assert.equal(withinBody.data.expires_at, NOW + 3 * day);

    assert.equal((await request(day - 1)).status, 400);
    assert.equal((await request(31 * day)).status, 400);
    assert.equal((await request(-1)).status, 400);
  } finally {
    await harness.close();
  }
});

test("撤销是可恢复状态：撤销后持码读 410/3218，恢复后回到 active", async () => {
  const harness = await createHarness();
  try {
    const share = await seedShare(harness.store, { createdBy: "publisher-1" });

    const revoke = await harness.app.request(
      "/shares/revocations",
      json({
        schema_version: CONVERSATION_SHARE_SCHEMA_VERSION,
        share_code: share.shareCode,
      }),
    );
    assert.equal(revoke.status, 200);

    const revoked = await harness.store.findShare(share.shareCode);
    assert.equal(revoked?.revoked, true);
    assert.equal(revoked?.share.revokedAt, NOW, "撤销必须只改状态并保留数据");

    const preview = await harness.app.request(`/shares/${share.shareCode}/preview`);
    assert.equal(preview.status, 410);
    const previewBody = (await preview.json()) as { code: number };
    assert.equal(previewBody.code, 3218);

    const restore = await harness.app.request(
      "/shares/restorations",
      json({
        schema_version: CONVERSATION_SHARE_SCHEMA_VERSION,
        share_code: share.shareCode,
      }),
    );
    assert.equal(restore.status, 200);
    assert.equal((await harness.store.findShare(share.shareCode))?.revoked, false);

    // 未撤销的分享不能再次「恢复」。
    const again = await harness.app.request(
      "/shares/restorations",
      json({
        schema_version: CONVERSATION_SHARE_SCHEMA_VERSION,
        share_code: share.shareCode,
      }),
    );
    assert.equal(again.status, 409);
  } finally {
    await harness.close();
  }
});

test("撤销与恢复都受归属约束：非发布者 403", async () => {
  const harness = await createHarness();
  try {
    const share = await seedShare(harness.store, { createdBy: "publisher-1" });
    harness.actor("someone-else");
    for (const path of ["/shares/revocations", "/shares/restorations"]) {
      const response = await harness.app.request(
        path,
        json({
          schema_version: CONVERSATION_SHARE_SCHEMA_VERSION,
          share_code: share.shareCode,
        }),
      );
      assert.equal(response.status, 403);
    }
  } finally {
    await harness.close();
  }
});

test("永久删除同时抹掉分享行与 preparation", async () => {
  const harness = await createHarness();
  try {
    const share = await seedShare(harness.store, { createdBy: "publisher-1" });
    const response = await harness.app.request(
      "/shares/deletions",
      json({
        schema_version: CONVERSATION_SHARE_SCHEMA_VERSION,
        share_code: share.shareCode,
      }),
    );
    assert.equal(response.status, 200);
    assert.equal(await harness.store.findShare(share.shareCode), undefined);
    assert.equal(await harness.store.getPreparation(share.preparationId), undefined);

    const preview = await harness.app.request(`/shares/${share.shareCode}/preview`);
    assert.equal(preview.status, 404);
  } finally {
    await harness.close();
  }
});

test("我的分享：未认证 403，只列出本人发布，游标翻页不重不漏", async () => {
  const harness = await createHarness();
  try {
    harness.actor(undefined);
    const anonymous = await harness.app.request("/shares/mine");
    assert.equal(anonymous.status, 403);

    harness.actor("publisher-1");
    const first = await seedShare(harness.store, { createdBy: "publisher-1", title: "一" });
    const second = await seedShare(harness.store, { createdBy: "publisher-1", title: "二" });
    await seedShare(harness.store, { createdBy: "publisher-2", title: "别人的" });

    const pageOne = await harness.app.request("/shares/mine?limit=1");
    assert.equal(pageOne.status, 200);
    const pageOneBody = (await pageOne.json()) as {
      data: { shares: Array<{ share_code: string; title: string }>; next_cursor: string | null };
    };
    assert.equal(pageOneBody.data.shares.length, 1);
    assert.ok(pageOneBody.data.next_cursor, "还有下一页时必须给游标");

    const pageTwo = await harness.app.request(
      `/shares/mine?limit=1&cursor=${encodeURIComponent(pageOneBody.data.next_cursor ?? "")}`,
    );
    const pageTwoBody = (await pageTwo.json()) as {
      data: { shares: Array<{ share_code: string }>; next_cursor: string | null };
    };
    // 同一毫秒创建的记录按 shareCode 倒序稳定排序；断言「两页合起来正好是本人的两条」。
    const codes = [
      pageOneBody.data.shares[0]?.share_code,
      pageTwoBody.data.shares[0]?.share_code,
    ].sort();
    assert.deepEqual(codes, [first.shareCode, second.shareCode].sort());
    assert.equal(pageTwoBody.data.next_cursor, null);
  } finally {
    await harness.close();
  }
});
