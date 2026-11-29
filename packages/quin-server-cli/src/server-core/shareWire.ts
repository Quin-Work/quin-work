import type { Context, MiddlewareHandler } from "hono";
import { createHash, randomUUID } from "node:crypto";
import type { ConversationShareArtifactDescriptor } from "@quin/shared";
import { sha256ConversationShareJson } from "@quin/services/node";
import type { ConversationShareStore, StoredArtifact, StoredShare } from "./shareStore.js";

/**
 * 分享服务的**线上形状**：信封、业务码、白名单与链接拼装（PRD-Quin-Work.md FR-4.8）。
 *
 * 与 `shareRoutes.ts` 的分工：这里只回答「字节长什么样」，不碰 Hono 路由与存储。
 * 拆出来的直接原因是 `max-lines`——但它同时让「客户端契约」集中在一处，
 * 改协议时不必在路由处理器之间翻找。
 *
 * 契约来源是 `@quin/shared` 的 conversation-share.ts 与既有客户端
 * `packages/services/src/conversation-share/conversationShareHttpClient.ts`。四件已经踩过的事：
 *
 * 1. **传输信封**：成功是 `{ code: 0, msg, data }`，失败是 `{ code: <业务码>, msg }`。
 *    直接返回裸 payload 会让客户端整条判成 `invalid_contract`——分享建得出来、打开全报错。
 * 2. **鉴权是 Bearer**（且只在分享写端点上，见 `sharedToken.ts` 的 `allowsBearerSharedToken`）。
 * 3. **continuation 是 POST**：它带 `{ schema_version, client_request_id }` 请求体。
 * 4. **结果物 descriptor 原样回显**：客户端按 descriptor 全字段校验 preview/continuation。
 */

export const PUBLIC_BASE_URL_ENV = "QUIN_SHARE_BASE_URL";
export const REQUEST_ID_HEADER = "x-request-id";
/** 与客户端 `normalizeRequestId` 同规则：只回显安全字符，避免把任意输入反射进响应头。 */
export const REQUEST_ID_PATTERN = /^[A-Za-z0-9._:-]{1,128}$/u;

/**
 * 允许上传的结果物白名单——**与服务端能承诺、客户端能产出的一致**。
 *
 * 取值来自 `packages/shared/src/conversation-preview-artifacts.ts` 的 `PREVIEW_FILE_TYPES`
 * （那才是「客户端到底会拿什么来上传」的唯一事实来源），并把其中的 media 项排除：
 * shared 明确写着 video/audio 不进可上传枚举。`image` 当前尚无候选来源，保留是为了让
 * 「生成图片」这类产物接进来时不用改协议。
 *
 * `type` 必须是 `conversationArtifactTypeSchema` 的取值，否则客户端 narrow 时会把它丢掉，
 * 然后拿被削过的白名单反过来告诉用户「该类型不支持」。
 */
export const ALLOWED_ARTIFACT_SHAPES = [
  { type: "md", extensions: [".md"], mime_types: ["text/markdown"] },
  { type: "html", extensions: [".html", ".htm"], mime_types: ["text/html"] },
  {
    type: "docx",
    extensions: [".docx"],
    mime_types: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
  },
  {
    type: "xlsx",
    extensions: [".xlsx"],
    mime_types: ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
  },
  {
    type: "pptx",
    extensions: [".pptx"],
    mime_types: ["application/vnd.openxmlformats-officedocument.presentationml.presentation"],
  },
  { type: "pdf", extensions: [".pdf"], mime_types: ["application/pdf"] },
  {
    type: "image",
    extensions: [".png", ".jpg", ".jpeg", ".webp", ".gif"],
    mime_types: ["image/png", "image/jpeg", "image/webp", "image/gif"],
  },
] as const;

/**
 * 业务码（见 `conversationShareKnownErrorCodeSchema` 与客户端的 kind 映射）。
 * 只用品类里已有的码：客户端把 3203/3204 都当 `invalid_contract`，3209 是限额，
 * 3211/3212 是「不存在 / 已过期」——语义边界不是可配置项。
 */
