/* eslint-disable max-lines -- SCIM 的六个端点与鉴权、审计、错误信封同属一份契约，拆开会让「支持什么」散落多处。 */
import type { Context, Hono } from "hono";
import { SCIM_MAX_RESULTS, scimCreateUserSchema, scimPatchSchema, type ScimService } from "@quin/services/scim";
import { createScimAuditEmitter, type CoreScimEvent } from "./scimAudit.js";
import { SCIM_TOKEN_ENV, readScimBearerToken, type ScimCredential } from "./scimToken.js";

/**
 * SCIM 2.0 的 HTTP 路由（PRD-Quin-Work.md FR-9.9）。
 *
 * **鉴权是本模块自己的责任，这是它与其它 `/api/*` 路由最大的不同**：
 * 闸门（`createCoreAuthGate` → `isTokenProtectedPath`）只认 `/api/*`、`/ws*` 与分享写端点，
 * 不覆盖 `/scim/*`。如果这里少写一行校验，暴露出去的就是一个**匿名开户接口**——
 * 它比匿名读更糟：攻击者能给自己建号，再走正常登录流程拿到会话。
 *
 * 因此三条硬口径：
 *   ① 凭据来自**独立**的 `QUIN_SCIM_TOKEN`（理由见 `scimToken.ts`），与运维共享凭据分开；
 *   ② **没配置凭据时整组端点拒绝**（503），而不是"没配 = 不校验"；
 *   ③ 校验放在 **`/scim/v2/*` 的 middleware** 里而不是逐个端点里——逐个写迟早漏一个，
 *      而漏的那一个就是上面说的开户口子。注册顺序保证 middleware 在端点之前生效。
 *
 * 关于错误：一律用 SCIM 的错误信封 `{schemas, detail, status}`（RFC 7644 §3.12），
 * `status` 是**字符串**。目录客户端会解析这个结构来给人看，回一个裸 JSON 只会被显示成
 * "unknown error"，运维拿着它没法定位。
 */

export const SCIM_ROUTE_PREFIX = "/scim/v2";

/** `ServiceProviderConfig` 的大小写按 RFC 7644 §4 的写法（目录客户端就按这个大小写请求）。 */
const SCIM_SERVICE_PROVIDER_CONFIG_PATH = `${SCIM_ROUTE_PREFIX}/ServiceProviderConfig`;
const SCIM_USERS_PATH = `${SCIM_ROUTE_PREFIX}/Users`;
const SCIM_USER_PATH = `${SCIM_ROUTE_PREFIX}/Users/:id`;

const SCIM_CONTENT_TYPE = "application/scim+json";
const SCIM_ERROR_SCHEMA = "urn:ietf:params:scim:api:messages:2.0:Error";
const SCIM_SERVICE_PROVIDER_CONFIG_SCHEMA =
  "urn:ietf:params:scim:schemas:core:2.0:ServiceProviderConfig";
/** 配置目录的人需要一个可查的地址；写在能力清单里比写在 README 里更容易被找到。 */
const SCIM_DOCUMENTATION_URI = "https://www.quinwork.com/docs/scim";

export interface ScimRouteOptions {
  /** SCIM 的独立凭据；缺省 = 未启用（整组回答 503）。 */
  readonly credential?: ScimCredential | undefined;
  /** 账号侧的服务；缺省 = 该部署没有账号体系（整组回答 503）。 */
  readonly service?: ScimService | undefined;
  /** 审计生产者（FR-4.7）。缺省时不记录。 */
  readonly audit?: { record: (event: CoreScimEvent) => void } | undefined;
  /** 拒绝事件的来源地址解析（FR-4.5 的信任边界）；缺省时审计里不带来源。 */
  readonly resolveSource?: ((context: Context) => string) | undefined;
}

function scimBody(
  context: Context,
  body: unknown,
  status: 200 | 201,
  headers: Record<string, string> = {},
): Response {
  return context.body(JSON.stringify(body), status, { "content-type": SCIM_CONTENT_TYPE, ...headers });
}

function scimFail(context: Context, status: 400 | 401 | 404 | 409 | 503, detail: string): Response {
  return context.body(
    JSON.stringify({ detail, schemas: [SCIM_ERROR_SCHEMA], status: String(status) }),
    status,
    { "content-type": SCIM_CONTENT_TYPE },
  );
}

function scimNotFound(context: Context, detail: string): Response {
  return context.body(
    JSON.stringify({ detail, schemas: [SCIM_ERROR_SCHEMA], status: "404" }),
    404,
    { "content-type": SCIM_CONTENT_TYPE },
  );
}

