import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  AUDIT_EVENT_CLASSES,
  AuditEventClass,
  AuditOutcome,
  buildAuditEvent,
  isAuditEvent,
  sanitizeAuditDetail,
} from "@quin/services";
import { AUDIT_LOG_SEGMENT_PREFIX, createFileAuditLog } from "@quin/services/node";
import { createAuthAuditRecorder } from "../src/server-core/authAudit.js";

/**
 * 审计日志契约（PRD-Quin-Work.md FR-4.7，P0；NFR-S8）。
 *
 * 审计日志的价值完全建立在三条性质上，缺一条就退化成「一份可以被改掉的普通日志」：
 *   ① 只追加——任何调用方都无法悄悄抹掉历史；
 *   ② 不吞错——出现空洞时必须让读的人知道，而不是静默跳过；
 *   ③ 不泄密——审计文件长期留存且供人翻阅，不能把凭据或原始内容写进去。
 *
 * 这里逐条钉住这三条。
 */

async function withTempDir<T>(run: (directory: string) => Promise<T>): Promise<T> {
  const directory = await mkdtemp(join(tmpdir(), "quin-audit-"));
  try {
    return await run(directory);
  } finally {
    await rm(directory, { force: true, recursive: true });
  }
}

const credentialEvent = (outcome: AuditOutcome = AuditOutcome.Allowed) =>
  buildAuditEvent({
    actor: "127.0.0.1",
    at: new Date("2026-01-01T00:00:00.000Z"),
    class: AuditEventClass.Credential,
    outcome,
    target: "/api/server-info",
  });

// -----------------------------------------------
// 事件模型
// -----------------------------------------------

test("事件类别覆盖 PRD 的八类 + FR-16.8 的 bot_turn，且类别集合是封闭的", () => {
  // 八类来自 FR-4.7（口径推导见 `events.ts` 的文件头）；第九类 `bot_turn` 是 FR-16.8
  // 「Bot 触发的每个 turn 都留审计」落地的产物——那次变更同时把这条断言从 8 改成 9。
  assert.equal(AUDIT_EVENT_CLASSES.length, 9);
  for (const expected of [
    "bot_approval",
    "bot_turn",
    "credential",
    "destructive_tool",
    "login",
    "member_change",
    "permission_grant",
    "sandbox_denial",
    "share",
  ]) {
    assert.ok(
      (AUDIT_EVENT_CLASSES as readonly string[]).includes(expected),
      `缺少类别：${expected}`,
    );
  }
});

test("detail 只保留标量，嵌套结构一律丢弃", () => {
  const detail = sanitizeAuditDetail({
    nested: { deep: true },
    list: [1, 2, 3],
    ok: true,
    count: 3,
    label: "x",
    broken: Number.NaN,
  });

  assert.deepEqual(detail, { ok: true, count: 3, label: "x" });
  assert.equal(sanitizeAuditDetail({}), undefined, "空 detail 不应产生空对象");
  assert.equal(sanitizeAuditDetail(undefined), undefined);
});

test("detail 必须丢弃凭据类字段，而不是脱敏后保留", () => {
  const detail = sanitizeAuditDetail({
    apiKey: "sk-live-abc",
    authorization: "Bearer x",
    credentialHash: "deadbeef",
    password: "hunter2",
    refreshToken: "t",
    secret: "s",
    // 半遮的值既不可用也不安全，所以整体丢弃。
    nestedToken: "x",
    safe: "kept",
  });

  assert.deepEqual(detail, { safe: "kept" });
  assert.equal(JSON.stringify(detail).includes("sk-live-abc"), false);
  assert.equal(JSON.stringify(detail).includes("hunter2"), false);
});

test("detail 有条目数与长度上限，避免单条事件吃掉整个分段", () => {
  const wide: Record<string, string> = {};
  for (let index = 0; index < 60; index += 1) wide[`k${index}`] = "v";
  const capped = sanitizeAuditDetail(wide);
  assert.ok(capped && Object.keys(capped).length <= 24, "条目数必须有上限");

  const long = sanitizeAuditDetail({ note: "x".repeat(5000) });
  assert.equal(String(long?.note).length, 512, "过长字符串必须截断");
});

