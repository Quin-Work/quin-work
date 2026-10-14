/**
 * SSO 身份 → 本地账号的映射（PRD-Luan-Work.md FR-9.8）。
 *
 * 这是 SSO 里第二个"决定谁是谁"的地方（第一个是 `idToken.ts` 的验签），所以规则必须写死、可测：
 *
 * 1. **必须有 email，且必须 `email_verified !== false`**。用未验证的邮箱匹配本地账号，
 *    等于允许任何能改自己邮箱资料的人接管一个已有账号（典型的账号预占攻击）。
 * 2. **本地账号被禁用 → 拒绝**，不自动开户、不自动启用。停用是管理动作（可能正因为离职或
 *    安全事件），SSO 不能绕过它；否则"停用"在自托管部署里会变成一句空话。
 * 3. **自动开户只给 `member`**，且口令是一个随机不可用值：账号的真实登录路径是 SSO 或
 *    管理员重置，绝不会因为"IdP 里有人叫这个名字"而凭空出现一个高权限本地账号。
 * 4. **拒绝要给出下一步动作**（例如"请先在实例里建号"），否则运维只会看到"登录失败"。
 *
 * 映射本身是纯函数：不碰数据库、不碰网络，查找通过注入的 `findUserByLogin` 完成。
 */

import { createHash } from "node:crypto";

export interface SsoIdentity {
  readonly email?: string | undefined;
  readonly emailVerified?: boolean | undefined;
  readonly name?: string | undefined;
  readonly subject: string;
}

/** 本地账号的最小面（避免这里依赖整个 `AccountsStore`）。 */
export interface SsoAccountLookup {
  (usernameOrEmail: string): { readonly disabled: boolean; readonly userId: string } | undefined;
}

export type SsoAccountPlan =
  | { readonly email: string; readonly kind: "link"; readonly userId: string; readonly username?: string }
  | {
      readonly displayName?: string;
      readonly email: string;
      readonly kind: "provision";
      readonly username: string;
    }
  | { readonly kind: "reject"; readonly reason: string };

/** 用户名里允许出现的字符。邮箱本地部分常常带 `+`、非 ASCII 等，都要收敛掉。 */
const USERNAME_ALLOWED = /[^A-Za-z0-9._-]+/gu;

/** 从 subject 派生一个**确定性**的后缀，用来在用户名撞车时区分同名的人。 */
export function deriveIdentitySuffix(issuer: string, subject: string): string {
  return createHash("sha256").update(`${issuer}|${subject}`, "utf8").digest("hex").slice(0, 8);
}

/** 邮箱 → 候选用户名（确定性，便于运维对照目录找人）。 */
export function deriveUsernameFromEmail(email: string): string {
  const localPart = email.split("@")[0] ?? "";
  const sanitized = localPart.replace(USERNAME_ALLOWED, "-").replace(/^[.-]+|[.-]+$/gu, "");
  return sanitized === "" ? "sso-user" : sanitized.toLowerCase();
}

export interface PlanSsoAccountInput {
  readonly autoProvision: boolean;
  readonly findUserByLogin: SsoAccountLookup;
  readonly identity: SsoIdentity;
  readonly issuer: string;
}

export function planSsoAccount(input: PlanSsoAccountInput): SsoAccountPlan {
  const email = input.identity.email?.trim() ?? "";
  if (email === "" || !email.includes("@")) {
    return { kind: "reject", reason: "IdP 未返回可用的 email 声明（自动化开户依赖邮箱匹配账号）" };
  }
  if (input.identity.emailVerified === false) {
    // `undefined` 视为"未声明"而不是"未验证"：Entra ID 默认不发这个声明，把它当 false 会让
    // 整个租户都登不进来。但显式 false 必须拒绝——那时 IdP 自己在说"这个邮箱没验过"。
    return { kind: "reject", reason: `邮箱 ${email} 在 IdP 侧未经验证（email_verified=false），拒绝登录` };
  }

  const existing = input.findUserByLogin(email);
  if (existing) {
    if (existing.disabled) {
      return { kind: "reject", reason: `账号 ${email} 已在本地被禁用，请联系管理员` };
    }
    return { email, kind: "link", userId: existing.userId };
  }

  if (!input.autoProvision) {
    return {
      kind: "reject",
      reason: `本地不存在 ${email} 对应的账号，且未开启自动开户：请管理员先创建账号（或开启 SSO 自动开户）`,
    };
  }

  const preferred = input.identity.name?.trim();
  const base = deriveUsernameFromEmail(email);
  // 用户名撞车（同一个本地用户名，但**不是**这个邮箱）时补 subject 后缀：确定性、可复现，
  // 也不会让别人通过抢注用户名来挡住某人的 SSO 登录。
  const taken = input.findUserByLogin(base);
  const username = taken ? `${base}-${deriveIdentitySuffix(input.issuer, input.identity.subject)}` : base;

  return {
    email,
    kind: "provision",
    username,
    ...(preferred ? { displayName: preferred } : {}),
  };
}
