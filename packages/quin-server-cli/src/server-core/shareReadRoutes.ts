import type { Hono } from "hono";
import { readFile } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import {
  CONVERSATION_SHARE_SCHEMA_VERSION,
  conversationShareContinuationRequestSchema,
} from "@quin/shared";
import {
  ERROR_CODES,
  REQUEST_ID_HEADER,
  contentDisposition,
  failure,
  resolvePublicBaseUrl,
  resolveReadableShare,
  success,
  toWireArtifact,
} from "./shareWire.js";
import {
  createShareReadGate,
  mayManageShare,
  type ConversationShareRoutesOptions,
} from "./shareRouteOptions.js";

/**
 * 分享的**读端点**（FR-4.8）：preview / continuation / artifacts。
 *
 * 这三个端点是全服务唯一对**持码匿名访客**开放的路径——这就是分享的语义，
 * 也正因为如此，它们肩上有两条别人没有的责任：
 * 1. **限流**（`createShareReadGate`）：不需要凭据就能打的入口必须抗滥用；
 * 2. **private 的判定**（`mayManageShare`）：private 对外一律按"不存在"回答，
 *    只有发布者本人、管理员、共享凭据能读。
 *
 * 写侧（capabilities / preparations / confirm / revoke）在 `shareRoutes.ts`。
 */

export function registerConversationShareReadRoutes(
  app: Hono,
  options: ConversationShareRoutesOptions,
): void {
  const { store, env = process.env } = options;
  const gate = createShareReadGate(options);
  const callerOf = (context: Parameters<typeof resolveReadableShare>[0]) =>
    options.callerFor?.(context);

  /** 读端点的公共前置：先限流（省下后面的存储与字节读），再解析分享与访问范围。 */
  const resolve = async (context: Parameters<typeof resolveReadableShare>[0]) => {
    const throttled = gate.check(context);
    if (throttled) return { response: throttled };
    return await resolveReadableShare(
      context,
      store,
      context.req.param("shareCode") ?? "",
      (share) => mayManageShare(share, callerOf(context)),
    );
  };

  app.get("/shares/:shareCode/preview", async (context) => {
    const resolved = await resolve(context);
    if ("response" in resolved) return resolved.response;
    const { share } = resolved;
    const base = resolvePublicBaseUrl(context, env);
    return success(context, {
      artifacts: share.artifacts.map((artifact) =>
        toWireArtifact(artifact, base, share.shareCode, share.expiresAt),
      ),
      integrity: share.integrity,
      rows: share.rows,
      schema_version: CONVERSATION_SHARE_SCHEMA_VERSION,
      share: {
        access_mode: share.accessMode,
        created_at: share.createdAt,
        expires_at: share.expiresAt,
        title: share.title,
      },
    });
  });

  // POST 而非 GET：客户端带 `{ schema_version, client_request_id }` 请求体调用，
  // 请求体本身就是「调用方读懂了本端契约」的证明（未知形状直接拒绝）。
  app.post("/shares/:shareCode/continuation", async (context) => {
    let body: unknown;
    try {
      body = await context.req.json();
    } catch {
      return failure(context, 400, ERROR_CODES.invalid_request, "Request body is not valid JSON");
    }
    if (!conversationShareContinuationRequestSchema.safeParse(body).success) {
      return failure(context, 400, ERROR_CODES.invalid_request, "Invalid continuation request");
    }

    const resolved = await resolve(context);
    if ("response" in resolved) return resolved.response;
    const { share } = resolved;
    if (share.accessMode !== "public_importable") {
      // 只读分享不允许被续写导入：这是 access_mode 的语义边界，不是可配置项。
      return failure(context, 409, ERROR_CODES.import_not_allowed, "This share is not importable");
    }
    const base = resolvePublicBaseUrl(context, env);
    const grantExpiresAt = store.now() + (options.limits?.ttlMs ?? 0);
    return success(context, {
      artifacts: share.artifacts.map((artifact) =>
        toWireArtifact(artifact, base, share.shareCode, grantExpiresAt),
      ),
      import_grant_expires_at: grantExpiresAt,
      import_grant_id: randomBytes(12).toString("base64url"),
      integrity: share.integrity,
      rows: share.rows,
      schema_version: CONVERSATION_SHARE_SCHEMA_VERSION,
      share: {
        access_mode: share.accessMode,
        created_at: share.createdAt,
        expires_at: share.expiresAt,
        share_id: share.shareId,
        title: share.title,
      },
    });
  });

  app.get("/shares/:shareCode/artifacts/:artifactId", async (context) => {
    const artifactId = context.req.param("artifactId");
    const resolved = await resolve(context);
    if ("response" in resolved) return resolved.response;
    const artifact = resolved.share.artifacts.find(
      (item) => item.descriptor.artifact_id === artifactId,
    );
    if (!artifact) return failure(context, 404, ERROR_CODES.not_found, "Unknown artifact");

    let bytes: Uint8Array<ArrayBuffer>;
    try {
      // 路径不含任何客户端输入（见 artifactStorageName），越界读写不可能发生。
      // `Uint8Array.from` 而不是 `new Uint8Array(buffer)`：后者在 TS 6 里是
      // `Uint8Array<ArrayBufferLike>`，与 Hono `c.body` 要求的 `Uint8Array<ArrayBuffer>` 不兼容。
      bytes = Uint8Array.from(await readFile(artifact.storedPath));
    } catch (error) {
      options.logger.warn(
        context.req.header(REQUEST_ID_HEADER),
        "[conversation-share] artifact bytes missing",
        {
          shareCode: context.req.param("shareCode"),
          artifactId,
          error: error instanceof Error ? error.message : String(error),
        },
      );
      return failure(context, 404, ERROR_CODES.not_found, "Artifact content is unavailable");
    }

    return context.body(bytes, 200, {
      "cache-control": "no-store",
      "content-disposition": contentDisposition(artifact.descriptor.display_name),
      "content-length": String(bytes.byteLength),
      "content-type": artifact.descriptor.mime_type,
      // 这些字节来自别人上传的分享，而响应与自托管实例**同源**：
      // 禁止浏览器按内容嗅探类型，配合上面的 attachment 让内联执行没有入口。
      "x-content-type-options": "nosniff",
    });
  });
}