test("时间戳统一规范化为 ISO，非法输入回退到当前时刻", () => {
  assert.equal(
    buildAuditEvent({
      class: AuditEventClass.Login,
      outcome: AuditOutcome.Succeeded,
      at: new Date("2026-03-04T05:06:07.000Z"),
    }).at,
    "2026-03-04T05:06:07.000Z",
  );
  assert.equal(
    buildAuditEvent({
      class: AuditEventClass.Login,
      outcome: AuditOutcome.Succeeded,
      at: "2026-03-04T05:06:07Z",
    }).at,
    "2026-03-04T05:06:07.000Z",
  );
  const fallback = buildAuditEvent({
    class: AuditEventClass.Login,
    outcome: AuditOutcome.Succeeded,
    at: "not-a-date",
  });
  assert.equal(Number.isNaN(new Date(fallback.at).getTime()), false);
});

test("行校验拒绝不完整或非法记录", () => {
  assert.equal(isAuditEvent(credentialEvent()), true);
  assert.equal(isAuditEvent({ class: "credential", outcome: "allowed" }), false, "缺 at");
  assert.equal(
    isAuditEvent({ class: "unknown_class", outcome: "allowed", at: "2026-01-01T00:00:00Z" }),
    false,
  );
  assert.equal(
    isAuditEvent({ class: "login", outcome: "maybe", at: "2026-01-01T00:00:00Z" }),
    false,
  );
  assert.equal(isAuditEvent({ class: "login", outcome: "allowed", at: "not-a-date" }), false);
  assert.equal(isAuditEvent(null), false);
  assert.equal(isAuditEvent("string"), false);
});

// -----------------------------------------------
// 追加式存储
// -----------------------------------------------

test("写入后可读回，字段完整", async () => {
  await withTempDir(async (directory) => {
    const log = createFileAuditLog({ directory });
    const event = credentialEvent(AuditOutcome.Denied);
    await log.append(event);

    const events = await log.read();
    assert.equal(events.length, 1);
    assert.deepEqual(events[0], event);
  });
});

test("存储接口没有修改或删除路径——审计只能追加", async () => {
  await withTempDir(async (directory) => {
    const log = createFileAuditLog({ directory });
    for (const name of ["update", "delete", "remove", "truncate", "clear", "rewrite"]) {
      assert.equal(
        (log as unknown as Record<string, unknown>)[name],
        undefined,
        `审计日志不得暴露 ${name}()`,
      );
    }
  });
});

test("写入保留既有内容：追加不会覆盖历史事件", async () => {
  await withTempDir(async (directory) => {
    const log = createFileAuditLog({ directory });
    for (let index = 0; index < 5; index += 1) {
      await log.append(
        buildAuditEvent({
          at: new Date(`2026-01-0${index + 1}T00:00:00.000Z`),
          class: AuditEventClass.Share,
          detail: { index },
          outcome: AuditOutcome.Succeeded,
        }),
      );
    }
    const events = await log.read();
    assert.equal(events.length, 5);
    assert.deepEqual(
      events.map((event) => event.detail?.index),
      [0, 1, 2, 3, 4],
      "顺序必须按写入顺序保留",
    );
  });
});

test("超出分段上限时新开分段，旧分段原样保留", async () => {
  await withTempDir(async (directory) => {
    const log = createFileAuditLog({ directory, segmentMaxBytes: 1 });
    await log.append(
      buildAuditEvent({
        at: new Date("2026-01-01T00:00:00.000Z"),
        class: AuditEventClass.Login,
        outcome: AuditOutcome.Succeeded,
      }),
    );
    await log.append(
      buildAuditEvent({
        at: new Date("2026-01-02T00:00:00.000Z"),
        class: AuditEventClass.Login,
        outcome: AuditOutcome.Succeeded,
      }),
    );

    const segments = await log.listSegments();
    assert.equal(segments.length, 2, "每次超限都应新建分段而不是覆盖");
    assert.ok(segments.every((name) => name.startsWith(AUDIT_LOG_SEGMENT_PREFIX)));
    assert.equal((await log.read()).length, 2, "跨分段读取必须完整");
  });
});

test("分段上限为 0 时仍不覆盖已有分段", async () => {
  await withTempDir(async (directory) => {
    const log = createFileAuditLog({ directory, segmentMaxBytes: 0 });
    await log.append(
      buildAuditEvent({
        at: new Date("2026-01-01T00:00:00.000Z"),
        class: AuditEventClass.Login,
        outcome: AuditOutcome.Succeeded,
      }),
    );
    const afterFirst = await log.listSegments();
    await log.append(
      buildAuditEvent({
        at: new Date("2026-01-02T00:00:00.000Z"),
        class: AuditEventClass.Login,
        outcome: AuditOutcome.Succeeded,
      }),
    );
    const afterSecond = await log.listSegments();

    assert.equal(afterFirst.length, 1);
    assert.equal(afterSecond.length, 2, "磁盘写满应是「写不进新事件」而不是「吞掉旧事件」");
  });
});

