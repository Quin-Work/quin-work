import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  CONVERSATION_SHARE_SCHEMA_VERSION,
  conversationShareArtifactDescriptorSchema,
  conversationShareConfirmDataSchema,
  conversationSharePreparationDataSchema,
  conversationSharePreparationRequestSchema,
} from "@luan/shared";
import { createAuthThrottle } from "@luan/services";
import { createAccountAuthService, createAccountsStore } from "@luan/services/node";
import {
  SERVER_ADMIN_TOKEN_FILE_NAME,
  resolveServerAdminCredential,
} from "../../src/server-core/adminCredential.js";
import { createCoreHttpServer } from "../../src/server-core/http.js";
import { setDataBaseDir, sha256ConversationShareJson } from "@luan/services/node";

/**
 * 分享端点测试的公共装置（FR-4.8）。
 *
 * 走真实 HTTP 栈（真起 Core + 真发请求），断言尽量用 `@luan/shared` 的 schema，
 * 与官方客户端共用同一份形状——手写字段检查会漂移，而漂移的代价是
 * 「分享建得出来、打开全报契约错」。
 *
 * 拆成 helper 的原因：发布流程要在「生命周期」（撤销 / private / 限流）那组测试里反复用，
 * 抄一份必然与这里漂移，而漂移的测试比没有测试更危险。
 */

export interface ShareTestContext {
  base: string;
  /** 共享凭据（破窗路径）。 */
  token: string;
  /** 仅在 `withAccounts` 时存在：一个已注册的**成员**账号，测试自行登录拿会话。 */
  member?: { password: string; username: string };
  close: () => Promise<void>;
}

export async function withCoreServer<T>(
  run: (ctx: ShareTestContext) => Promise<T>,
  options: { withAccounts?: boolean } = {},
): Promise<T> {
  const configDir = await mkdtemp(join(tmpdir(), "luan-share-"));
  const appConfigDir = join(configDir, ".luan", "v2");
  // 关键：Core 内部一律用 `getAppConfigDir()` 定位数据（分享存储也是），它走的是
  // `setDataBaseDir()` > env > homedir 的优先级。不重定向就会把测试数据写进**用户真实**
  // 的 ~/.luan/v2 —— 不但污染本机，还会让两次运行之间共享同一份 shares.json，
  // 「刚建好的 preparation 查不到」这种假失败就再也分不清是代码还是残留数据造成的。
  setDataBaseDir(configDir);
  const adminCredential = await resolveServerAdminCredential({ configDir: appConfigDir, env: {} });
  const token = (await readFile(join(appConfigDir, SERVER_ADMIN_TOKEN_FILE_NAME), "utf8")).trim();

  // 账号体系按需开启：分享生命周期里只有「非发布者的账号」这类用例需要它，
  // 而每多接一个存储都要在 finally 里收拾，默认不开更省事。
  const member = options.withAccounts
    ? { password: "another good passphrase", username: "bob" }
    : undefined;
  const accountsStore = member
    ? createAccountsStore({ path: join(appConfigDir, "accounts.db") })
    : undefined;
  const accountAuth = accountsStore
    ? createAccountAuthService({ onAuditFailure: () => undefined, store: accountsStore })
    : undefined;
  if (accountAuth && member) {
    await accountAuth.register({ password: member.password, username: member.username });
  }

  // host 必须是**非回环**：闸门只在 authRequired（= 非回环监听）时装上（见 http.ts）。
  // 不传 host 时默认回环 → 没有闸门 → 「写端点需要鉴权」这条断言会假通过。
  const server = await createCoreHttpServer(
    {} as never,
    {
      adminCredential,
      configDir: appConfigDir,
      host: "0.0.0.0",
      ...(accountAuth
        ? {
            accountAuth,
            authThrottle: createAuthThrottle({ baseCooldownMs: 60_000, maxCooldownMs: 60_000 }),
          }
        : {}),
    } as never,
  );
  try {
    return await run({
      base: `http://127.0.0.1:${server.port}`,
      close: server.close,
      ...(member ? { member } : {}),
      token,
    });
  } finally {
    await server.close().catch(() => undefined);
    accountsStore?.close();
    await rm(configDir, { force: true, recursive: true });
  }
}

