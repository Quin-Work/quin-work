import { randomBytes } from "node:crypto";
import {
  AuditEventClass,
  AuditOutcome,
  buildAuditEvent,
  type AuditEvent,
} from "../audit/events.js";
import { createServiceLogger } from "../logger/serviceLogger.js";
import { createAuthThrottle, type AuthThrottle } from "./authThrottle.js";
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  type PasswordHashVerification,
  verifyPassword,
} from "./passwordHash.js";
import type { AccountRole, AccountSession, AccountUser, AccountsStore } from "./userRepo.js";

/**
 * 账号认证服务（PRD-Luan-Work.md FR-4.2，P0）。
 *
 * 把「账号仓库 + 限流 + 审计」三件事收在**一个入口**里，原因是它们必须同时发生：
 * 少接限流就是可爆破的登录入口；少接审计就是「谁在什么时候登录过」无从追溯。
 * 把三者留给调用方各自记得接，迟早会漏一个——而漏掉的那个不会报错。
 *
 * 审计写入**不阻塞登录**：审计故障不该让服务整体不可用，但必须留痕（`error` 级日志）。
 */

export const MIN_PASSWORD_LENGTH = PASSWORD_MIN_LENGTH;

/**
 * 口令长度**上界**（与下限同源，避免路由各自写一个数）。
 *
 * 路由必须自己判上下界：`hashPassword` 抛错会一路冒泡成 500，把「输入不合法」
 * 错报成「服务端故障」——超长口令此前正是这样变成 500 的。
 */
export const MAX_PASSWORD_LENGTH = PASSWORD_MAX_LENGTH;

/** 首个管理员的初始口令长度；比普通口令更长——它是一次性交付的高权限凭据。 */
const INITIAL_ADMIN_PASSWORD_BYTES = 24;

export type AccountLoginResult =
  | { kind: "invalid" }
  | { kind: "ok"; session: AccountSession; token: string; user: AccountUser }
  | { kind: "rate_limited"; retryAfterMs: number };

export type AccountPasswordChangeResult = "invalid" | "not_found" | "ok";

/**
 * 角色变更的结果。
 *
 * `last_admin` **不是**「无权限」而是「会被锁死」：降级掉最后一个可用管理员之后，
 * 账号体系里再没有任何人能授权别人——只能拿服务器级凭据（FR-4.1 的破窗路径）去救。
 * 单列一个值是为了让路由能给出 409 与一句可执行的提示，而不是笼统的 400。
 */
export type AccountRoleChangeResult = "invalid" | "last_admin" | "not_found" | "ok";

