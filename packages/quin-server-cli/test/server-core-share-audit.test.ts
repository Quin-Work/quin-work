import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  CONVERSATION_SHARE_SCHEMA_VERSION,
  conversationShareConfirmRequestSchema,
  conversationSharePreparationRequestSchema,
  type ApiClient,
} from "@quin/shared";
import { AuditEventClass, AuditOutcome, buildAuditEvent } from "@quin/services";
import {
  AUDIT_LOG_DIRECTORY_NAME,
  ConversationShareHttpClient,
  createFileAuditLog,
  setDataBaseDir,
  sha256ConversationShareJson,
} from "@quin/services/node";
import {
  SERVER_ADMIN_TOKEN_FILE_NAME,
  resolveServerAdminCredential,
} from "../src/server-core/adminCredential.js";
import { createCoreHttpServer } from "../src/server-core/http.js";
import { createShareAuditRecorder } from "../src/server-core/shareAudit.js";

/**
 * 分享事件接入审计日志（FR-4.8 的写侧 → FR-4.7 的存储）的端到端契约。
 *
 * 走真实 HTTP + **真实审计文件**（不是替身）：这里要证明的是落盘的那一行写对了，
 * 包括主体口径、拒绝留痕、匿名读不产审计、以及凭据永不进审计文件。
 */

function userRow(text: string) {
  return {
    rowId: 1,
    turnId: "turn-1",
    createdAt: 1_700_000_000_000,
    createdAtSeq: 1,
    kind: "userInput",
    origin: "realUser",
    text,
  };
}

/** 空结果物集合的规范 JSON 就是 `[]`。 */
const EMPTY_ARTIFACT_SET_SHA256 = createHash("sha256").update("[]").digest("hex");

async function auditEvents(directory: string) {
  return await createFileAuditLog({ directory }).read({ classes: ["share"] });
}

async function auditRawText(directory: string): Promise<string> {
  const files = await readdir(directory);
  const parts = await Promise.all(
    files.map(async (file) => await readFile(join(directory, file), "utf8")),
  );
  return parts.join("");
}

async function withAuditedCore<T>(
  run: (ctx: {
    auditDirectory: string;
    base: string;
    client: ConversationShareHttpClient;
    flush: () => Promise<void>;
    token: string;
  }) => Promise<T>,
): Promise<T> {
  const configDir = await mkdtemp(join(tmpdir(), "quin-share-audit-"));
  const appConfigDir = join(configDir, ".quin", "v2");
  const auditDirectory = join(appConfigDir, AUDIT_LOG_DIRECTORY_NAME);
  setDataBaseDir(configDir);
  const adminCredential = await resolveServerAdminCredential({ configDir: appConfigDir, env: {} });
  const token = (await readFile(join(appConfigDir, SERVER_ADMIN_TOKEN_FILE_NAME), "utf8")).trim();
  const shareAudit = createShareAuditRecorder(createFileAuditLog({ directory: auditDirectory }));
  const server = await createCoreHttpServer({} as never, {
    adminCredential,
    configDir: appConfigDir,
    host: "0.0.0.0",
    onShareEvent: shareAudit.record,
  } as never);
  const base = `http://127.0.0.1:${server.port}`;
  const apiClient: ApiClient = {
    async request(input, init = {}) {
      const { body, headers, method } = init;
      return await fetch(input, { body, headers, method } as RequestInit);
    },
  };
  try {
    return await run({
      auditDirectory,
      base,
      client: new ConversationShareHttpClient({
        apiClient,
        baseUrl: base,
        tokenProvider: async () => token,
      }),
      flush: async () => await shareAudit.flush(),
      token,
    });
  } finally {
    await server.close().catch(() => undefined);
    await rm(configDir, { force: true, recursive: true });
  }
}

function publishRequest(title: string, payloadSha256: string) {
  return conversationSharePreparationRequestSchema.parse({
    access_mode: "public_readonly",
    artifact_count: 0,
    client_request_id: `req-${title}`,
    payload_sha256: payloadSha256,
    schema_version: CONVERSATION_SHARE_SCHEMA_VERSION,
    title,
  });
}

function confirmRequest(rows: unknown[], projectionSha256: string) {
  return conversationShareConfirmRequestSchema.parse({
    disclosure_confirmation: {
      acknowledged_no_secret_detection: true,
      accepted_at: 1_700_000_000_000,
      version: 1,
    },
    integrity: {
      artifact_set_sha256: EMPTY_ARTIFACT_SET_SHA256,
      projection_sha256: projectionSha256,
    },
    projection: { rows },
    selected_product_turn_ids: ["turn-1"],
  });
}