export const bearer = (token: string) => ({ authorization: `Bearer ${token}` });

export async function envelope(
  response: Response,
): Promise<{ code: number; data: unknown; msg: string }> {
  return (await response.json()) as { code: number; data: unknown; msg: string };
}

/** 业务码才是客户端分支的依据；状态码只求语义正确，所以两者都断言。 */
export async function expectFailure(
  response: Response,
  status: number,
  code: number,
  hint: string,
): Promise<void> {
  const body = await envelope(response);
  assert.equal(response.status, status, `${hint}：状态码（body=${JSON.stringify(body)}）`);
  assert.equal(body.code, code, `${hint}：业务码（msg=${body.msg}）`);
}

export function artifactSetSha256(descriptors: Array<{ artifact_id: string }>): string {
  return sha256ConversationShareJson(
    [...descriptors].sort((a, b) => a.artifact_id.localeCompare(b.artifact_id)),
  );
}

export function projectionSha256(rows: readonly unknown[]): string {
  return sha256ConversationShareJson(rows);
}

export function sha256Of(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export const ARTIFACT_BYTES = new TextEncoder().encode("# 设计稿\n");

export function artifactDescriptor(overrides: Record<string, unknown> = {}) {
  return conversationShareArtifactDescriptorSchema.parse({
    artifact_id: "artifact-1",
    logical_artifact_key: "design-doc",
    producer_product_turn_id: "turn-1",
    artifact_version: 1,
    state: "current",
    ref: "luan-artifact://share/artifact-1",
    artifact_type: "md",
    display_name: "设计稿.md",
    extension: ".md",
    mime_type: "text/markdown",
    size_bytes: ARTIFACT_BYTES.byteLength,
    sha256: sha256Of(ARTIFACT_BYTES),
    ...overrides,
  });
}

/** 一行合法投影：字段来自 shared 的 rows schema，不再手写猜测。 */
export function userRow(text: string) {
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

/**
 * 走完发布流程（preparation → confirm），返回分享码。
 *
 * 不带结果物：撤销与 private 的语义不需要字节，而多传一份字节只会让断言更长。
 */
export async function publishShare(
  context: ShareTestContext,
  options: {
    accessMode: "private" | "public_importable" | "public_readonly";
    clientRequestId: string;
    rows?: readonly unknown[];
    title?: string;
  },
): Promise<string> {
  const prepared = await fetch(`${context.base}/shares/preparations`, {
    body: JSON.stringify(
      conversationSharePreparationRequestSchema.parse({
        access_mode: options.accessMode,
        artifact_count: 0,
        client_request_id: options.clientRequestId,
        payload_sha256: "a".repeat(64),
        schema_version: CONVERSATION_SHARE_SCHEMA_VERSION,
        title: options.title ?? "分享",
      }),
    ),
    headers: { "content-type": "application/json", ...bearer(context.token) },
    method: "POST",
  });
  const preparation = conversationSharePreparationDataSchema.parse((await envelope(prepared)).data);

  const rows = options.rows ?? [userRow("内容")];
  const confirmed = await fetch(
    `${context.base}/shares/preparations/${preparation.preparation_id}/confirm`,
    {
      body: JSON.stringify({
        disclosure_confirmation: {
          acknowledged_no_secret_detection: true,
          accepted_at: 1_700_000_000_000,
          version: 1,
        },
        integrity: {
          artifact_set_sha256: artifactSetSha256([]),
          projection_sha256: projectionSha256(rows),
        },
        projection: { rows },
        selected_product_turn_ids: ["turn-1"],
      }),
      headers: { "content-type": "application/json", ...bearer(context.token) },
      method: "POST",
    },
  );
  return conversationShareConfirmDataSchema.parse((await envelope(confirmed)).data).share_code;
}