/** 解析整数查询参数。返回 `"invalid"` 表示格式错误——回 400 而不是当成缺省值。 */
function readIntegerParameter(raw: string | null): number | "invalid" | undefined {
  if (raw === null || raw.trim() === "") return undefined;
  if (!/^-?\d+$/u.test(raw.trim())) return "invalid";
  return Number(raw.trim());
}

async function readJsonObject(context: Context): Promise<Record<string, unknown> | undefined> {
  const body: unknown = await context.req.json().catch(() => undefined);
  return body !== null && typeof body === "object" && !Array.isArray(body)
    ? (body as Record<string, unknown>)
    : undefined;
}

/**
 * 能力清单。**诚实地声明支持范围**：这里写 `patch.supported: true` 而实现只认
 * `replace active`，多出来的部分由端点回 400 说明（见 `interpretScimPatch`）。
 * 目录客户端据此决定"用 PATCH 停用"还是"用 DELETE 停用"，声明错了它就会挑错路走。
 */
function serviceProviderConfig(context: Context): Response {
  const base = new URL(context.req.url).origin;
  return scimBody(
    context,
    {
      authenticationSchemes: [
        {
          description: `持有 ${SCIM_TOKEN_ENV} 的 OAuth 2.0 持有者令牌（Authorization: Bearer）。`,
          name: "OAuth Bearer Token",
          primary: true,
          specUri: "https://www.rfc-editor.org/rfc/rfc6750.html",
          type: "oauthbearertoken",
        },
      ],
      bulk: { maxOperations: 0, maxPayloadSize: 0, supported: false },
      changePassword: { supported: false },
      documentationUri: SCIM_DOCUMENTATION_URI,
      etag: { supported: false },
      filter: { maxResults: SCIM_MAX_RESULTS, supported: true },
      // 只认 `userName eq "…"`。SCIM 没有"部分支持过滤器"的声明位，所以额外给一个自述字段，
      // 好过让运维从「配好了却回 400」里猜。
      "x-quin-supported-filters": 'userName eq "<value>"',
      "x-quin-supported-patch-operations": "replace active",
      meta: {
        location: `${base}${SCIM_SERVICE_PROVIDER_CONFIG_PATH}`,
        resourceType: "ServiceProviderConfig",
      },
      patch: { supported: true },
      schemas: [SCIM_SERVICE_PROVIDER_CONFIG_SCHEMA],
      sort: { supported: false },
    },
    200,
  );
}

