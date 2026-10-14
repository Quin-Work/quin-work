import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  CONVERSATION_SHARE_SCHEMA_VERSION,
  conversationShareArtifactDescriptorSchema,
  conversationShareArtifactUploadDataSchema,
  conversationShareCapabilitiesWireSchema,
  conversationShareConfirmDataSchema,
  conversationShareConfirmRequestSchema,
  conversationShareContinuationRequestSchema,
  conversationSharePreparationDataSchema,
  conversationSharePreparationRequestSchema,
  conversationSharePreviewDataSchema,
  narrowConversationShareCapabilities,
  type ApiClient,
} from "@luan/shared";
import {
  SERVER_ADMIN_TOKEN_FILE_NAME,
  resolveServerAdminCredential,
} from "../src/server-core/adminCredential.js";
import { createCoreHttpServer } from "../src/server-core/http.js";
import { ConversationShareStore } from "../src/server-core/shareStore.js";
import {
  ConversationShareHttpClient,
  setDataBaseDir,
  sha256ConversationShareJson,
} from "@luan/services/node";

/**
 * 自托管分享服务（FR-4.8）的端到端契约。
 *
 * 走真实 HTTP 栈（真起 Core + 真发请求）。断言**尽量用 `@luan/shared` 的 schema 与官方客户端
 * 用的同一套形状**——手写字段检查会漂移，而漂移的代价是「分享建得出来、打开全报契约错」：
 *
 * 1. 传输信封是 `{ code: 0, msg, data }` / `{ code, msg }`，不是裸 payload；
 * 2. 鉴权走 **`Authorization: Bearer`**（客户端 `tokenProvider` 的形态），不是 cookie。
 *    注意这是**分享写端点专属**的例外：`/api/*` 与 `/ws` 仍只认 `?token=` / cookie，
 *    两处反向断言在 server-info / team-routes 的测试里。
 * 3. continuation 是 **POST**，带 `{ schema_version, client_request_id }`；
 * 4. preview/continuation 回显的是**完整 descriptor**，只回显展示字段会让读端点整份失败。
 */
async function withCoreServer<T>(
  run: (ctx: { base: string; token: string; close: () => Promise<void> }) => Promise<T>,
): Promise<T> {
  const configDir = await mkdtemp(join(tmpdir(), "luan-share-"));
  const appConfigDir = join(configDir, ".luan", "v2");
  // 关键：Core 内部一律用 `getAppConfigDir()` 定位数据（分享存储也是），它走的是
  // `setDataBaseDir()` > env > homedir 的优先级。不重定向就会把测试数据写进**用户真实**
  // 的 ~/.luan/v2 —— 不但污染本机，还会让两次运行之间共享同一份 shares.json，
  // 「刚建好的 preparation 查不到」这种假失败就再也分不清是代码还是残留数据造成的。
  setDataBaseDir(configDir);
  const adminCredential = await resolveServerAdminCredential({ configDir: appConfigDir, env: {} });
  const token = (
    await readFile(join(appConfigDir, SERVER_ADMIN_TOKEN_FILE_NAME), "utf8")
  ).trim();
  // host 必须是**非回环**：闸门只在 authRequired（= 非回环监听）时装上（见 http.ts）。
  // 不传 host 时默认回环 → 没有闸门 → 「写端点需要鉴权」这条断言会假通过。
  const server = await createCoreHttpServer({} as never, {
    adminCredential,
    configDir: appConfigDir,
    host: "0.0.0.0",
  } as never);
  try {
    return await run({
      base: `http://127.0.0.1:${server.port}`,
      close: server.close,
      token,
    });
  } finally {
    await server.close().catch(() => undefined);
    await rm(configDir, { force: true, recursive: true });
  }
}

const bearer = (token: string) => ({ authorization: `Bearer ${token}` });

async function envelope(response: Response): Promise<{ code: number; data: unknown; msg: string }> {
  return (await response.json()) as { code: number; data: unknown; msg: string };
}