test("损坏行必须抛错，而不是静默跳过制造审计空洞", async () => {
  await withTempDir(async (directory) => {
    const log = createFileAuditLog({ directory });
    await log.append(credentialEvent());
    const [segment] = await log.listSegments();
    await writeFile(join(directory, segment!), "{ not json\n", { encoding: "utf8", flag: "a" });

    await assert.rejects(
      () => log.read(),
      (error: Error) => {
        assert.match(error.message, /not valid JSON/);
        assert.match(error.message, /line 2/, "必须指出是哪一行");
        return true;
      },
    );
  });
});

test("结构不受支持的行同样抛错", async () => {
  await withTempDir(async (directory) => {
    const log = createFileAuditLog({ directory });
    await log.append(credentialEvent());
    const [segment] = await log.listSegments();
    await writeFile(join(directory, segment!), `${JSON.stringify({ class: "nope" })}\n`, {
      encoding: "utf8",
      flag: "a",
    });

    await assert.rejects(() => log.read(), /not a supported audit event record/);
  });
});

test("空目录与不存在目录都读成空列表，而不是报错", async () => {
  await withTempDir(async (directory) => {
    const log = createFileAuditLog({ directory: join(directory, "missing") });
    assert.deepEqual(await log.read(), []);
    assert.deepEqual(await log.listSegments(), []);
    assert.equal(await log.exportJsonl(), "");
  });
});

test("查询支持按类别、主体与时间范围过滤", async () => {
  await withTempDir(async (directory) => {
    const log = createFileAuditLog({ directory });
    await log.append(
      buildAuditEvent({
        actor: "a",
        at: new Date("2026-01-01T00:00:00.000Z"),
        class: AuditEventClass.Login,
        outcome: AuditOutcome.Succeeded,
      }),
    );
    await log.append(
      buildAuditEvent({
        actor: "b",
        at: new Date("2026-01-02T00:00:00.000Z"),
        class: AuditEventClass.Share,
        outcome: AuditOutcome.Succeeded,
      }),
    );
    await log.append(
      buildAuditEvent({
        actor: "a",
        at: new Date("2026-01-03T00:00:00.000Z"),
        class: AuditEventClass.SandboxDenial,
        outcome: AuditOutcome.Denied,
      }),
    );

    assert.equal((await log.read({ actor: "a" })).length, 2);
    assert.equal((await log.read({ classes: [AuditEventClass.Share] })).length, 1);
    assert.equal(
      (await log.read({ since: new Date("2026-01-02T00:00:00.000Z") })).length,
      2,
      "since 含边界",
    );
    assert.equal(
      (await log.read({ until: new Date("2026-01-02T00:00:00.000Z") })).length,
      2,
      "until 含边界",
    );
    assert.equal(
      (
        await log.read({
          actor: "a",
          classes: [AuditEventClass.Login, AuditEventClass.SandboxDenial],
          since: new Date("2026-01-02T00:00:00.000Z"),
        })
      ).length,
      1,
      "多个条件必须同时生效",
    );
  });
});

test("导出 JSONL：每行一个事件且以换行结尾，可被逐行解析", async () => {
  await withTempDir(async (directory) => {
    const log = createFileAuditLog({ directory });
    await log.append(credentialEvent());
    await log.append(
      buildAuditEvent({ class: AuditEventClass.MemberChange, outcome: AuditOutcome.Succeeded }),
    );

    const exported = await log.exportJsonl();
    assert.ok(exported.endsWith("\n"), "JSONL 必须以换行结尾");
    const lines = exported.split("\n").filter(Boolean);
    assert.equal(lines.length, 2);
    for (const line of lines) {
      assert.equal(isAuditEvent(JSON.parse(line)), true, "导出的每一行都必须是合法事件");
    }

    const filtered = await log.exportJsonl({ classes: [AuditEventClass.MemberChange] });
    assert.equal(filtered.split("\n").filter(Boolean).length, 1);
  });
});

test("写入的 detail 即便绕过 buildAuditEvent 也会被再收敛一次", async () => {
  await withTempDir(async (directory) => {
    const log = createFileAuditLog({ directory });
    await log.append({
      at: new Date().toISOString(),
      class: AuditEventClass.Credential,
      detail: { apiKey: "sk-live-abc", nested: { a: 1 }, ok: 1 } as never,
      outcome: AuditOutcome.Allowed,
    });

    const raw = await readFile(join(directory, (await log.listSegments())[0]!), "utf8");
    assert.equal(raw.includes("sk-live-abc"), false, "凭据不得落盘");
    assert.equal(raw.includes('"a":1'), false, "嵌套结构不得落盘");
    assert.equal(raw.includes('"ok":1'), true);
  });
});

