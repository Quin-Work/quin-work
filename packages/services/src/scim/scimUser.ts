/**
 * SCIM 2.0 的**用户资源映射与解析**（PRD-Luan-Work.md FR-9 的 SCIM 部分）。
 *
 * 为什么单独一层：SCIM 是"企业目录（Okta / Entra ID）来管账号"的协议，映射写错会**直接改账号**：
 * 把 `active: false` 理解成无关字段、或者把 `userName` 大小写当敏感，都会造成"目录说停用了、
 * 用户还能登录"。所以映射与解析做成纯函数，逐条钉住。
 *
 * 三条口径：
 *
 * 1. **`active` 就是账号的启用状态**，`active: false` = 停用（并立即让既有会话失效，
 *    这一步由账号层保证）。把 `active` 当装饰字段收下而不生效，是这个协议最危险的错法。
 * 2. **不认识的过滤条件明确拒绝**，不静默当成"没有过滤"返回全量——那会让目录以为某个人不存在，
 *    进而**重复创建**账号。
 * 3. **绝不吐出凭据**：`toScimUser()` 的输出里没有口令哈希（账号层的 `AccountUser` 本来就不含它，
 *    这里再显式声明一次，避免将来有人"顺手"把 store 的原始行塞进来）。
 */

import { z } from "zod";

export const SCIM_USER_SCHEMA = "urn:ietf:params:scim:schemas:core:2.0:User";
export const SCIM_LIST_SCHEMA = "urn:ietf:params:scim:api:messages:2.0:ListResponse";
export const SCIM_PATCH_SCHEMA = "urn:ietf:params:scim:api:messages:2.0:PatchOp";

/** 账号层给我们的最小面（避免这里依赖整个 AccountsStore）。 */
export interface ScimAccountUser {
  readonly createdAt?: number | undefined;
  readonly disabled: boolean;
  readonly displayName: string;
  readonly email?: string | null | undefined;
  readonly role: string;
  readonly userId: string;
  readonly username: string;
}

export interface ScimUserResource {
  readonly active: boolean;
  readonly displayName?: string | undefined;
  readonly emails?: readonly { readonly primary: boolean; readonly value: string }[] | undefined;
  readonly id: string;
  readonly meta: { readonly resourceType: "User" };
  readonly name?: { readonly formatted: string } | undefined;
  readonly schemas: readonly string[];
  readonly userName: string;
}

/**
 * 账号 → SCIM 资源。
 *
 * `primary` 只在一封邮箱上为真（SCIM 客户端的期望），`meta.resourceType` 是 RFC 7643 的必需字段。
 */
export function toScimUser(user: ScimAccountUser): ScimUserResource {
  const email = typeof user.email === "string" && user.email.trim() !== "" ? user.email.trim() : undefined;
  const displayName = user.displayName.trim() === "" ? undefined : user.displayName.trim();
  return {
    active: !user.disabled,
    ...(displayName === undefined
      ? {}
      : { displayName, name: { formatted: displayName } }),
    ...(email === undefined ? {} : { emails: [{ primary: true, value: email }] }),
    id: user.userId,
    meta: { resourceType: "User" },
    schemas: [SCIM_USER_SCHEMA],
    userName: user.username,
  };
}

export const scimCreateUserSchema = z
  .object({
    active: z.boolean().optional(),
    displayName: z.string().optional(),
    emails: z
      .array(z.object({ primary: z.boolean().optional(), value: z.string().min(1) }).passthrough())
      .optional(),
    /** 目录侧的外部 id。**今天不落库**（见 `SCIM_EXTERNAL_ID_UNSUPPORTED`），收下只为不报错。 */
    externalId: z.string().optional(),
    name: z.object({ formatted: z.string().optional() }).passthrough().optional(),
    schemas: z.array(z.string()).optional(),
    userName: z.string().min(1),
  })
  .passthrough();
export type ScimCreateUserInput = z.infer<typeof scimCreateUserSchema>;

/**
 * `externalId` 今天不支持：账号表里没有这一列，落库需要一次 schema 迁移（按项目规范要先与模块维护者
 * 确认）。**明确写下来**，并且按 `externalId` 过滤会**报错**而不是"匹配不到"——
 * 后者会让目录以为人不存在而重复建号。
 */
export const SCIM_EXTERNAL_ID_UNSUPPORTED =
  "externalId 尚未落库（需要一次账号表迁移）：请用 userName 作为匹配依据。";