test("发布成功写一条 share/succeeded，主体是 shared-root，target 是分享码", async () => {
  await withAuditedCore(async ({ auditDirectory, client, flush, token }) => {
    const row = userRow("被审计的发布");
    const projection = sha256ConversationShareJson([row]);
    const preparation = await client.createPreparation(publishRequest("审计", projection));
    const record = await client.confirm(
      preparation.preparation_id,
      confirmRequest([row], projection),
    );
    await flush();

    const events = await auditEvents(auditDirectory);
    assert.equal(events.length, 1, "一次成功发布恰好一条分享事件");
    const [event] = events;
    assert.ok(event);
    assert.equal(event.class, "share");
    assert.equal(event.outcome, "succeeded");
    assert.equal(event.actor, "shared-root", "共享凭据是服务器级主体，不并入某个账号");
    assert.equal(event.target, record.share_code);
    assert.equal(event.detail?.reason, "created");
    assert.equal(event.detail?.access_mode, "public_readonly");
    assert.equal(event.detail?.row_count, 1);
    assert.equal(event.detail?.artifact_count, 0);
    assert.equal(event.detail?.expires_at, record.expires_at);
    assert.equal(event.detail?.preparation_id, preparation.preparation_id);

    // 真的落到了磁盘上，而且**不含凭据**——这份文件长期留存、供人翻阅。
    const raw = await auditRawText(auditDirectory);
    assert.ok(raw.includes(record.share_code), "事件必须真的写进分段文件");
    assert.equal(raw.includes(token), false, "凭据绝不能进审计文件");
  });
});

test("被拒的发布留痕为 denied：摘要不符不会静默消失", async () => {
  await withAuditedCore(async ({ auditDirectory, client, flush }) => {
    const row = userRow("内容");
    const projection = sha256ConversationShareJson([row]);
    const preparation = await client.createPreparation(publishRequest("被拒", projection));
    // 投影摘要故意算错：服务端按实收 rows 重算，必须拒并留痕。
    await assert.rejects(
      client.confirm(
        preparation.preparation_id,
        confirmRequest([row], createHash("sha256").update("别的投影").digest("hex")),
      ),
    );
    await flush();

    const events = await auditEvents(auditDirectory);
    assert.equal(events.length, 1);
    assert.equal(events[0]?.outcome, "denied");
    assert.equal(events[0]?.detail?.reason, "integrity_mismatch");
    assert.equal(events[0]?.target, preparation.preparation_id, "失败时 target 落到 preparation");
  });
});

test("匿名读不产生审计事件：审计不是访问流水", async () => {
  await withAuditedCore(async ({ auditDirectory, base, client, flush }) => {
    const row = userRow("读侧");
    const projection = sha256ConversationShareJson([row]);
    const preparation = await client.createPreparation(publishRequest("读", projection));
    const record = await client.confirm(
      preparation.preparation_id,
      confirmRequest([row], projection),
    );
    await flush();
    const afterPublish = (await auditEvents(auditDirectory)).length;

    assert.equal((await fetch(`${base}/shares/${record.share_code}/preview`)).status, 200);
    assert.equal((await fetch(`${base}/shares/capabilities`)).status, 200);
    await flush();

    assert.equal(
      (await auditEvents(auditDirectory)).length,
      afterPublish,
      "读端点不写审计（否则文件退化成访问流水）",
    );
  });
});

test("审计 detail 丢弃凭据类字段：模型层拦截，不靠调用方自律", async () => {
  const directory = await mkdtemp(join(tmpdir(), "quin-share-audit-detail-"));
  try {
    const auditLog = createFileAuditLog({ directory });
    await auditLog.append(
      buildAuditEvent({
        actor: "shared-root",
        class: AuditEventClass.Share,
        // 故意塞一个凭据类字段名：必须整体丢弃，而不是脱敏后保留。
        detail: { reason: "created", token: "super-secret-value" },
        outcome: AuditOutcome.Succeeded,
        target: "code-1",
      }),
    );
    const [event] = await auditLog.read();
    assert.equal(event?.detail?.token, undefined);
    assert.equal(event?.detail?.reason, "created");
    const raw = await auditRawText(directory);
    assert.equal(raw.includes("super-secret-value"), false);
  } finally {
    await rm(directory, { force: true, recursive: true });
  }
});
