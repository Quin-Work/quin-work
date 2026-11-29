/**
 * 两套 server 共用的凭据传送契约（PRD-Quin-Work.md FR-12 的第一刀）。
 *
 * `packages/server`（通用 Web 入口）与 `packages/quin-server-cli`（Core）各自维护过一份
 * 「受保护路径前缀 + cookie 名 + cookie 解析」，三处内容一致但没有共同来源——这正是
 * FR-12 点名的漂移风险：改一处、忘一处，表现是「某个 server 的凭据换不过去」。
 *
 * 收敛之后**只剩一份**。这里刻意不依赖 Hono 类型：入参是 URL 字符串与 cookie 头，
 * 两个 server 各自做一层极薄的适配，这样本模块也能被非 Hono 的入口复用。
 *
 * 校验本身不在这里——两个 server 的凭据形态不同（一个是明文比对，一个是 sha256 比对），
 * 传出 `verify` 回调由调用方决定。
 */

export const SHARED_TOKEN_COOKIE_NAME = "quin_lite_token";

/**
 * 受凭据保护的路径前缀。
 *
 * 两个 server 共用同一套客户端，客户端只认这一种凭据传递方式；改动这里会同时影响两者，
 * 这是收敛的目的，也是需要谨慎的理由。
 */
/**
 * 分享服务的**写**端点（FR-4.8）：发布与撤销都必须鉴权，否则任何人都能往自托管实例
 * 上传制品，或把别人的分享撤掉。
 *
 * 注意 `/shares/capabilities` **不在**这里：它是能力发现，客户端在拿到凭据之前就要调它
 * （`getCapabilities` 是发布流程的第一步），把它放进闸门会让「未登录时连能不能分享都问不出来」。
 * 它只暴露限额与允许的结果物类型，不是秘密。
 *
 * 撤销用独立前缀 `/shares/revocations` 而不是 `DELETE /shares/:code`：闸门只按路径判断
 * （`isTokenProtectedPath`），把写操作挂在读端点同一个前缀下会逼闸门去看方法——那是
 * 最容易漏的一类授权。
 */
const CONVERSATION_SHARE_WRITE_PREFIXES = [
  "/shares/preparations",
  "/shares/revocations",
  // Q7 分享管理：恢复 / 永久删除 / 我的分享列表都必须在凭据闸门内。
  "/shares/restorations",
  "/shares/deletions",
  "/shares/mine",
] as const;

/**
 * 解析 `Authorization` 头里的 Bearer 凭据。
 *
 * 为什么必须有这条路：会话分享客户端（`conversationShareHttpClient.ts`）用的是
 * `Authorization: Bearer <token>`（`tokenProvider` 的产物），**从不**发 cookie。
 * 闸门只认 query/cookie 时，客户端连第一个 `POST /shares/preparations` 都过不去——
 * 而这恰恰是最早的发布步骤，症状是「自托管分享每次都 401」。
 *
 * 但它**只在分享写端点上启用**（见 `allowsBearerSharedToken`）：`/api/*` 与 `/ws` 维持
 * 「共享凭据只走 `?token=` / cookie」的既有口径，那是刻意的——同一把凭据不该有第二种
 * 权威传输方式，两处测试都在反向确认这一点（`server-core-server-info` / `server-core-team-routes`）。
 */
function readBearerToken(header: string | undefined): string | undefined {
  if (!header) return undefined;
  const match = /^Bearer[ \t]+(.+)$/iu.exec(header.trim());
  return match?.[1]?.trim() || undefined;
}

/**
 * 该路径是否允许用 `Authorization: Bearer` 传**共享凭据**。
 *
 * 范围是**整个 `/shares` 子树**，与「哪些路径受闸门保护」是两件事：
 * - 闸门（`isTokenProtectedPath`）只管写端点——读端点必须匿名可达，否则分享就不成立；
 * - Bearer 呢？客户端（`conversationShareHttpClient`）**所有**分享调用都用
 *   `tokenProvider` + `Authorization`，包括 `getPreview`。若读端点不认 Bearer，
 *   发布者自己都打不开自己的 private 分享（identity 解析不到 → 按不存在回答），
 *   而这条路径本来就只有拿着凭据的人才走得到。
 *
 * 其余路径（`/api/*`、`/ws*`）一律不放行 Bearer：它们的客户端契约是 cookie 与 `?token=`，
 * 多开一种传送方式只会多一条需要审计的凭据入口。
 */