export interface ScimCreateUserPayload {
  readonly active: boolean;
  readonly displayName: string | undefined;
  readonly email: string | undefined;
  readonly username: string;
}

/** SCIM 创建体 → 落库要的字段。`userName` 是唯一匹配依据（大小写由账号层规范化）。 */
export function fromScimCreateUser(input: ScimCreateUserInput): ScimCreateUserPayload {
  const primaryEmail = input.emails?.find((entry) => entry.primary === true)?.value ?? input.emails?.[0]?.value;
  const displayName = input.name?.formatted ?? input.displayName;
  return {
    active: input.active !== false,
    displayName: displayName?.trim() === "" ? undefined : displayName?.trim(),
    email: primaryEmail?.trim() === "" ? undefined : primaryEmail?.trim(),
    username: input.userName.trim(),
  };
}

export type ScimFilter =
  | { readonly kind: "none" }
  | { readonly kind: "userName"; readonly value: string }
  | { readonly kind: "invalid"; readonly reason: string };

/**
 * 解析 `filter`。**只支持 `userName eq "…"`**；其它一律回 `invalid` 并带上原因。
 *
 * 不支持的过滤器如果被"当成没有过滤"，后果是**返回全量**——目录会据此认为某人不存在并重复建号。
 * 所以这里宁可报错。
 */
export function parseScimFilter(raw: string | undefined): ScimFilter {
  if (raw === undefined || raw.trim() === "") return { kind: "none" };
  const match = /^\s*userName\s+eq\s+"([^"]*)"\s*$/iu.exec(raw);
  if (match) return { kind: "userName", value: match[1] ?? "" };
  if (/^\s*externalId\s+/iu.test(raw)) {
    return { kind: "invalid", reason: SCIM_EXTERNAL_ID_UNSUPPORTED };
  }
  return {
    kind: "invalid",
    reason: `不支持的 filter：${raw.trim()}。今天只支持 userName eq "…"。`,
  };
}

export const scimPatchSchema = z.object({
  Operations: z
    .array(
      z
        .object({
          op: z.string(),
          path: z.string().optional(),
          value: z.unknown().optional(),
        })
        .passthrough(),
    )
    .min(1),
  schemas: z.array(z.string()).optional(),
});

export type ScimPatchOperation = { readonly op: string; readonly path?: string | undefined; readonly value?: unknown };

export type ScimPatchInterpretation =
  | { readonly active: boolean; readonly kind: "setActive" }
  | { readonly kind: "invalid"; readonly reason: string }
  | { readonly kind: "noop" };

/**
 * 解释 PATCH。**只支持 `replace` 的 `active`**（含 `path: "active"` 与无 path 的 `{active:false}` 两种常见写法）。
 *
 * 其它操作（改名、改邮箱、改角色）今天不处理：静默忽略会让目录以为改成功了，
 * 而用户看到的还是旧值——所以回 `invalid` 并说明支持范围。
 */
export function interpretScimPatch(operations: readonly ScimPatchOperation[]): ScimPatchInterpretation {
  let sawActive = false;
  let active = false;
  for (const operation of operations) {
    const op = operation.op.toLowerCase();
    if (op !== "replace") {
      return { kind: "invalid", reason: `不支持的 op：${operation.op}（今天只支持 replace active）` };
    }
    if (operation.path !== undefined && operation.path.toLowerCase() !== "active") {
      return {
        kind: "invalid",
        reason: `不支持的 path：${operation.path}（今天只支持 active）`,
      };
    }
    if (typeof operation.value === "boolean") {
      sawActive = true;
      active = operation.value;
      continue;
    }
    if (operation.path === undefined && typeof operation.value === "object" && operation.value !== null) {
      const record = operation.value as Record<string, unknown>;
      const keys = Object.keys(record);
      if (keys.length !== 1 || keys[0] !== "active" || typeof record["active"] !== "boolean") {
        return {
          kind: "invalid",
          reason: `不支持的 PATCH 体：只接受 { active: boolean }（收到键：${keys.join(", ")}）`,
        };
      }
      sawActive = true;
      active = record["active"] as boolean;
      continue;
    }
    return { kind: "invalid", reason: "activate 的值必须是布尔" };
  }
  return sawActive ? { active, kind: "setActive" } : { kind: "noop" };
}
