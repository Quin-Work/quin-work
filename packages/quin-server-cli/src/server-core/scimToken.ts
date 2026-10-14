/**
 * SCIM 的独立凭据（PRD-Quin-Work.md FR-9.9）。
 *
 * **为什么不复用共享凭据（`QUIN_SERVER_AUTH_TOKEN`）**：那把凭据是运维的破窗路径
 * （能管团队、能导出审计，见 authGate 的口径）。而 SCIM 凭据必须交给一个**外部目录系统**
 * （Okta / Entra ID）长期持有、写进对方的连接器里。混用等于「给目录配一个同步账号」=
 * 「把 root 交出去」，而且轮换时两边互相牵动。所以这里单独一把，权限只到账号生命周期。
 *
 * **与共享凭据的第二点不同：我们不生成它。** 共享凭据可以是服务自己生成的随机值，
 * 因为它是服务自己消费的；SCIM 凭据要在目录侧填同一串字符串，服务凭空生成的值没法送进去。
 * 因此这里只从环境变量读——**没配置就等于没启用**（路由回答 503，见 `scimRoutes.ts`）。
 */

import { createHash, timingSafeEqual } from "node:crypto";

export const SCIM_TOKEN_ENV = "QUIN_SCIM_TOKEN";

/**
 * 最短长度。
 *
 * SCIM 凭据是「能开户、能停用」的长期凭据，短值就是可猜的值。这里选择**当场拒绝启动**
 * 而不是打一条 warn 继续：一个被削弱到可穷举的凭据，日志里的一句警告拦不住任何事，
 * 而失败是可见、可修的。24 字符是「运维随手写也能过、机器猜不动」的下限，不要求 base64。
 */
export const MIN_SCIM_TOKEN_LENGTH = 24;

export interface ScimCredential {
  verify(token: string | undefined): boolean;
}

export interface ResolveScimCredentialOptions {
  env?: NodeJS.ProcessEnv;
}

/**
 * 从环境变量解析 SCIM 凭据。未配置返回 `undefined`（= 未启用）。
 *
 * 比较方式是「**两侧都取 sha256 再定长比较**」：明文长度不同会让 `timingSafeEqual` 直接抛错，
 * 而先比长度再比较又泄露长度。先哈希一步就把两个问题一起解决了，也顺带做到
 * 「内存里不常驻明文凭据」——进程被 dump 时拿到的是摘要。
 */
export function resolveScimCredential(options: ResolveScimCredentialOptions = {}): ScimCredential | undefined {
  const env = options.env ?? process.env;
  const raw = env[SCIM_TOKEN_ENV]?.trim();
  if (!raw) return undefined;
  if (raw.length < MIN_SCIM_TOKEN_LENGTH) {
    throw new Error(
      `Invalid ${SCIM_TOKEN_ENV}: it must be at least ${MIN_SCIM_TOKEN_LENGTH} characters. ` +
        "Generate one with `openssl rand -base64 32` and use the same value in the directory connector.",
    );
  }
  const expected = createHash("sha256").update(raw, "utf8").digest();
  return {
    verify(token: string | undefined): boolean {
      if (!token) return false;
      const presented = createHash("sha256").update(token, "utf8").digest();
      return timingSafeEqual(presented, expected);
    },
  };
}

/**
 * 从 `Authorization` 头取出 SCIM 的 Bearer 凭据。**只取值，不校验。**
 *
 * SCIM 只有这一种传送方式（RFC 7644 §2.1 要求目录用 OAuth 2.0 持有者令牌），
 * 所以这里不实现 cookie 或 `?token=` 的旁路——多一条凭据入口就多一条要审计的路径，
 * 而目录客户端本来也不会用它们。
 */
export function readScimBearerToken(header: string | undefined): string | undefined {
  if (!header) return undefined;
  const match = /^Bearer[ \t]+(.+)$/iu.exec(header.trim());
  return match?.[1]?.trim() || undefined;
}
