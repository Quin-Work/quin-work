/**
 * SCIM 服务（PRD-Quin-Work.md FR-9 的 SCIM 部分）：把目录（Okta / Entra ID）的账号生命周期
 * 映射成本地账号操作。
 *
 * 三条口径：
 *
 * 1. **停用不是删除**：`active: false` 与 `DELETE` 都走**禁用**，不硬删账号。
 *    理由与账号层一致：删除会让审计与历史会话失去归属，而 `disabled` 是可逆的。
 * 2. **探测用户时把未过期的口令给出去**：SCIM 协议不带口令，而本地账号必须有口令哈希。
 *    这里生成一个随机强口令并**丢弃**（不返回、不记录），账号的实际登录路径是 SSO 或管理员改密。
 * 3. **冲突要能被目录识别**：`userName` 已存在时返回 `conflict`（HTTP 层映射成 409），
 *    而不是静默返回已有用户——那会让目录以为创建成功、实际没改任何东西。
 */

import { randomBytes } from "node:crypto";
import {
  SCIM_LIST_SCHEMA,
  SCIM_USER_SCHEMA,
  fromScimCreateUser,
  interpretScimPatch,
  parseScimFilter,
  type ScimAccountUser,
  type ScimCreateUserInput,
  type ScimPatchOperation,
  type ScimUserResource,
  toScimUser,
} from "./scimUser.js";

/** 账号层的最小面（见 `AccountsStore`；这里只列 SCIM 用到的）。 */
export interface ScimAccountsPort {
  createUser(input: {
    readonly displayName?: string | undefined;
    readonly email?: string | undefined;
    readonly password: string;
    readonly username: string;
  }): Promise<ScimAccountUser>;
  findUserByLogin(usernameOrEmail: string): ScimAccountUser | undefined;
  getUser(userId: string): ScimAccountUser | undefined;
  listUsers(): readonly ScimAccountUser[];
  revokeUserSessions(userId: string): number;
  setDisabled(userId: string, disabled: boolean): boolean;
}

export interface ScimListResponse {
  readonly itemsPerPage: number;
  readonly Resources: readonly ScimUserResource[];
  readonly schemas: readonly string[];
  readonly startIndex: number;
  readonly totalResults: number;
}

export type ScimResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly reason: string; readonly status: 400 | 404 | 409 };

export interface ScimService {
  create(body: ScimCreateUserInput): Promise<ScimResult<ScimUserResource>>;
  delete(userId: string): Promise<ScimResult<void>>;
  get(userId: string): ScimResult<ScimUserResource>;
  list(query: {
    readonly count?: number | undefined;
    readonly filter?: string | undefined;
    readonly startIndex?: number | undefined;
  }): ScimResult<ScimListResponse>;
  patch(userId: string, operations: readonly ScimPatchOperation[]): Promise<ScimResult<ScimUserResource>>;
}

const DEFAULT_COUNT = 100;

/**
 * 一次列表最多返回多少条，也就是对目录声明的 `filter.maxResults`。
 *
 * 导出它是因为**声明与实现必须同源**：`ServiceProviderConfig` 里写一个数字、服务里写另一个，
 * 症状是「目录按声明的上限翻页，服务只给一半」——不报错，只是少了一批用户，
 * 而少的那批恰恰不会有人注意到。
 */
export const SCIM_MAX_RESULTS = 500;

/** 生成一个"从不外传"的口令：SCIM 不带口令，但账号表需要哈希。 */
function unusablePassword(): string {
  return `${randomBytes(32).toString("base64url")}Aa1!`;
}

export function createScimService(input: { readonly accounts: ScimAccountsPort }): ScimService {
  const accounts = input.accounts;

  return {
    async create(body) {
      const payload = fromScimCreateUser(body);
      if (payload.username === "") {
        return { ok: false, reason: "userName 不能为空", status: 400 };
      }
      const existing = accounts.findUserByLogin(payload.username);
      if (existing) {
        return {
          ok: false,
          reason: `userName 已存在：${payload.username}`,
          status: 409,
        };
      }
      const created = await accounts.createUser({
        password: unusablePassword(),
        username: payload.username,
        ...(payload.displayName === undefined ? {} : { displayName: payload.displayName }),
        ...(payload.email === undefined ? {} : { email: payload.email }),
      });
      // `active: false` 的创建体（目录预置停用账号）也要照做，否则会留下一个能登录的账号。
      if (!payload.active) {
        accounts.setDisabled(created.userId, true);
        const disabled = accounts.getUser(created.userId);
        if (disabled) return { ok: true, value: toScimUser(disabled) };
      }
      return { ok: true, value: toScimUser(created) };
    },

    async delete(userId) {
      const user = accounts.getUser(userId);
      if (!user) return { ok: false, reason: `用户不存在：${userId}`, status: 404 };
      // 停用而非硬删：见文件头第 1 条。
      accounts.setDisabled(userId, true);
      accounts.revokeUserSessions(userId);
      return { ok: true, value: undefined };
    },

    get(userId) {
      const user = accounts.getUser(userId);
      return user ? { ok: true, value: toScimUser(user) } : { ok: false, reason: `用户不存在：${userId}`, status: 404 };
    },

    list(query) {
      const filter = parseScimFilter(query.filter);
      if (filter.kind === "invalid") return { ok: false, reason: filter.reason, status: 400 };

      const all = [...accounts.listUsers()];
      const filtered =
        filter.kind === "none"
          ? all
          : all.filter((user) => user.username.toLowerCase() === filter.value.toLowerCase());

      // 分页按 SCIM 约定：`startIndex` 从 1 开始（写 0 的地方也按 1 处理，避免返回空页）。
      const startIndex = Math.max(1, Math.trunc(query.startIndex ?? 1)) || 1;
      const count = Math.min(SCIM_MAX_RESULTS, Math.max(0, Math.trunc(query.count ?? DEFAULT_COUNT)));
      const page = filtered.slice(startIndex - 1, startIndex - 1 + count);

      return {
        ok: true,
        value: {
          itemsPerPage: page.length,
          Resources: page.map(toScimUser),
          schemas: [SCIM_LIST_SCHEMA],
          startIndex,
          totalResults: filtered.length,
        },
      };
    },

    async patch(userId, operations) {
      const user = accounts.getUser(userId);
      if (!user) return { ok: false, reason: `用户不存在：${userId}`, status: 404 };
      const interpretation = interpretScimPatch(operations);
      if (interpretation.kind === "invalid") {
        return { ok: false, reason: interpretation.reason, status: 400 };
      }
      if (interpretation.kind === "noop") return { ok: true, value: toScimUser(user) };

      accounts.setDisabled(userId, !interpretation.active);
      if (!interpretation.active) {
        // 停用后既有会话必须立刻失效——否则"目录说停用了，用户还在线"。
        accounts.revokeUserSessions(userId);
      }
      const updated = accounts.getUser(userId);
      return updated
        ? { ok: true, value: toScimUser(updated) }
        : { ok: false, reason: `用户不存在：${userId}`, status: 404 };
    },
  };
}

/** HTTP 层要用的常量（避免路由里各写一遍字符串）。 */
export const SCIM_USER_SCHEMA_URN = SCIM_USER_SCHEMA;
