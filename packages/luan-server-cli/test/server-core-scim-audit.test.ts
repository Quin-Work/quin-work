import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createFileAuditLog } from "@luan/services/node";
import { createScimAuditRecorder, type CoreScimEvent } from "../src/server-core/scimAudit.js";

/**
 * SCIM 变更接入审计（FR-9.9 → FR-4.7）的落盘契约。
 *
 * 这里断言的是**写进文件的行**（不是调用参数）：SCIM 是**机器**在改账号，
 * 事后要能回答"哪个账号被谁停用了、什么时候"，就必须真的落盘，而且主体要与人的操作分得开。
 *
 * 第二条口径是本文件里最容易被忽略的那个：目录配错凭据会**持续重试**，
 * 一次一分钟能产生上千条拒绝。审计文件是长期留存物，既不能灌满、也不能一条不留。
 */

interface RecordedEvent {
  actor?: string;
  class: string;
  detail?: Record<string, string | number | boolean>;
  outcome: string;
  target?: string;
}

async function withRecorder<T>(
  run: (harness: {
    record: (event: CoreScimEvent) => void;
    flush: () => Promise<void>;
    events: () => Promise<RecordedEvent[]>;
  }) => Promise<T>,
  options: { now?: () => number } = {},
): Promise<T> {
  const directory = await mkdtemp(join(tmpdir(), "luan-scim-audit-"));
  const auditLog = createFileAuditLog({ directory });
  const recorder = createScimAuditRecorder(auditLog, () => undefined, options);
  try {
    return await run({
      events: async () => (await auditLog.read()) as unknown as RecordedEvent[],
      flush: recorder.flush,
      record: recorder.record,
    });
  } finally {
    await rm(directory, { force: true, recursive: true });
  }
}

test("变更事件：主体是目录本身，类别是成员变更，带 reason 与作用对象", async () => {
  await withRecorder(async ({ events, flush, record }) => {
    record({ at: 1_000, reason: "user_created", target: "user-1" });
    record({ at: 1_001, reason: "user_create_conflict", target: "ada" });
    record({ at: 1_002, reason: "user_deprovisioned", target: "user-1" });
    record({ at: 1_003, reason: "user_reprovisioned", target: "user-1" });
    record({ at: 1_004, reason: "user_delete_requested", target: "user-1" });
    await flush();

    const written = await events();
    assert.equal(written.length, 5);
    for (const event of written) {
      assert.equal(event.class, "member_change");
      assert.equal(event.actor, "scim-directory");
      assert.equal(event.detail?.["source"], "scim");
    }
    assert.equal(written[0]?.outcome, "succeeded");
    // 冲突是失败：目录会重试，这条要能解释"为什么没建成"。
    assert.equal(written[1]?.outcome, "failed");
    assert.equal(written[3]?.outcome, "succeeded");
    // 删除与停用分开记：事后要能分清是 DELETE 还是 active:false。
    assert.equal(written[2]?.detail?.["reason"], "user_deprovisioned");
    assert.equal(written[4]?.detail?.["reason"], "user_delete_requested");
    assert.equal(written[0]?.target, "user-1");
  });
});

test("凭据拒绝：类别是凭据事件、结果是拒绝、主体是来源地址", async () => {
  await withRecorder(async ({ events, flush, record }) => {
    record({ at: 2_000, reason: "auth_rejected", source: "203.0.113.7", target: "/scim/v2/Users" });
    await flush();

    const written = await events();
    assert.equal(written.length, 1);
    assert.equal(written[0]?.class, "credential");
    assert.equal(written[0]?.outcome, "denied");
    assert.equal(written[0]?.actor, "203.0.113.7");
    assert.equal(written[0]?.target, "/scim/v2/Users");
  });
});

test("同类拒绝一分钟内只留一条：既拦得住洪水，也看得见有人在撞", async () => {
  let now = 10_000;
  await withRecorder(
    async ({ events, flush, record }) => {
      record({ at: now, reason: "auth_rejected", source: "203.0.113.7", target: "/scim/v2/Users" });
      now += 1_000;
      record({ at: now, reason: "auth_rejected", source: "203.0.113.7", target: "/scim/v2/Users" });
      // 另一个来源不受去重影响：运维换了一台机器配置目录，这件事必须单独看得见。
      now += 1_000;
      record({ at: now, reason: "auth_rejected", source: "198.51.100.4", target: "/scim/v2/Users" });
      // 超过窗口后重新记账：持续失败最终能被看出来是"一直在失败"而不是"只失败过一次"。
      now += 61_000;
      record({ at: now, reason: "auth_rejected", source: "203.0.113.7", target: "/scim/v2/Users" });
      await flush();

      const written = await events();
      assert.equal(written.length, 3);
      assert.deepEqual(
        written.map((event) => event.actor),
        ["203.0.113.7", "198.51.100.4", "203.0.113.7"],
      );
    },
    { now: () => now },
  );
});

test("变更事件不去重：每次真实变更都要有自己的一条", async () => {
  let now = 5_000;
  await withRecorder(
    async ({ events, flush, record }) => {
      record({ at: now, reason: "user_deprovisioned", target: "user-9" });
      now += 10;
      record({ at: now, reason: "user_reprovisioned", target: "user-9" });
      now += 10;
      record({ at: now, reason: "user_deprovisioned", target: "user-9" });
      await flush();

      assert.equal((await events()).length, 3);
    },
    { now: () => now },
  );
});