export function allowsBearerSharedToken(pathname: string): boolean {
  return pathname === "/shares" || pathname.startsWith("/shares/");
}

/**
 * 需要凭据的路径。
 *
 * `/shares/*` 只保护**写**端点：`/shares/<code>/preview`、`/shares/<code>/continuation` 以及
 * 制品下载必须对持有分享码的匿名访客开放（分享的意义就在这里），而发布与上传不能开放。
 * 判定按前缀做，因此 `/shares/preparations/.../artifacts`、`/confirm` 一并覆盖。
 */
export function isTokenProtectedPath(pathname: string): boolean {
  if (pathname === "/ws" || pathname.startsWith("/ws/") || pathname.startsWith("/api/")) {
    return true;
  }
  return CONVERSATION_SHARE_WRITE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function isStaticFallbackAllowed(pathname: string): boolean {
  return !isTokenProtectedPath(pathname);
}

/**
 * 解析 cookie 头。
 *
 * **必须 decodeURIComponent**：cookie 是按 `encodeURIComponent` 写入的，
 * 读的时候不还原，就会让「看得到 cookie 却始终验证不过」——而且只在凭据含需要转义的
 * 字符时出现，query 参数那条路照常工作，极难排查。`packages/server` 原先就漏了这一步，
 * 收敛时一并修正。
 */
export function parseCookieHeader(header: string | undefined): Map<string, string> {
  const cookies = new Map<string, string>();
  if (!header) return cookies;
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator <= 0) continue;
    const name = part.slice(0, separator).trim();
    if (!name) continue;
    const raw = part.slice(separator + 1).trim();
    if (!raw) continue;
    try {
      cookies.set(name, decodeURIComponent(raw));
    } catch {
      // 非法百分号转义：保留原值而不是整条丢弃，让比对去决定成败。
      cookies.set(name, raw);
    }
  }
  return cookies;
}

export interface SharedTokenReading {
  /** 凭据来源决定是否要下发 cookie：只有从 query 来的才需要落 cookie。 */
  source: "cookie" | "query" | "bearer";
  token: string;
}

/**
 * 从 `?token=` / `Authorization: Bearer` / cookie 取出凭据。**只取值，不做校验。**
 *
 * 优先级即语义，顺序是 **query → bearer → cookie**：
 * - query 是客户端的首跳形式，命中后由调用方下发 cookie 完成续期；
 * - bearer 是**本次请求显式声明**的凭据，必须压过环境里可能残留的旧 cookie——
 *   否则「换了一个凭据却始终验证不过」，且只有在两者不一致时才出现；
 * - cookie 是环境态，优先级最低。
 */
export function readSharedToken(input: {
  authorizationHeader?: string | undefined;
  cookieHeader?: string | undefined;
  requestUrl: string;
}): SharedTokenReading | undefined {
  const fromQuery = new URL(input.requestUrl).searchParams.get("token")?.trim();
  if (fromQuery) return { source: "query", token: fromQuery };

  const fromBearer = readBearerToken(input.authorizationHeader);
  if (fromBearer) return { source: "bearer", token: fromBearer };

  const fromCookie = parseCookieHeader(input.cookieHeader).get(SHARED_TOKEN_COOKIE_NAME)?.trim();
  return fromCookie ? { source: "cookie", token: fromCookie } : undefined;
}

/** `Set-Cookie` 的值。写入与解析必须成对，故放在同一模块。 */
export function buildSharedTokenCookie(token: string): string {
  return `${SHARED_TOKEN_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax`;
}

/** 清除 cookie，用于撤销或失败路径。 */
export function buildSharedTokenClearingCookie(): string {
  return `${SHARED_TOKEN_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}