export function registerScimRoutes(app: Hono, options: ScimRouteOptions = {}): void {
  const audit = createScimAuditEmitter(options);
  const emitRejection = (context: Context): void => {
    const source = options.resolveSource?.(context);
    audit.emit({
      ...(source === undefined ? {} : { source }),
      reason: "auth_rejected",
      target: new URL(context.req.url).pathname,
    });
  };

  /**
   * 整组端点的闸门。**必须注册在下面所有端点之前**（Hono 的 middleware 只作用于其后注册的处理器）。
   *
   * 两个拒绝分支的语义分得很清楚：
   *   - 未配置凭据 → **503**：服务端少了配置，重试无用，得让运维去改；回 401 会让目录
   *     反复重试并最终把人锁在"凭据无效"的错误假设里；
   *   - 凭据不对 → **401 + `WWW-Authenticate`**：目录据此提示"token 过期/填错"。
   *     这里**不记**审计的 `detail` 里放凭据，连长度都不放（AGENTS.md：凭据不进日志与归档）。
   */
  app.use(`${SCIM_ROUTE_PREFIX}/*`, async (context, next) => {
    const credential = options.credential;
    if (!credential) {
      return scimFail(
        context,
        503,
        `SCIM 未启用：请在服务端设置 ${SCIM_TOKEN_ENV} 后重启（未配置时不开放任何账号供给端点）。`,
      );
    }
    if (!options.service) {
      return scimFail(context, 503, "SCIM 未启用：该部署没有启用账号体系，无法同步用户。");
    }
    if (!credential.verify(readScimBearerToken(context.req.header("authorization")))) {
      emitRejection(context);
      context.header("WWW-Authenticate", 'Bearer realm="quin-scim"');
      return scimFail(context, 401, "凭据无效：SCIM 需要 Authorization: Bearer <凭据>（见服务端配置）。");
    }
    await next();
  });

  app.get(SCIM_SERVICE_PROVIDER_CONFIG_PATH, (context) => serviceProviderConfig(context));

  app.get(SCIM_USERS_PATH, (context) => {
    const service = options.service as ScimService;
    const url = new URL(context.req.url);
    const startIndex = readIntegerParameter(url.searchParams.get("startIndex"));
    const count = readIntegerParameter(url.searchParams.get("count"));
    if (startIndex === "invalid" || count === "invalid") {
      return scimFail(context, 400, "startIndex 与 count 必须是整数。");
    }
    const result = service.list({
      ...(count === undefined ? {} : { count }),
      ...(url.searchParams.get("filter") === null ? {} : { filter: url.searchParams.get("filter") as string }),
      ...(startIndex === undefined ? {} : { startIndex }),
    });
    if (!result.ok) return scimFail(context, result.status, result.reason);
    return scimBody(context, result.value, 200);
  });

  app.post(SCIM_USERS_PATH, async (context) => {
    const service = options.service as ScimService;
    const parsed = scimCreateUserSchema.safeParse(await context.req.json().catch(() => undefined));
    if (!parsed.success) {
      return scimFail(context, 400, `创建体不合法：${parsed.error.issues[0]?.message ?? "unknown"}`);
    }
    const result = await service.create(parsed.data);
    if (!result.ok) {
      if (result.status === 409) {
        // 冲突是目录最常撞上的一类：先建号、再建同一个（重试或人工重放）。
        // 它必须可与"建成功了"区分，所以回 409 而不是幂等地返回 200。
        audit.emit({ reason: "user_create_conflict", target: parsed.data.userName });
        return scimFail(context, 409, result.reason);
      }
      return scimFail(context, result.status, result.reason);
    }
    audit.emit({ reason: "user_created", target: result.value.id });
    const location = `${new URL(context.req.url).origin}${SCIM_USERS_PATH}/${encodeURIComponent(result.value.id)}`;
    return scimBody(context, result.value, 201, { location });
  });

  app.get(SCIM_USER_PATH, (context) => {
    const service = options.service as ScimService;
    const result = service.get(context.req.param("id"));
    if (!result.ok) return scimFail(context, result.status, result.reason);
    return scimBody(context, result.value, 200);
  });

  app.patch(SCIM_USER_PATH, async (context) => {
    const service = options.service as ScimService;
    const userId = context.req.param("id");
    const body = await readJsonObject(context);
    // 有些客户端发小写的 `operations`；SCIM 的规范写法是大写。两种都收，
    // 但**都收**不等于**宽松校验**：里面的结构仍然要过 schema。
    const normalized =
      body === undefined || body["Operations"] !== undefined || body["operations"] === undefined
        ? body
        : { ...body, Operations: body["operations"] };
    const parsed = scimPatchSchema.safeParse(normalized);
    if (!parsed.success) {
      return scimFail(context, 400, `PATCH 体不合法：${parsed.error.issues[0]?.message ?? "unknown"}`);
    }
    // 改之前先读一次：审计要回答的是"**状态真的变了**"，而不是"目录发了条 PATCH"。
    // 幂等重放（已经是 disabled 又发一次 disable）不该在审计里长成第二次停用。
    const before = service.get(userId);
    if (!before.ok) return scimFail(context, before.status, before.reason);

    const result = await service.patch(userId, parsed.data.Operations);
    if (!result.ok) return scimFail(context, result.status, result.reason);

    if (before.value.active !== result.value.active) {
      audit.emit({
        reason: result.value.active ? "user_reprovisioned" : "user_deprovisioned",
        target: userId,
      });
    }
    return scimBody(context, result.value, 200);
  });

  app.delete(SCIM_USER_PATH, async (context) => {
    const service = options.service as ScimService;
    const userId = context.req.param("id");
    const result = await service.delete(userId);
    if (!result.ok) return scimFail(context, result.status, result.reason);
    audit.emit({ reason: "user_delete_requested", target: userId });
    // 204：SCIM 的 DELETE 成功不带体。注意服务层把它实现成**停用**（理由见 scimService）。
    return context.body(null, 204);
  });

  /**
   * 未实现的端点（例如 `/Groups`）回 SCIM 的 404 信封。
   *
   * 为什么要有这条：不回它的话，这些路径会落到运行时的默认 404（纯文本）。
   * 目录客户端解析不了就会把"这个服务不支持组"显示成"服务异常"，运维会去查一个不存在的问题。
   * 注册在最后，所以只对上面没匹配到的路径生效。
   */
  const unhandled = (context: Context) =>
    scimNotFound(context, `该 SCIM 端点未实现：${new URL(context.req.url).pathname}（今天支持 Users 与 ServiceProviderConfig）。`);
  app.all(SCIM_ROUTE_PREFIX, unhandled);
  app.all(`${SCIM_ROUTE_PREFIX}/*`, unhandled);
}