export const ERROR_CODES = {
  /** 限流（读端点）。与官方码空间里的 `rate_limited` 同值，客户端已有映射。 */
  rate_limited: 3002,
  invalid_request: 3203,
  integrity_mismatch: 3204,
  artifact_not_allowed: 3208,
  limit_exceeded: 3209,
  upload_incomplete: 3210,
  not_found: 3211,
  expired: 3212,
  import_not_allowed: 3214,
  /** 撤销被拒：调用者不是发布者、管理员或共享凭据（FR-4.8 的撤销端点）。 */
  forbidden: 3216,
  /** 状态冲突（例如对未撤销的分享执行恢复）。 */
  conflict: 3217,
  /** 分享已被发布者撤销（Q7）：恢复前一律按不可访问处理。 */
  revoked: 3218,
} as const;

/** 出错时返回的 HTTP 状态码。业务码才是客户端分支的依据，状态码只求语义正确。 */
export type FailureStatus = 400 | 403 | 404 | 409 | 410 | 413 | 415 | 429;

export function success(context: Context, data: unknown): Response {
  return context.json({ code: 0, data, msg: "" });
}

export function failure(
  context: Context,
  status: FailureStatus,
  code: number,
  msg: string,
): Response {
  return context.json({ code, msg }, status);
}

/** 撤销请求体里的 `share_code`：非字符串或空串都算缺字段。 */
export function readShareCodeField(body: unknown): string | undefined {
  if (!body || typeof body !== "object") return undefined;
  const value = (body as Record<string, unknown>)["share_code"];
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : undefined;
}

/**
 * 公开链接的基址：优先 `QUIN_SHARE_BASE_URL`（PRD 445 行的环境变量表点名了它），
 * 否则回落到本次请求的 origin——自托管场景下两者一致，前者用于反代/自定义域名。
 */
export function resolvePublicBaseUrl(context: Context, env: NodeJS.ProcessEnv): string {
  const configured = env[PUBLIC_BASE_URL_ENV]?.trim();
  if (configured) return configured.replace(/\/+$/u, "");
  const url = new URL(context.req.url);
  return `${url.protocol}//${url.host}`;
}

/**
 * 制品下载地址**带分享码**：`/shares/<code>/artifacts/<id>`。
 *
 * 单凭 artifact_id 无法授权——不同分享的 artifact_id 会撞（客户端按本地实体命名），
 * 而且那等于「知道一个 id 就能下载任意制品」。分享码本身就是访问凭据，把它放进路径，
 * 「拿得到链接」与「看得到内容」才是同一件事（这也是预览页能匿名打开的原因）。
 */
export function artifactDownloadUrl(base: string, shareCode: string, artifactId: string): string {
  return `${base}/shares/${encodeURIComponent(shareCode)}/artifacts/${encodeURIComponent(artifactId)}`;
}

export function shareUrl(base: string, shareCode: string): string {
  return `${base}/shares/${encodeURIComponent(shareCode)}`;
}

