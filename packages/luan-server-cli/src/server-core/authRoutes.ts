import type { Context, Hono } from "hono";
import {
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  type AccountAuthService,
} from "@luan/services/node";

/**
 * 账号路由（PRD-Luan-Work.md FR-4.2，P0）。
 *
 * **与共享凭据的关系**（一个重要且必须写明的决定）：
 * FR-4.1 建立的共享管理员凭据是**服务器级的破窗/引导凭据**；账号会话是**用户身份**。
 * 两者并存，且**任一满足即可通过闸门**：
 * - 共享凭据仍可用（保留 FR-4.1 的破窗路径，运维永远进得去）；
 * - 有效账号会话也可用（否则「登录成功但什么都做不了」，账号体系毫无意义）。
 *
 * 只有 `/api/auth/login` 对闸门豁免——它本身就是用来换取身份的，要求先出示另一个凭据
 * 会形成死循环。其余账号路由仍需通过闸门（`logout`/`session` 需要会话，这由会话解析保证）。
 *
 * FR-4.4（会话与制品 ACL）落地后，闸门将从「任一有效即放行」细化为「这个会话能看哪些资源」，
 * 但**破窗凭据不应被移除**——自托管部署需要一条在账号体系出问题时的恢复路径。
 */

export const CORE_SESSION_COOKIE_NAME = "luan_session_token";
export const CORE_SESSION_AUTHORIZATION_SCHEME = "bearer";
/** 账号路由前缀；`/api/auth/login` 是唯一对闸门豁免的路径。 */
export const AUTH_ROUTE_PREFIX = "/api/auth";
export const AUTH_LOGIN_PATH = `${AUTH_ROUTE_PREFIX}/login`;

/**
 * 从请求里取会话令牌。
 *
 * 支持 `Authorization: Bearer` 与 cookie 两种传递：CLI/桌面客户端用前者，
 * 浏览器用后者。不复用共享凭据的 `luan_lite_token`——两个 cookie 承载不同权威级别的凭据，
 * 混用会让「撤销会话」与「轮换服务器凭据」相互干扰。
 */
export function readSessionToken(context: Context): string | undefined {
  const authorization = context.req.header("authorization")?.trim();
  if (authorization) {
    const separatorIndex = authorization.indexOf(" ");
    const scheme = separatorIndex === -1 ? authorization : authorization.slice(0, separatorIndex);
    const value = separatorIndex === -1 ? "" : authorization.slice(separatorIndex + 1).trim();
    if (scheme.toLowerCase() === CORE_SESSION_AUTHORIZATION_SCHEME && value.length > 0) {
      return value;
    }
  }

  const cookieHeader = context.req.header("cookie");
  if (!cookieHeader) return undefined;
  for (const part of cookieHeader.split(";")) {
    const separatorIndex = part.indexOf("=");
    if (separatorIndex <= 0) continue;
    if (part.slice(0, separatorIndex).trim() !== CORE_SESSION_COOKIE_NAME) continue;
    const raw = part.slice(separatorIndex + 1).trim();
    if (raw.length === 0) continue;
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }
  return undefined;
}

function readCredentialBody(
  body: unknown,
): { password: string; usernameOrEmail: string } | undefined {
  if (!body || typeof body !== "object") return undefined;
  const record = body as Record<string, unknown>;
  const usernameOrEmail = record["usernameOrEmail"];
  const password = record["password"];
  if (typeof usernameOrEmail !== "string" || typeof password !== "string") return undefined;
  if (usernameOrEmail.trim().length === 0 || password.length === 0) return undefined;
  return { password, usernameOrEmail };
}

export interface AccountAuthRouteOptions {
  accountAuth: AccountAuthService;
  /** 会话/凭据事件的来源，复用 FR-4.5 的信任边界解析结果。 */
  resolveSource: (context: Context) => string;
  sessionTtlMs?: number;
  /**
   * 判断这个请求是否持有**服务器级凭据**（FR-4.1 的共享管理员凭据）。
   *
   * 它是破窗路径，因此**在授权上等同于管理员**：账号体系出问题时，
   * 持有共享凭据的运维必须仍能管理账号，否则破窗路径就只是「能看不能改」。
   */
  isServerCredential?: (context: Context) => boolean;
}