export interface AccountAuthService {
  /** 首次启动创建管理员。库里已有任何用户时不做任何事。 */
  ensureInitialAdmin(input?: {
    email?: string;
    username?: string;
  }): Promise<{ created: false } | { created: true; password: string; user: AccountUser }>;
  /** 登录。`invalid` 不区分「账号不存在」与「口令错误」。 */
  login(input: {
    clientIp?: string;
    password: string;
    /** 限流键：来源地址或设备标识，粒度由调用方决定。 */
    throttleKey: string;
    ttlMs?: number;
    userAgent?: string;
    usernameOrEmail: string;
  }): Promise<AccountLoginResult>;
  /**
   * SSO 登录：身份已由外部 IdP 验证，这里只签发本地会话（FR-9.8）。
   *
   * 不校验口令，也**不做限流**：这条路径的凭据是 IdP 的签名，暴力破解没有意义；
   * 而回调端点的限流与重放防护由 state/nonce 的一次性消费承担（见 `sso/loginFlow`）。
   * 账号不存在或已禁用时返回 `undefined`（并记一条 denied 审计）。
   */
  issueSessionForUser(input: {
    clientIp?: string;
    /** 审计里的 reason（例如 `sso`）。 */
    reason: string;
    /** 审计主体：来源地址。 */
    source: string;
    ttlMs?: number;
    userAgent?: string;
    userId: string;
    username: string;
  }): { session: AccountSession; token: string; user: AccountUser } | undefined;
  logout(token: string): boolean;
  /**
   * 用会话令牌换用户。令牌无效/过期/已撤销/账号被禁用都返回 undefined。
   *
   * 暴露在认证服务上而不是让调用方直接拿 store：闸门与 `/api/auth/session` 都要用它，
   * 而「哪些状态算无效」的判据必须只有一处（目前是 store 的 WHERE 子句）。
   */
  resolveSession(token: string): { session: AccountSession; user: AccountUser } | undefined;
  register(input: {
    displayName?: string;
    email?: string;
    password: string;
    role?: "admin" | "member";
    username: string;
  }): Promise<AccountUser>;
  changePassword(input: {
    currentPassword: string;
    newPassword: string;
    userId: string;
  }): Promise<AccountPasswordChangeResult>;
  /**
   * 管理员重置他人口令，**不要求当前口令**——这正是「重置」的语义
   * （持有人可能已经丢了它）。会撤销目标用户的全部会话。
   */
  resetPassword(input: {
    newPassword: string;
    userId: string;
  }): Promise<AccountPasswordChangeResult>;
  /** 列出全部用户（不含口令哈希）。 */
  listUsers(): AccountUser[];
  /**
   * 按用户名**或邮箱**精确查找（大小写不敏感，规范化在账号层）。
   *
   * 给 SSO 的邮箱→账号映射用：它需要的是"这个邮箱对应谁"，而扫 `listUsers()` 再自己比对
   * 既慢又会绕过账号层的规范化（两处口径迟早不一致）。
   */
  findUserByLogin(usernameOrEmail: string): AccountUser | undefined;
  /** 按 id 取用户；映射与实际操作之间账号可能被删，所以调用方必须处理 `undefined`。 */
  getUser(userId: string): AccountUser | undefined;
  setDisabled(userId: string, disabled: boolean): boolean;
  /**
   * 改角色（FR-4.2 的管理动作，PRD 的「成员变更」审计类）。
   *
   * **不许降级最后一个可用管理员**：禁用/删除管理员不在本方法的判定范围（那两条路径
   * 一样能锁死账号体系，等口径统一后再一起处理），这里先挡住本方法自己引入的新风险。
   */
  setRole(input: {
    /** 审计主体：谁做的这次变更。缺省不记 actor，但不影响结果。 */
    actor?: string;
    role: AccountRole;
    userId: string;
  }): AccountRoleChangeResult;
  /** 等待已入队的审计写入完成；关闭流程必须调用。 */
  flushAudit(): Promise<void>;
}

export interface CreateAccountAuthServiceOptions {
  store: AccountsStore;
  /** 审计落点。缺省时不写审计——生产环境必须提供。 */
  appendAudit?: (event: AuditEvent) => Promise<unknown>;
  /** 审计写入失败的观察点；缺省记 `error` 级服务日志。 */
  onAuditFailure?: (error: unknown) => void;
  throttle?: AuthThrottle;
}

const log = createServiceLogger("accounts:auth");