export function sha256Hex(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

/**
 * 结果物集合摘要：**与客户端 verifyConversationShareIntegrity 完全同源**——
 * 按 artifact_id 排序后对 descriptor 集合做规范 JSON 哈希。
 *
 * 服务端不能自己发明一套（例如「id:sha256 换行拼接」）：客户端在读端点会用同一份
 * 摘要复核服务端回传的 artifacts，算法不一致就是「分享建得出来、打开永远校验失败」。
 * url / download_url 这类服务端附加字段由客户端在复核时剥掉（见 ARTIFACT_URL_KEYS），
 * 所以入库的 descriptor 保持上传原样即可。
 */
export function summarizeArtifacts(artifacts: readonly StoredArtifact[]): string {
  return sha256ConversationShareJson(
    [...artifacts]
      .sort((a, b) => a.descriptor.artifact_id.localeCompare(b.descriptor.artifact_id))
      .map((artifact) => artifact.descriptor),
  );
}

/**
 * 白名单判定按 **扩展名 + MIME**，与客户端自己的判定完全同构
 * （`conversationShareService.ts` 的 `findAllowedArtifact`：`extension` 与 `mime_types` 比对，
 * **不比 type**）。服务端若额外要求 type 相等，就会拒掉客户端自认为合法的上传——
 * 那正是「md 曾被误判成不支持」的同类错误。
 *
 * 扩展名与 MIME 先归一化：`.MD` 与 `text/markdown; charset=utf-8` 是同一种东西。
 */
export function isAllowedArtifact(descriptor: ConversationShareArtifactDescriptor): boolean {
  const extension = descriptor.extension.trim().toLowerCase();
  const mimeType = descriptor.mime_type.split(";")[0]?.trim().toLowerCase() ?? "";
  return ALLOWED_ARTIFACT_SHAPES.some(
    (shape) =>
      (shape.extensions as readonly string[]).includes(extension) &&
      (shape.mime_types as readonly string[]).includes(mimeType),
  );
}

/**
 * 制品在磁盘上的文件名**不是**客户端给的 id，而是它的摘要。
 *
 * `artifact_id` 只受「非空字符串」约束，照它拼路径等于把 `../../` 写进文件系统——
 * 自托管实例是公网可打的，必须按不可信输入处理。摘要同时天然去重、且与 id 一一对应。
 */
export function artifactStorageName(artifactId: string): string {
  return createHash("sha256").update(artifactId, "utf8").digest("hex");
}

export function toWireArtifact(
  artifact: StoredArtifact,
  base: string,
  shareCode: string,
  urlExpiresAt: number,
): Record<string, unknown> {
  const url = artifactDownloadUrl(base, shareCode, artifact.descriptor.artifact_id);
  return {
    ...artifact.descriptor,
    // 回显服务端按实收字节算出的权威值，而不是 descriptor 里的声明值（上传时已比对一致）。
    sha256: artifact.sha256,
    size_bytes: artifact.sizeBytes,
    url,
    url_expires_at: urlExpiresAt,
    download_url: url,
    download_url_expires_at: urlExpiresAt,
  };
}

export function contentDisposition(displayName: string): string {
  // 只保留可见 ASCII 做 plain filename，其余交给 filename*（RFC 5987）——中文文件名需要后者。
  const ascii = displayName.replace(/[^\x20-\x7e]/gu, "_").replace(/["\\]/gu, "_");
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(displayName)}`;
}

/**
 * 请求 id 回显中间件：客户端会读响应上的 `x-request-id` 做诊断关联，
 * 回显来件（**可信字符集**，避免把任意输入反射进响应头）或生成一个。
 */
export function shareRequestIdMiddleware(): MiddlewareHandler {
  return async (context, next) => {
    const incoming = context.req.header(REQUEST_ID_HEADER)?.trim();
    context.header(
      REQUEST_ID_HEADER,
      incoming && REQUEST_ID_PATTERN.test(incoming) ? incoming : randomUUID(),
    );
    await next();
  };
}

export type ShareResolution = { share: StoredShare } | { response: Response };

/**
 * 公开读的统一前置：不存在 3211、已过期 3212、private 按不存在回答。
 *
 * private 不给单独的「无权限」码：那等于确认「这里确实有一个分享」，
 * 而分享码是可转发的，确认存在本身就是信息泄露。
 *
 * `canReadPrivate` 是 private 的**唯一**放行口：调用方（路由）用调用者身份与分享的
 * `createdBy` 判定。缺省时一律不放行——「没接身份就把 private 当公开」是最坏的默认值。
 */
export async function resolveReadableShare(
  context: Context,
  store: ConversationShareStore,
  shareCode: string,
  canReadPrivate?: (share: StoredShare) => boolean,
): Promise<ShareResolution> {
  const found = await store.findShare(shareCode);
  if (!found)
    return { response: failure(context, 404, ERROR_CODES.not_found, "Unknown share code") };
  if (found.expired) {
    return { response: failure(context, 410, ERROR_CODES.expired, "This share has expired") };
  }
  // 已撤销与已过期分开报：撤销可恢复、过期不可恢复，客户端文案与操作入口不同（Q7）。
  if (found.revoked) {
    return {
      response: failure(context, 410, ERROR_CODES.revoked, "This share has been revoked"),
    };
  }
  if (found.share.accessMode === "private" && !canReadPrivate?.(found.share)) {
    return { response: failure(context, 404, ERROR_CODES.not_found, "Unknown share code") };
  }
  return { share: found.share };
}