/** 业务码才是客户端分支的依据；状态码只求语义正确，所以两者都断言。 */
async function expectFailure(
  response: Response,
  status: number,
  code: number,
  hint: string,
): Promise<void> {
  const body = await envelope(response);
  assert.equal(response.status, status, `${hint}：状态码（body=${JSON.stringify(body)}）`);
  assert.equal(body.code, code, `${hint}：业务码（msg=${body.msg}）`);
}

/**
 * 两个摘要都**刻意**用客户端那份实现（`@luan/services/node` 导出的同一个函数），
 * 而不是在测试里重写一遍算法：测试自己发明算法时，服务端与客户端不一致也照样"通过"——
 * 真实客户端测试第一次跑就是这个症状（`integrity check failed`）。
 */
function artifactSetSha256(descriptors: Array<{ artifact_id: string }>): string {
  return sha256ConversationShareJson(
    [...descriptors].sort((a, b) => a.artifact_id.localeCompare(b.artifact_id)),
  );
}

function projectionSha256(rows: readonly unknown[]): string {
  return sha256ConversationShareJson(rows);
}

function sha256Of(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

const ARTIFACT_BYTES = new TextEncoder().encode("# 设计稿\n");

function artifactDescriptor(overrides: Record<string, unknown> = {}) {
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

test("capabilities：匿名可达、形状被 wire schema 接受、且声明的类型不会在客户端被丢掉", async () => {
  await withCoreServer(async ({ base }) => {
    const response = await fetch(`${base}/shares/capabilities`);
    assert.equal(response.status, 200);
    const body = await envelope(response);
    assert.equal(body.code, 0);
    const wire = conversationShareCapabilitiesWireSchema.parse(body.data);
    assert.equal(wire.schema_version, CONVERSATION_SHARE_SCHEMA_VERSION);
    assert.ok(wire.access_modes.includes("public_importable"));
    assert.ok(wire.max_rows > 0);

    // 关键不变量：客户端会把不认识的 type 丢掉，再拿被削过的白名单告诉用户「该类型不支持」。
    // 服务端声明的每一项都必须能通过客户端 narrow，否则等于自己给自己制造误判。
    const narrowed = narrowConversationShareCapabilities(wire);
    assert.deepEqual(narrowed.unsupportedArtifactTypes, []);
    assert.deepEqual(narrowed.unsupportedAccessModes, []);
    assert.equal(narrowed.capabilities.allowed_artifacts.length, wire.allowed_artifacts.length);
  });
});

test("写端点必须凭据：匿名与错误 bearer 都被拒", async () => {
  await withCoreServer(async ({ base }) => {
    const body = JSON.stringify(
      conversationSharePreparationRequestSchema.parse({
        access_mode: "public_readonly",
        artifact_count: 0,
        client_request_id: "req-1",
        payload_sha256: "a".repeat(64),
        schema_version: CONVERSATION_SHARE_SCHEMA_VERSION,
        title: "Example",
      }),
    );
    const anonymous = await fetch(`${base}/shares/preparations`, {
      body,
      headers: { "content-type": "application/json" },
      method: "POST",
    });
    assert.equal(anonymous.status, 401, "上传通道不能对匿名访客开放");

    const wrong = await fetch(`${base}/shares/preparations`, {
      body,
      headers: { "content-type": "application/json", ...bearer("not-the-token") },
      method: "POST",
    });
    assert.equal(wrong.status, 401, "错误凭据必须被拒");
  });
});

test("完整发布流程：bearer 发布 → 上传 → 确认 → 匿名预览 → 匿名下载", async () => {
  await withCoreServer(async ({ base, token }) => {
    // 1) 建 preparation。请求体先过一遍出站 schema：测试脚本与真实客户端算的是同一份形状。
    const prepared = await fetch(`${base}/shares/preparations`, {
      body: JSON.stringify(
        conversationSharePreparationRequestSchema.parse({
          access_mode: "public_readonly",
          artifact_count: 1,
          client_request_id: "req-full",
          payload_sha256: sha256Of(ARTIFACT_BYTES),
          schema_version: CONVERSATION_SHARE_SCHEMA_VERSION,
          title: "Spec 讨论",
        }),
      ),
      headers: { "content-type": "application/json", ...bearer(token) },
      method: "POST",
    });
    assert.equal(prepared.status, 200);
    const preparation = conversationSharePreparationDataSchema.parse(
      (await envelope(prepared)).data,
    );
    assert.equal(preparation.status, "preparing");
    assert.equal(preparation.access_mode, "public_readonly");

    // 2) 传结果物。multipart 字段名与客户端一致：descriptor(JSON 字符串) + file。
    const descriptor = artifactDescriptor();
    const form = new FormData();
    form.append("descriptor", JSON.stringify(descriptor));
    form.append("file", new File([ARTIFACT_BYTES], descriptor.display_name, { type: "text/markdown" }));
    const uploaded = await fetch(
      `${base}/shares/preparations/${preparation.preparation_id}/artifacts`,
      { body: form, headers: bearer(token), method: "POST" },
    );
    assert.equal(uploaded.status, 200, `上传被拒：${JSON.stringify(await uploaded.clone().json())}`);
    const artifact = conversationShareArtifactUploadDataSchema.parse(
      (await envelope(uploaded)).data,
    );
    assert.equal(artifact.sha256, sha256Of(ARTIFACT_BYTES), "摘要必须按服务端收到的字节算");
    assert.equal(artifact.size_bytes, ARTIFACT_BYTES.byteLength);

    // 3) 声明的摘要与实收字节不符 → 拒（否则 preview 回显的权威摘要与内容永久矛盾）
    const lyingDescriptor = artifactDescriptor({
      artifact_id: "artifact-liar",
      sha256: "d".repeat(64),
    });
    const lyingForm = new FormData();
    lyingForm.append("descriptor", JSON.stringify(lyingDescriptor));
    lyingForm.append("file", new File([ARTIFACT_BYTES], "liar.md", { type: "text/markdown" }));
    await expectFailure(
      await fetch(`${base}/shares/preparations/${preparation.preparation_id}/artifacts`, {
        body: lyingForm,
        headers: bearer(token),
        method: "POST",
      }),
      409,
      3204,
      "descriptor 与实收字节不符",
    );

    // 4) 白名单外（自托管实例不能变成任意字节的托管点）
    const exeForm = new FormData();
    exeForm.append(
      "descriptor",
      JSON.stringify(
        artifactDescriptor({
          artifact_id: "artifact-exe",
          artifact_type: "text",
          display_name: "payload.exe",
          extension: ".exe",
          mime_type: "application/octet-stream",
        }),
      ),
    );
    exeForm.append("file", new File([ARTIFACT_BYTES], "payload.exe"));
    await expectFailure(
      await fetch(`${base}/shares/preparations/${preparation.preparation_id}/artifacts`, {
        body: exeForm,
        headers: bearer(token),
        method: "POST",
      }),
      415,
      3208,
      "白名单外的类型",
    );

    const confirmBody = (integrity: unknown) => ({
      disclosure_confirmation: {
        acknowledged_no_secret_detection: true,
        accepted_at: 1_700_000_000_000,
        version: 1,
      },
      integrity,
      projection: { rows: [userRow("hi")] },
      selected_product_turn_ids: ["turn-1"],
    });

    // 5) 摘要不一致必须拒（防止把不一致的摘要写进分享记录）。这里只错结果物集合那一半，
    //    投影摘要给对——否则这条断言无法区分是哪个校验拦下的。
    await expectFailure(
      await fetch(`${base}/shares/preparations/${preparation.preparation_id}/confirm`, {
        body: JSON.stringify(
          confirmBody({
            artifact_set_sha256: "c".repeat(64),
            projection_sha256: projectionSha256([userRow("hi")]),
          }),
        ),
        headers: { "content-type": "application/json", ...bearer(token) },
        method: "POST",
      }),
      409,
      3204,
      "结果物集合摘要不符",
    );

    // 5b) 投影摘要不符同样必须拒——服务端按实收 rows 重算，不信客户端声明。
    await expectFailure(
      await fetch(`${base}/shares/preparations/${preparation.preparation_id}/confirm`, {
        body: JSON.stringify(
          confirmBody({
            artifact_set_sha256: artifactSetSha256([descriptor]),
            projection_sha256: projectionSha256([userRow("被改过的内容")]),
          }),
        ),
        headers: { "content-type": "application/json", ...bearer(token) },
        method: "POST",
      }),
      409,
      3204,
      "投影摘要不符",
    );

    // 6) 正确摘要 → 拿到分享码
    const confirmed = await fetch(
      `${base}/shares/preparations/${preparation.preparation_id}/confirm`,
      {
        body: JSON.stringify(
          confirmBody({
            artifact_set_sha256: artifactSetSha256([descriptor]),
            projection_sha256: projectionSha256([userRow("hi")]),
          }),
        ),
        headers: { "content-type": "application/json", ...bearer(token) },
        method: "POST",
      },
    );
    assert.equal(confirmed.status, 200);
    const share = conversationShareConfirmDataSchema.parse((await envelope(confirmed)).data);
    assert.ok(share.share_code.length >= 8);
    assert.ok(share.share_url.endsWith(`/shares/${share.share_code}`));

    // 7) 匿名访客凭码可预览（用客户端那份 preview schema 校验：这就是读端点的契约）
    const preview = await fetch(`${base}/shares/${share.share_code}/preview`);
    assert.equal(preview.status, 200);
    const previewBody = conversationSharePreviewDataSchema.parse((await envelope(preview)).data);
    assert.equal(previewBody.share.title, "Spec 讨论");
    assert.equal(previewBody.rows.length, 1);
    assert.equal(previewBody.artifacts.length, 1);
    const previewArtifact = previewBody.artifacts[0];
    // 展示字段之外，descriptor 的必需字段必须原样回来——只回显展示字段会让整份预览失败。
    assert.equal(previewArtifact?.state, "current");
    assert.equal(previewArtifact?.artifact_version, 1);
    assert.equal(previewArtifact?.logical_artifact_key, "design-doc");
    assert.equal(previewArtifact?.producer_product_turn_id, "turn-1");
    assert.equal(previewArtifact?.artifact_id, descriptor.artifact_id);
    assert.equal(previewArtifact?.size_bytes, ARTIFACT_BYTES.byteLength);

    // 8) 匿名下载制品字节：内容、类型、以及「不被当同源内容执行」的头部
    assert.ok(previewArtifact);
    const downloaded = await fetch(previewArtifact.url);
    assert.equal(downloaded.status, 200);
    assert.equal(downloaded.headers.get("content-type"), "text/markdown");
    assert.equal(downloaded.headers.get("x-content-type-options"), "nosniff");
    assert.match(downloaded.headers.get("content-disposition") ?? "", /attachment;/u);
    assert.deepEqual(new Uint8Array(await downloaded.arrayBuffer()), ARTIFACT_BYTES);

    // 9) public_readonly 不允许续写导入；continuation 是 POST，请求体必须合 schema
    await expectFailure(
      await fetch(`${base}/shares/${share.share_code}/continuation`, {
        body: JSON.stringify(
          conversationShareContinuationRequestSchema.parse({
            client_request_id: "cont-1",
            schema_version: CONVERSATION_SHARE_SCHEMA_VERSION,
          }),
        ),
        headers: { "content-type": "application/json" },
        method: "POST",
      }),
      409,
      3214,
      "只读分享不能被导入续写",
    );
  });
});

test("真实客户端 ConversationShareHttpClient 跑通发布→预览→续写（含客户端侧完整性校验）", async () => {
  await withCoreServer(async ({ base, token }) => {
    // 这是最强的一层验证：**不是**手写 fetch，而是用发布到客户端的那个类去打自托管服务端。
    // 信封形状、Bearer、descriptor 回显、摘要算法只要有一处不一致，这里就会抛。
    const apiClient: ApiClient = {
      async request(input, init = {}) {
        // 分享客户端只用 body/headers/method；`timeoutMs` 是 ApiClient 自己的语义，不转发给 fetch。
        const { body, headers, method } = init;
        return await fetch(input, { body, headers, method } as RequestInit);
      },
    };
    const client = new ConversationShareHttpClient({
      apiClient,
      baseUrl: base,
      tokenProvider: async () => token,
    });

    const capabilities = await client.getCapabilities();
    assert.ok(capabilities.allowed_artifacts.length > 0, "能力发现必须能过客户端的 narrow");

    const preparation = await client.createPreparation(
      conversationSharePreparationRequestSchema.parse({
        access_mode: "public_importable",
        artifact_count: 1,
        client_request_id: "req-real-client",
        payload_sha256: sha256Of(ARTIFACT_BYTES),
        schema_version: CONVERSATION_SHARE_SCHEMA_VERSION,
        title: "真实客户端",
      }),
    );
    assert.equal(preparation.status, "preparing");

    const descriptor = artifactDescriptor();
    const upload = await client.uploadArtifact(
      preparation.preparation_id,
      descriptor,
      new Blob([ARTIFACT_BYTES], { type: "text/markdown" }),
    );
    assert.equal(upload.status, "uploaded");
    assert.equal(upload.sha256, sha256Of(ARTIFACT_BYTES));

    const row = userRow("真实客户端跑通");
    const record = await client.confirm(
      preparation.preparation_id,
      conversationShareConfirmRequestSchema.parse({
        disclosure_confirmation: {
          acknowledged_no_secret_detection: true,
          accepted_at: 1_700_000_000_000,
          version: 1,
        },
        integrity: {
          artifact_set_sha256: artifactSetSha256([descriptor]),
          projection_sha256: projectionSha256([row]),
        },
        projection: { rows: [row] },
        selected_product_turn_ids: ["turn-1"],
      }),
    );

    const preview = await client.getPreview(record.share_code);
    assert.equal(preview.share.title, "真实客户端");
    assert.equal(preview.unsupportedRowCount, 0, "服务端存的行必须能被客户端解码");
    assert.deepEqual(
      preview.rows.map((row) => row.kind),
      ["userInput"],
    );

    // continuation 在客户端内部会重算 integrity 并比对服务端回传的两个摘要——
    // 算法不一致会在这里抛 invalid_contract，而不是悄悄放过。
    const continuation = await client.getContinuation(
      record.share_code,
      conversationShareContinuationRequestSchema.parse({
        client_request_id: "cont-real-client",
        schema_version: CONVERSATION_SHARE_SCHEMA_VERSION,
      }),
    );
    assert.equal(continuation.unsupportedRowCount, 0);
    const downloadUrl = continuation.artifacts[0]?.download_url;
    assert.ok(downloadUrl, "续写导入必须给出可下载地址");
    const downloaded = await fetch(downloadUrl);
    assert.equal(downloaded.status, 200);
    assert.deepEqual(new Uint8Array(await downloaded.arrayBuffer()), ARTIFACT_BYTES);
  });
});

test("凭据优先级端到端：带正确 bearer + 过期 cookie 仍然放行", async () => {
  await withCoreServer(async ({ base, token }) => {
    const response = await fetch(`${base}/shares/preparations`, {
      body: JSON.stringify(
        conversationSharePreparationRequestSchema.parse({
          access_mode: "private",
          artifact_count: 0,
          client_request_id: "req-precedence",
          payload_sha256: "a".repeat(64),
          schema_version: CONVERSATION_SHARE_SCHEMA_VERSION,
          title: "Precedence",
        }),
      ),
      headers: {
        "content-type": "application/json",
        // 环境里残留的旧 cookie 不能遮住本次请求显式携带的凭据。
        cookie: "luan_lite_token=stale-token",
        ...bearer(token),
      },
      method: "POST",
    });
    assert.equal(response.status, 200);
  });
});

test("unknown / private 分享码：预览按不存在回答，不泄露存在性", async () => {
  await withCoreServer(async ({ base, token }) => {
    await expectFailure(
      await fetch(`${base}/shares/definitely-not-a-code/preview`),
      404,
      3211,
      "未知分享码",
    );

    // private 分享：连发布者之外的任何读取（包括带凭据的）都不该从公开读端点取到内容。
    const privateShare = await fetch(`${base}/shares/preparations`, {
      body: JSON.stringify(
        conversationSharePreparationRequestSchema.parse({
          access_mode: "private",
          artifact_count: 0,
          client_request_id: "req-private",
          payload_sha256: "a".repeat(64),
          schema_version: CONVERSATION_SHARE_SCHEMA_VERSION,
          title: "私密",
        }),
      ),
      headers: { "content-type": "application/json", ...bearer(token) },
      method: "POST",
    });
    const preparation = conversationSharePreparationDataSchema.parse(
      (await envelope(privateShare)).data,
    );
    const confirmed = await fetch(
      `${base}/shares/preparations/${preparation.preparation_id}/confirm`,
      {
        body: JSON.stringify({
          disclosure_confirmation: {
            acknowledged_no_secret_detection: true,
            accepted_at: 1_700_000_000_000,
            version: 1,
          },
          integrity: {
            artifact_set_sha256: artifactSetSha256([]),
            projection_sha256: projectionSha256([userRow("私密内容")]),
          },
          projection: { rows: [userRow("私密内容")] },
          selected_product_turn_ids: ["turn-1"],
        }),
        headers: { "content-type": "application/json", ...bearer(token) },
        method: "POST",
      },
    );
    const share = conversationShareConfirmDataSchema.parse((await envelope(confirmed)).data);
    const preview = await fetch(`${base}/shares/${share.share_code}/preview`);
    await expectFailure(preview, 404, 3211, "private 分享对外一律按不存在");
  });
});

test("存储层：过期区分、pruneExpired 清字节、文件版本为 2", async () => {
  const directory = await mkdtemp(join(tmpdir(), "luan-share-store-"));
  try {
    let now = 1_700_000_000_000;
    const store = new ConversationShareStore({ directory, now: () => now });
    const limits = {
      maxArtifactBytes: 1024,
      maxArtifactCount: 4,
      maxPayloadBytes: 1024,
      maxRows: 10,
      maxTotalArtifactBytes: 4096,
      ttlMs: 1_000,
    };
    const preparation = await store.createPreparation({
      accessMode: "public_readonly",
      artifactCount: 1,
      clientRequestId: "req-store",
      limits,
      payloadSha256: "a".repeat(64),
      title: "存储",
    });
    const storedPath = store.artifactPath(preparation.preparationId, "artifact-1");
    await store.ensureArtifactDirectory(preparation.preparationId);
    await writeFile(storedPath, ARTIFACT_BYTES);
    await store.addArtifact(preparation.preparationId, {
      descriptor: artifactDescriptor(),
      sha256: sha256Of(ARTIFACT_BYTES),
      sizeBytes: ARTIFACT_BYTES.byteLength,
      storedPath,
    });
    const share = await store.confirmShare({
      integrity: {
        artifact_set_sha256: artifactSetSha256([artifactDescriptor()]),
        projection_sha256: projectionSha256([userRow("hi")]),
      },
      preparationId: preparation.preparationId,
      rows: [userRow("hi")],
    });

    // 未过期：可读
    const live = await store.findShare(share.shareCode);
    assert.equal(live?.expired, false);

    // 过期后仍能查到记录（只是 expired=true）——读端点要靠这个区分 3211 / 3212
    now += limits.ttlMs + 1;
    const expired = await store.findShare(share.shareCode);
    assert.equal(expired?.expired, true, "过期必须可区分于不存在");
    assert.equal(await store.findShare("missing"), undefined);

    // prune 之后记录与字节都不再存在
    assert.equal(await store.pruneExpired(), 1);
    assert.equal(await store.findShare(share.shareCode), undefined);
    assert.equal(existsSync(storedPath), false, "过期分享的制品字节必须一并清掉");
    assert.equal(await store.pruneExpired(), 0, "二次清理是幂等的");

    const persisted = JSON.parse(await readFile(join(directory, "shares.json"), "utf8")) as {
      version: number;
    };
    assert.equal(persisted.version, 2);
  } finally {
    await rm(directory, { force: true, recursive: true });
  }
});