export function createAccountAuthService(
  options: CreateAccountAuthServiceOptions,
): AccountAuthService {
  const { store } = options;
  const throttle = options.throttle ?? createAuthThrottle();
  const appendAudit = options.appendAudit;
  const onAuditFailure =
    options.onAuditFailure ??
    ((error: unknown) => log.error(undefined, "Audit append failed", error));
  const inFlight = new Set<Promise<unknown>>();

  const audit = (event: AuditEvent): void => {
    if (!appendAudit) return;
    const pending = appendAudit(event)
      .then(
        () => undefined,
        (error: unknown) => {
          // 吞掉异常但交给观察点：审计写入失败不能让登录失败，
          // 也不能像早先那样用 queueMicrotask 抛出去（那会变成未捕获异常打挂进程）。
          onAuditFailure(error);
        },
      )
      .finally(() => {
        inFlight.delete(pending);
      });
    inFlight.add(pending);
  };

  const auditLogin = (input: {
    outcome: AuditOutcome;
    reason: string;
    source: string;
    username: string;
  }): void => {
    audit(
      buildAuditEvent({
        actor: input.source,
        class: AuditEventClass.Login,
        // 只记用户名与结果，绝不记口令或其摘要。
        detail: { reason: input.reason, username: input.username },
        outcome: input.outcome,
        target: input.username,
      }),
    );
  };

  return {
    async ensureInitialAdmin(input = {}) {
      // 判据是「库里已有任何用户」而不是「已有管理员」：部署方删掉管理员后，
      // 自动引导不该凭空再长出一个新的高权限账号。
      if (store.countUsers() > 0) return { created: false };

      const password = randomBytes(INITIAL_ADMIN_PASSWORD_BYTES).toString("base64url");
      const user = await store.createUser({
        ...(input.email ? { email: input.email } : {}),
        displayName: "Administrator",
        password,
        role: "admin",
        username: input.username?.trim() || "admin",
      });
      audit(
        buildAuditEvent({
          actor: "system",
          class: AuditEventClass.MemberChange,
          detail: { reason: "initial_admin_created", username: user.username },
          outcome: AuditOutcome.Succeeded,
          target: user.userId,
        }),
      );
      return { created: true, password, user };
    },

    async login(input) {
      const retryAfterMs = throttle.retryAfterMs(input.throttleKey);
      if (retryAfterMs > 0) {
        // 冷却期内连口令比对都不做：既不给耗时侧信道，也不给「多试几次总有一次通过」的机会。
        auditLogin({
          outcome: AuditOutcome.Denied,
          reason: "rate_limited",
          source: input.throttleKey,
          username: input.usernameOrEmail,
        });
        return { kind: "rate_limited", retryAfterMs };
      }

      const created = await store.createSession({
        ...(input.clientIp ? { clientIp: input.clientIp } : {}),
        password: input.password,
        ...(input.ttlMs === undefined ? {} : { ttlMs: input.ttlMs }),
        ...(input.userAgent ? { userAgent: input.userAgent } : {}),
        usernameOrEmail: input.usernameOrEmail,
      });

      if (!created) {
        throttle.recordFailure(input.throttleKey);
        auditLogin({
          outcome: AuditOutcome.Denied,
          reason: "invalid_credentials",
          source: input.throttleKey,
          username: input.usernameOrEmail,
        });
        return { kind: "invalid" };
      }

      throttle.recordSuccess(input.throttleKey);
      auditLogin({
        outcome: AuditOutcome.Succeeded,
        reason: "password",
        source: input.throttleKey,
        username: created.user.username,
      });
      return { kind: "ok", session: created.session, token: created.token, user: created.user };
    },

    /**
     * SSO 登录：身份已由 IdP 验过，这里只负责**签发本地会话**并留审计。
     *
     * 审计走的仍是 `login` 类，`reason` 用 `sso` 而不是 `password`——审计里必须一眼能分出
     * 「这个人是用口令进来的」还是「通过外部目录进来的」，否则事后无法回答"谁还能登录"。
     * 账号被禁用（或已删除）时 `store.issueSession` 返回 `undefined`，这里记一条 denied。
     */
    issueSessionForUser(input) {
      const issued = store.issueSession({
        ...(input.clientIp ? { clientIp: input.clientIp } : {}),
        ...(input.ttlMs === undefined ? {} : { ttlMs: input.ttlMs }),
        ...(input.userAgent ? { userAgent: input.userAgent } : {}),
        userId: input.userId,
      });
      auditLogin({
        outcome: issued ? AuditOutcome.Succeeded : AuditOutcome.Denied,
        reason: issued ? input.reason : `${input.reason}_account_unavailable`,
        source: input.source,
        username: input.username,
      });
      return issued;
    },

    async register(input) {
      const user = await store.createUser(input);
      audit(
        buildAuditEvent({
          class: AuditEventClass.MemberChange,
          detail: { reason: "user_registered", username: user.username },
          outcome: AuditOutcome.Succeeded,
          target: user.userId,
        }),
      );
      return user;
    },

    async changePassword(input) {
      if (!store.getUser(input.userId)) return "not_found";
      // 改口令必须验证当前口令：否则任何拿到会话令牌的人都能永久接管账号。
      const verified: PasswordHashVerification = {
        needsRehash: false,
        ok: await store.verifyUserPassword(input.userId, input.currentPassword),
      };
      if (!verified.ok) return "invalid";

      const changed = await store.setPassword(input.userId, input.newPassword);
      if (!changed) return "not_found";
      audit(
        buildAuditEvent({
          class: AuditEventClass.Credential,
          detail: { reason: "password_changed" },
          outcome: AuditOutcome.Succeeded,
          target: input.userId,
        }),
      );
      return "ok";
    },

    async resetPassword(input) {
      if (!store.getUser(input.userId)) return "not_found";
      const changed = await store.setPassword(input.userId, input.newPassword);
      if (!changed) return "not_found";
      audit(
        buildAuditEvent({
          class: AuditEventClass.Credential,
          // 与自助改口令用不同的 reason：审计里必须能区分「本人改的」与「管理员重置的」。
          detail: { reason: "password_reset_by_admin" },
          outcome: AuditOutcome.Succeeded,
          target: input.userId,
        }),
      );
      return "ok";
    },

    listUsers() {
      return store.listUsers();
    },

    findUserByLogin(usernameOrEmail) {
      return store.findUserByLogin(usernameOrEmail);
    },
    getUser(userId) {
      return store.getUser(userId);
    },

    setDisabled(userId, disabled) {
      const changed = store.setDisabled(userId, disabled);
      // 只对「本来存在、值真的被改成禁用」的账号留痕：重复调用不该反复刷审计。
      if (changed && disabled) {
        audit(
          buildAuditEvent({
            class: AuditEventClass.MemberChange,
            detail: { reason: "account_disabled" },
            outcome: AuditOutcome.Succeeded,
            target: userId,
          }),
        );
      }
      return changed;
    },

    setRole(input) {
      if (input.role !== "admin" && input.role !== "member") return "invalid";
      const target = store.getUser(input.userId);
      if (!target) return "not_found";
      if (target.role === input.role) return "ok";

      // 只数**可用**的管理员：被禁用的管理员登不进来，不能算作一条恢复路径。
      if (input.role === "member" && target.role === "admin") {
        const enabledAdmins = store
          .listUsers()
          .filter((user) => user.role === "admin" && !user.disabled).length;
        if (enabledAdmins <= 1) return "last_admin";
      }

      if (!store.setRole(input.userId, input.role)) return "not_found";
      audit(
        buildAuditEvent({
          ...(input.actor ? { actor: input.actor } : {}),
          class: AuditEventClass.MemberChange,
          detail: { from: target.role, reason: "role_changed", to: input.role },
          outcome: AuditOutcome.Succeeded,
          target: input.userId,
        }),
      );
      return "ok";
    },

    logout(token) {
      const resolved = store.resolveSession(token);
      if (!resolved) return false;
      const revoked = store.revokeSession(resolved.session.sessionId);
      if (revoked) {
        audit(
          buildAuditEvent({
            class: AuditEventClass.Login,
            detail: { reason: "logout", username: resolved.user.username },
            outcome: AuditOutcome.Succeeded,
            target: resolved.user.userId,
          }),
        );
      }
      return revoked;
    },

    resolveSession(token) {
      return store.resolveSession(token);
    },

    async flushAudit() {
      while (inFlight.size > 0) {
        await Promise.all(inFlight);
      }
    },
  };
}

export { verifyPassword as verifyAccountPassword };

/** 账号库文件名；由 server-core 决定放在哪个数据目录下。 */
export const ACCOUNTS_DATABASE_FILE_NAME = "accounts.db";