/**
 * `requireAdmin` 真正读到的字段。
 *
 * 类型收窄是有意的：别的路由（例如 FR-9.10 的审计导出）只关心「是不是管理员」，
 * 不该被迫提供 `resolveSource` 这种登录限流才需要的参数——那会逼调用方传一个假的，
 * 而假参数迟早被当成真参数用。
 */
export type AdminCheckOptions = Pick<AccountAuthRouteOptions, "accountAuth" | "isServerCredential">;

/**
 * 授权：要求管理员身份。
 *
 * 这是本仓库的**第一条角色授权规则**（FR-4.3/4.4 的种子）。
 *
 * **必须区分 401 与 403**：账号路由注册在闸门之前，所以这里要自己做认证判断。
 * 两者对客户端的含义完全不同——401 会让客户端弹登录，403 只会提示权限不足。
 * 若一律返回 403，一个未登录的客户端会得到「权限不足」而永远不会去登录。
 *
 * 判据只有两个来源：服务器级凭据，或 `role === "admin"` 的账号会话。
 * 普通成员一律拒绝——**包括改自己的角色或禁用自己**（那属于权限提升）。
 */
/**
 * 审计日志导出的鉴权：服务器级凭据，或 `role === "admin"` 的账号会话。
 *
 * **导出给别的路由复用**（FR-9.10 的审计导出要用同一条规则）。两份实现必然漂移，
 * 而漂移的表现是一种「管理员能做 A 却做不了 B」的怪现象——所以这里只留一份。
 */
export function requireAdmin(context: Context, options: AdminCheckOptions): Response | undefined {
  if (options.isServerCredential?.(context)) return undefined;

  const token = readSessionToken(context);
  const resolved = token ? options.accountAuth.resolveSession(token) : undefined;
  if (!resolved) return context.json({ error: "Unauthorized" }, 401);
  if (resolved.user.role !== "admin") return context.json({ error: "Forbidden" }, 403);
  return undefined;
}

function readStringField(body: unknown, field: string): string | undefined {
  if (!body || typeof body !== "object") return undefined;
  const value = (body as Record<string, unknown>)[field];
  return typeof value === "string" ? value : undefined;
}

/**
 * 新口令的长度策略**必须在路由层判**，不要依赖 `hashPassword` 抛错：
 * 那会一路冒泡成 500，把「调用方输入不合法」错报成「服务端故障」。
 * 上下界一起判——此前只有下界，超长口令同样是 500。
 */
function validateNewPassword(value: string): string | undefined {
  if (value.length < MIN_PASSWORD_LENGTH) {
    return `newPassword must be at least ${MIN_PASSWORD_LENGTH} characters`;
  }
  if (value.length > MAX_PASSWORD_LENGTH) {
    return `newPassword must be at most ${MAX_PASSWORD_LENGTH} characters`;
  }
  return undefined;
}

/**
 * 审计主体：账号会话记 `userId`，服务器级凭据记 `server-credential`。
 *
 * 破窗路径也要留痕——否则「用共享凭据改了一个人的角色」在审计里会变成没有主体的事件。
 */
function resolveAuditActor(context: Context, options: AdminCheckOptions): string | undefined {
  if (options.isServerCredential?.(context)) return "server-credential";
  const token = readSessionToken(context);
  return token ? options.accountAuth.resolveSession(token)?.user.userId : undefined;
}

async function requireJsonBody(context: Context): Promise<unknown> {
  return await context.req.json().catch(() => undefined);
}

/**
 * 注册账号路由。**必须在闸门 middleware 之前调用**：Hono 的 middleware 只作用于
 * 其后注册的处理器，靠注册顺序实现「登录路径豁免」比在闸门里堆路径判断更不容易写漏。
 */
