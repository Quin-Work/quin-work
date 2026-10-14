import type { Hono } from "hono";
import {
  CONVERSATION_SHARE_SCHEMA_VERSION,
  conversationShareCapabilitiesWireSchema,
  conversationShareConfirmRequestSchema,
  conversationSharePreparationRequestSchema,
  conversationShareRevokeRequestSchema,
} from "@quin/shared";
import {
  ALLOWED_ARTIFACT_SHAPES,
  ERROR_CODES,
  REQUEST_ID_HEADER,
  failure,
  resolvePublicBaseUrl,
  shareRequestIdMiddleware,
  shareUrl,
  success,
  summarizeArtifacts,
} from "./shareWire.js";
import { sha256ConversationShareJson } from "@quin/services/node";
import type { Context } from "hono";
import { createShareAuditEmitters } from "./shareAudit.js";
import { registerConversationShareArtifactUploadRoute } from "./shareArtifactUploadRoute.js";
import { registerConversationShareReadRoutes } from "./shareReadRoutes.js";
import { mayManageShare, type ConversationShareRoutesOptions } from "./shareRouteOptions.js";
import { DEFAULT_CONVERSATION_SHARE_LIMITS } from "./shareStore.js";

/**
 * 自托管分享服务的**写侧**端点（PRD-Quin-Work.md FR-4.8）：
 * capabilities / preparations / artifacts / confirm / revoke。
 *
 * 线上形状与业务码在 `shareWire.ts`（那里写明了四条已经踩过的契约坑）；这里只做
 * 「鉴权已由闸门处理的前提下，把请求落到存储与字节上」。存储与分享码在 `shareStore.ts`。
 *
 * 读侧（preview / continuation / artifacts）在 `shareReadRoutes.ts`——它们对持码匿名访客
 * 开放，另有限流与 private 判定，和写侧不是同一种东西，所以分开两个文件。
 *
 * 鉴权边界（见 `sharedToken.ts`）：写端点 `/shares/preparations*` 受共享凭据闸门保护，
 * 且是**唯一**允许用 `Authorization: Bearer` 传共享凭据的地方。
 *
 * 审计（FR-4.7）：只记写侧成功与拒绝（见 `shareAudit.ts` 的口径），不记匿名读。
 */