test("在类 Unix 上审计分段与目录为属主专有权限", async (t) => {
  if (process.platform === "win32") {
    t.skip("Windows 不通过 POSIX mode 表达文件权限");
    return;
  }
  await withTempDir(async (directory) => {
    const log = createFileAuditLog({ directory });
    await log.append(credentialEvent());
    assert.equal((await stat(directory)).mode & 0o777, 0o700);
    assert.equal((await stat(join(directory, (await log.listSegments())[0]!))).mode & 0o777, 0o600);
  });
});

test("目录内非分段的文件不会被当成审计数据", async () => {
  await withTempDir(async (directory) => {
    const log = createFileAuditLog({ directory });
    await log.append(credentialEvent());
    await writeFile(join(directory, "notes.txt"), "not audit data", "utf8");
    await writeFile(join(directory, "other.json"), "{}\n", "utf8");

    assert.deepEqual((await log.listSegments()) === undefined, false);
    assert.equal((await log.read()).length, 1, "无关文件不得被读进审计视图");
    assert.deepEqual(
      (await readdir(directory)).sort(),
      ["notes.txt", "other.json", (await log.listSegments())[0]!].sort(),
    );
  });
});

// -----------------------------------------------
// 首个真实生产者：鉴权事件
// -----------------------------------------------

test("鉴权事件映射：allowed / denied 与原因都落到审计里", async () => {
  await withTempDir(async (directory) => {
    const log = createFileAuditLog({ directory });
    const recorder = createAuthAuditRecorder(log, () => undefined);

    recorder.record({
      at: Date.parse("2026-01-01T00:00:00.000Z"),
      pathname: "/api/server-info",
      reason: "granted",
      source: "10.0.0.5",
    });
    recorder.record({
      at: Date.parse("2026-01-01T00:00:01.000Z"),
      pathname: "/api/rpc-host-capability",
      reason: "rejected",
      source: "10.0.0.5",
    });
    recorder.record({
      at: Date.parse("2026-01-01T00:00:02.000Z"),
      pathname: "/ws",
      reason: "rate_limited",
      source: "10.0.0.9",
    });
    await recorder.flush();

    const events = await log.read();
    assert.equal(events.length, 3);
    assert.deepEqual(
      events.map((event) => event.outcome),
      [AuditOutcome.Allowed, AuditOutcome.Denied, AuditOutcome.Denied],
      "限流属于「被拒绝」的一种，但原因必须可区分",
    );
    assert.deepEqual(
      events.map((event) => event.class),
      [AuditEventClass.Credential, AuditEventClass.Credential, AuditEventClass.Credential],
    );
    assert.deepEqual(
      events.map((event) => event.actor),
      ["10.0.0.5", "10.0.0.5", "10.0.0.9"],
    );
    assert.equal(events[2]?.detail?.reason, "rate_limited");
  });
});

test("关闭流程能等到在飞写入落盘，不丢最后几条事件", async () => {
  await withTempDir(async (directory) => {
    const log = createFileAuditLog({ directory });
    const recorder = createAuthAuditRecorder(log, () => undefined);
    for (let index = 0; index < 20; index += 1) {
      recorder.record({
        at: Date.now(),
        pathname: `/api/p${index}`,
        reason: "rejected",
        source: "10.0.0.5",
      });
    }

    await recorder.flush();
    assert.equal((await log.read()).length, 20, "flush 之后必须全部落盘");
    // flush 幂等：再次调用不应挂起或重复写入。
    await recorder.flush();
    assert.equal((await log.read()).length, 20);
  });
});

test("审计写入失败不得中断调用方，但必须留下失败回调", async () => {
  const failures: unknown[] = [];
  const recorder = createAuthAuditRecorder(
    {
      append: () => Promise.reject(new Error("disk full")),
      read: () => Promise.resolve([]),
      exportJsonl: () => Promise.resolve(""),
      listSegments: () => Promise.resolve([]),
    },
    (error) => failures.push(error),
  );

  // 不抛异常：把审计故障升级成服务不可用是更糟的取舍。
  recorder.record({
    at: Date.now(),
    pathname: "/api/server-info",
    reason: "granted",
    source: "1.2.3.4",
  });
  await recorder.flush();

  assert.equal(failures.length, 1);
  assert.match((failures[0] as Error).message, /disk full/);
});