export function registerAccountAuthRoutes(app: Hono, options: AccountAuthRouteOptions): void {
  const { accountAuth, resolveSource } = options;

  app.post(AUTH_LOGIN_PATH, async (context) => {
    const body = await context.req.json().catch(() => undefined);
    const credential = readCredentialBody(body);
    if (!credential) {
      return context.json({ error: "usernameOrEmail and password are required" }, 400);
    }

    const result = await accountAuth.login({
      clientIp: resolveSource(context),
      password: credential.password,
      throttleKey: resolveSource(context),
      ...(options.sessionTtlMs === undefined ? {} : { ttlMs: options.sessionTtlMs }),
      userAgent: context.req.header("user-agent") ?? "",
      usernameOrEmail: credential.usernameOrEmail,
    });

    if (result.kind === "rate_limited") {
      const retryAfterSeconds = Math.max(1, Math.ceil(result.retryAfterMs / 1000));
      context.header("Retry-After", String(retryAfterSeconds));
      return context.json({ error: "Too Many Requests" }, 429);
    }
    if (result.kind === "invalid") {
      // 不区分「账号不存在」与「口令错误」，也不回显输入。
      return context.json({ error: "Invalid credentials" }, 401);
    }

    context.header(
      "Set-Cookie",
      `${CORE_SESSION_COOKIE_NAME}=${encodeURIComponent(result.token)}; Path=/; HttpOnly; SameSite=Lax`,
    );
    return context.json({
      expiresAt: result.session.expiresAt,
      token: result.token,
      user: {
        displayName: result.user.displayName,
        role: result.user.role,
        userId: result.user.userId,
        username: result.user.username,
      },
    });
  });

  app.get(`${AUTH_ROUTE_PREFIX}/session`, (context) => {
    const token = readSessionToken(context);
    const resolved = token ? accountAuth.resolveSession(token) : undefined;
    if (!resolved) return context.json({ error: "Unauthorized" }, 401);
    return context.json({
      expiresAt: resolved.session.expiresAt,
      user: {
        displayName: resolved.user.displayName,
        role: resolved.user.role,
        userId: resolved.user.userId,
        username: resolved.user.username,
      },
    });
  });

  app.post(`${AUTH_ROUTE_PREFIX}/logout`, (context) => {
    const token = readSessionToken(context);
    if (!token) return context.json({ error: "Unauthorized" }, 401);
    const revoked = accountAuth.logout(token);
    if (!revoked) return context.json({ error: "Unauthorized" }, 401);
    // 清掉 cookie，避免客户端继续携带一个已撤销的令牌。
    context.header(
      "Set-Cookie",
      `${CORE_SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`,
    );
    return context.json({ ok: true });
  });

  /**
   * 自助改口令（FR-4.2）。**必须验证当前口令**：只凭会话就能永久改口令的话，
   * 任何拿到令牌的人（含 XSS 偷到的）都能接管账号。
   *
   * 服务器级凭据走不通这条路——它不是账号，没有"自己的口令"可改；
   * 持凭据者要动口令请走管理端点。
   */
  app.post(`${AUTH_ROUTE_PREFIX}/password`, async (context) => {
    const token = readSessionToken(context);
    const resolved = token ? accountAuth.resolveSession(token) : undefined;
    if (!resolved) return context.json({ error: "Unauthorized" }, 401);

    const body = await requireJsonBody(context);
    const currentPassword = readStringField(body, "currentPassword");
    const newPassword = readStringField(body, "newPassword");
    if (!currentPassword || !newPassword) {
      return context.json({ error: "currentPassword and newPassword are required" }, 400);
    }
    const rejected = validateNewPassword(newPassword);
    if (rejected) return context.json({ error: rejected }, 400);

    const changed = await accountAuth.changePassword({
      currentPassword,
      newPassword,
      userId: resolved.user.userId,
    });
    // `invalid` 在服务层只表示当前口令校验失败（新口令的策略已在上面判完）。
    if (changed === "invalid") return context.json({ error: "Current password is incorrect" }, 400);
    if (changed === "not_found") return context.json({ error: "Unauthorized" }, 401);

    // 改口令会撤销**全部**会话（包括当前这条），不清 cookie 的话客户端会继续
    // 拿一个已失效的令牌反复请求，表现成"改完口令就登不上了"。
    context.header(
      "Set-Cookie",
      `${CORE_SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`,
    );
    return context.json({ ok: true });
  });

  // -----------------------------------------------
  // 管理端点（管理员或服务器级凭据）
  // -----------------------------------------------

  app.get(`${AUTH_ROUTE_PREFIX}/users`, (context) => {
    const forbidden = requireAdmin(context, options);
    if (forbidden) return forbidden;
    return context.json({
      users: accountAuth.listUsers().map((user) => ({
        createdAt: user.createdAt,
        disabled: user.disabled,
        displayName: user.displayName,
        ...(user.email ? { email: user.email } : {}),
        ...(user.lastLoginAt === undefined ? {} : { lastLoginAt: user.lastLoginAt }),
        role: user.role,
        userId: user.userId,
        username: user.username,
      })),
    });
  });

  app.post(`${AUTH_ROUTE_PREFIX}/users`, async (context) => {
    const forbidden = requireAdmin(context, options);
    if (forbidden) return forbidden;

    const body = await requireJsonBody(context);
    const username = readStringField(body, "username");
    const password = readStringField(body, "password");
    if (!username || !password) {
      return context.json({ error: "username and password are required" }, 400);
    }
    const role = readStringField(body, "role");
    if (role !== undefined && role !== "admin" && role !== "member") {
      return context.json({ error: "role must be admin or member" }, 400);
    }

    try {
      const created = await accountAuth.register({
        ...(readStringField(body, "displayName")
          ? { displayName: readStringField(body, "displayName") as string }
          : {}),
        ...(readStringField(body, "email")
          ? { email: readStringField(body, "email") as string }
          : {}),
        password,
        ...(role ? { role } : {}),
        username,
      });
      return context.json(
        { user: { role: created.role, userId: created.userId, username: created.username } },
        201,
      );
    } catch (error) {
      // 重名是调用方可以纠正的问题，用 409 而不是 500；其余错误继续向上冒泡。
      if (
        error instanceof Error &&
        error.name === "AccountsError" &&
        error.message.includes("already taken")
      ) {
        return context.json({ error: "Username or email is already taken" }, 409);
      }
      throw error;
    }
  });

  app.post(`${AUTH_ROUTE_PREFIX}/users/:userId/password`, async (context) => {
    const forbidden = requireAdmin(context, options);
    if (forbidden) return forbidden;

    const body = await requireJsonBody(context);
    const newPassword = readStringField(body, "newPassword");
    if (!newPassword) return context.json({ error: "newPassword is required" }, 400);
    const rejected = validateNewPassword(newPassword);
    if (rejected) return context.json({ error: rejected }, 400);

    // 管理员重置他人口令不需要当前口令——这正是「重置」的语义（持有人可能已经丢了它）。
    const userId = context.req.param("userId");
    const changed = await accountAuth.resetPassword({ newPassword, userId });
    if (changed === "not_found") return context.json({ error: "Not Found" }, 404);
    if (changed === "invalid") return context.json({ error: "Password rejected" }, 400);
    return context.json({ ok: true });
  });

  /**
   * 角色变更（FR-4.2 / PRD 的「成员变更」审计类）。
   *
   * 为什么单开一个端点而不是塞进 `users` 的 PATCH：本仓库还没有通用更新端点，
   * 而角色是**唯一一个"能被善意操作锁死部署"的字段**，它值得一条自己能给出
   * 409 与可执行提示的路径（见服务层的 `last_admin`）。
   */
  app.post(`${AUTH_ROUTE_PREFIX}/users/:userId/role`, async (context) => {
    const forbidden = requireAdmin(context, options);
    if (forbidden) return forbidden;

    const body = await requireJsonBody(context);
    const role = readStringField(body, "role");
    if (role !== "admin" && role !== "member") {
      return context.json({ error: "role must be admin or member" }, 400);
    }

    const actor = resolveAuditActor(context, options);
    const result = accountAuth.setRole({
      ...(actor ? { actor } : {}),
      role,
      userId: context.req.param("userId"),
    });
    if (result === "not_found") return context.json({ error: "Not Found" }, 404);
    if (result === "invalid") return context.json({ error: "role must be admin or member" }, 400);
    if (result === "last_admin") {
      // 409 而不是 400：请求本身合法，冲突的是"当前状态"——先提升另一个人再降级。
      return context.json(
        { error: "The last enabled admin cannot be demoted; promote someone else first" },
        409,
      );
    }
    return context.json({ ok: true, role });
  });

  app.post(`${AUTH_ROUTE_PREFIX}/users/:userId/disabled`, async (context) => {
    const forbidden = requireAdmin(context, options);
    if (forbidden) return forbidden;

    const body = await requireJsonBody(context);
    const disabled = (body as Record<string, unknown> | undefined)?.["disabled"];
    if (typeof disabled !== "boolean") {
      return context.json({ error: "disabled must be a boolean" }, 400);
    }

    const userId = context.req.param("userId");
    const changed = accountAuth.setDisabled(userId, disabled);
    if (!changed) return context.json({ error: "Not Found" }, 404);

    // 禁用后既有会话立即失效由读路径的 WHERE 条件保证，这里只需如实告知。
    return context.json({ disabled, ok: true });
  });
}