export function registerConversationShareRoutes(
  app: Hono,
  options: ConversationShareRoutesOptions,
): void {
  const { store, logger } = options;
  const limits = options.limits ?? DEFAULT_CONVERSATION_SHARE_LIMITS;
  const env = options.env ?? process.env;
  const audit = createShareAuditEmitters(options);
  /** 发布者：`shared-root` 与 userId 都记，`anonymous` 不记（没有归属可谈）。 */
  const publisherOf = (context: Context): string | undefined => {
    const actor = options.callerFor?.(context)?.actor ?? options.actorFor?.(context);
    return actor && actor !== "anonymous" ? actor : undefined;
  };

  // 请求 id 回显（客户端据此关联服务端日志）：实现见 shareWire，路由文件只留接线。
  app.use("/shares/*", shareRequestIdMiddleware());

  // 能力发现必须匿名可达：它是发布流程的第一步，此时客户端还没有任何凭据。
  app.get("/shares/capabilities", (context) =>
    success(
      context,
      conversationShareCapabilitiesWireSchema.parse({
        access_modes: ["private", "public_readonly", "public_importable"],
        allowed_artifacts: ALLOWED_ARTIFACT_SHAPES.map((shape) => ({ ...shape })),
        max_artifact_bytes: limits.maxArtifactBytes,
        max_artifact_count: limits.maxArtifactCount,
        max_payload_bytes: limits.maxPayloadBytes,
        max_rows: limits.maxRows,
        max_total_artifact_bytes: limits.maxTotalArtifactBytes,
        schema_version: CONVERSATION_SHARE_SCHEMA_VERSION,
        ttl_ms: limits.ttlMs,
      }),
    ),
  );

  app.post("/shares/preparations", async (context) => {
    let body: unknown;
    try {
      body = await context.req.json();
    } catch {
      return failure(context, 400, ERROR_CODES.invalid_request, "Request body is not valid JSON");
    }
    const parsed = conversationSharePreparationRequestSchema.safeParse(body);
    if (!parsed.success) {
      return failure(context, 400, ERROR_CODES.invalid_request, "Invalid preparation request");
    }
    if (parsed.data.artifact_count > limits.maxArtifactCount) {
      return failure(context, 413, ERROR_CODES.limit_exceeded, "Artifact count exceeds the limit");
    }
    const preparation = await store.createPreparation({
      accessMode: parsed.data.access_mode,
      artifactCount: parsed.data.artifact_count,
      clientRequestId: parsed.data.client_request_id,
      ...(publisherOf(context) ? { createdBy: publisherOf(context) as string } : {}),
      limits,
      payloadSha256: parsed.data.payload_sha256,
      title: parsed.data.title,
    });
    return success(context, {
      access_mode: preparation.accessMode,
      expires_at: preparation.expiresAt,
      preparation_id: preparation.preparationId,
      status: "preparing",
    });
  });

  // 结果物上传（multipart + 白名单 + 摘要校验）在 `shareArtifactUploadRoute.ts`：
  // 它只做一件事，但这件事有四条校验，混在发布流程里有 400 行的上下文要读。
  registerConversationShareArtifactUploadRoute(app, options);

  app.post("/shares/preparations/:preparationId/confirm", async (context) => {
    const preparationId = context.req.param("preparationId");
    const requestId = context.req.header(REQUEST_ID_HEADER);
    const preparation = await store.getPreparation(preparationId);
    if (!preparation) {
      return failure(context, 404, ERROR_CODES.not_found, "Unknown preparation");
    }

    // 先取**原始文本**再自己 JSON.parse：两个摘要必须对「服务端实际收到的值」重算，
    // 对 zod 解析产物重算会引入一处隐性漂移（未知字段、数值归一化都可能改变规范化结果），
    // 症状是客户端复核失败而服务端认为自己算对了。
    let rawBody: unknown;
    try {
      rawBody = JSON.parse(await context.req.text());
    } catch {
      return failure(context, 400, ERROR_CODES.invalid_request, "Request body is not valid JSON");
    }
    const parsed = conversationShareConfirmRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return failure(context, 400, ERROR_CODES.invalid_request, "Invalid confirm request");
    }
    const rawRows = (rawBody as { projection?: { rows?: unknown } }).projection?.rows;
    if (!Array.isArray(rawRows)) {
      return failure(context, 400, ERROR_CODES.invalid_request, "Invalid confirm request");
    }
    if (rawRows.length > limits.maxRows) {
      return failure(context, 413, ERROR_CODES.limit_exceeded, "Row count exceeds the limit");
    }
    const payloadBytes = Buffer.byteLength(JSON.stringify(rawRows), "utf8");
    if (payloadBytes > limits.maxPayloadBytes) {
      audit.rejection(context, preparationId, "limit_exceeded");
      return failure(context, 413, ERROR_CODES.limit_exceeded, "Payload exceeds the limit");
    }
    // preparation 时声明的数量就是契约：少传就让它当场失败，不要产出一个「内容残缺但码已生效」
    // 的分享——那只能靠访问者发现。
    if (preparation.artifacts.length !== preparation.artifactCount) {
      audit.rejection(context, preparationId, "upload_incomplete");
      return failure(
        context,
        409,
        ERROR_CODES.upload_incomplete,
        "Uploaded artifacts do not match the declared count",
      );
    }

    // 两个摘要都以**服务端手上的字节**重算：结果物集合来自实际收到的制品，投影来自实收 rows。
    // 客户端那份只用于比对——直接落库等于让一份被篡改的请求可以把不一致的摘要写进分享记录。
    // 规范化本身也可能拒绝输入（非有限数值、非法 Unicode、undefined）：那是请求的完整性问题，
    // 不是服务端故障，一律按 3204 回答而不是 500。
    let artifactSetSha256: string;
    let projectionSha256: string;
    try {
      artifactSetSha256 = summarizeArtifacts(preparation.artifacts);
      projectionSha256 = sha256ConversationShareJson(rawRows);
    } catch (error) {
      audit.rejection(context, preparationId, "integrity_mismatch");
      logger.warn(requestId, "[conversation-share] canonicalization failed", {
        preparationId,
        error: error instanceof Error ? error.message : String(error),
      });
      return failure(
        context,
        409,
        ERROR_CODES.integrity_mismatch,
        "Payload cannot be canonicalized for integrity verification",
      );
    }
    if (
      artifactSetSha256 !== parsed.data.integrity.artifact_set_sha256 ||
      projectionSha256 !== parsed.data.integrity.projection_sha256
    ) {
      audit.rejection(context, preparationId, "integrity_mismatch");
      logger.warn(requestId, "[conversation-share] integrity mismatch", {
        preparationId,
        expectedArtifactSet: parsed.data.integrity.artifact_set_sha256,
        actualArtifactSet: artifactSetSha256,
        expectedProjection: parsed.data.integrity.projection_sha256,
        actualProjection: projectionSha256,
      });
      return failure(context, 409, ERROR_CODES.integrity_mismatch, "Share integrity mismatch");
    }

    const share = await store.confirmShare({
      // 落库的是重算值：读取端据此复核，回显与校验从此同一份数字。
      integrity: { artifact_set_sha256: artifactSetSha256, projection_sha256: projectionSha256 },
      preparationId,
      // 存**原始** rows：preview/continuation 回显它们，而客户端的投影摘要正是对这份值算的。
      rows: rawRows,
    });
    // 成功发布才是审计里最该有的一条：谁、以什么访问范围、发了多少制品与行、什么时候过期。
    audit.share(context, {
      accessMode: share.accessMode,
      artifactCount: share.artifacts.length,
      expiresAt: share.expiresAt,
      preparationId,
      reason: "created",
      rowCount: rawRows.length,
      shareCode: share.shareCode,
    });
    const base = resolvePublicBaseUrl(context, env);
    return success(context, {
      access_mode: share.accessMode,
      expires_at: share.expiresAt,
      share_code: share.shareCode,
      share_url: shareUrl(base, share.shareCode),
    });
  });

  /**
   * 撤销分享（FR-4.8）。**POST + 请求体**而不是 `DELETE /shares/:shareCode`：
   * 读端点在 `/shares/:shareCode/*` 这个空间里对匿名访客开放，把写操作挂在同一个
   * 前缀下会让「哪些路径受凭据保护」变成按方法区分——闸门只看路径（`isTokenProtectedPath`），
   * 那样很容易漏。独立前缀 `/shares/revocations` 与 `/shares/preparations` 同构，闸门一句话就能覆盖。
   */
  app.post("/shares/revocations", async (context) => {
    let body: unknown;
    try {
      body = await context.req.json();
    } catch {
      return failure(context, 400, ERROR_CODES.invalid_request, "Request body is not valid JSON");
    }
    // 与发布流程同一套出站契约：`schema_version` 写死常量、多字段即拒。少这一道校验，
    // "客户端与服务端对不齐"就会表现成"撤掉了另一个码"，而那是不可逆的。
    const parsed = conversationShareRevokeRequestSchema.safeParse(body);
    if (!parsed.success) {
      return failure(context, 400, ERROR_CODES.invalid_request, "Invalid revoke request");
    }
    const shareCode = parsed.data.share_code;
    const found = await store.findShare(shareCode);
    if (!found) return failure(context, 404, ERROR_CODES.not_found, "Unknown share code");

    const caller = options.callerFor?.(context);
    if (!mayManageShare(found.share, caller)) {
      // 403 而不是 404：调用者手里已经有码了，确认存在不再泄露额外信息；
      // 而且这条路径受凭据保护，能走到这里的都是已认证身份（管理员/账号/共享凭据）。
      audit.rejection(context, found.share.preparationId, "revoke_denied");
      return failure(context, 403, ERROR_CODES.forbidden, "Not the owner of this share");
    }

    const revoked = await store.revokeShare(shareCode);
    if (!revoked) return failure(context, 404, ERROR_CODES.not_found, "Unknown share code");
    audit.share(context, {
      accessMode: revoked.accessMode,
      artifactCount: revoked.artifacts.length,
      preparationId: revoked.preparationId,
      reason: "revoked",
      shareCode: revoked.shareCode,
    });
    return success(context, { revoked: true, share_code: revoked.shareCode });
  });

  // 读端点（preview / continuation / artifacts）在 `shareReadRoutes.ts`：
  // 限流与 private 判定都在那边，避免读写两侧各判一次而这套判据漂移。
  registerConversationShareReadRoutes(app, options);
}
