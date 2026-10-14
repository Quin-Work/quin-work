/**
 * 审计事件模型（PRD-Quin-Work.md FR-4.7，P0）。
 *
 * PRD 1039 行列了七类：登录、权限授予、destructive 工具执行、分享、成员变更、沙箱拒绝、Bot 审批；
 * 1099 行的验收却要求「含**八类**事件」。FR-4.6（令牌卫生）自己的需求行里也写了「审计」，
 * 所以第八类取**凭据事件**——`credential`。这个口径是从 PRD 两处需求交叉推出的，
 * 若与你的本意不同，改 `AuditEventClass` 一处即可，存储与查询不感知具体类别。
 *
 * 上面那个「八类」是 FR-4.7 的口径；FR-16.8（Bot 审计）落地时又要求「Bot 触发的每个 turn」
 * 都留痕，而八类里没有任何一类能如实表达「一次 turn」——于是补第九类 `bot_turn`（理由见该条目）。
 * 类别数因此从八变九，`packages/ui` 的查看器筛选项与 PRD 4.7 的需求行需要跟着补一条。
 *
 * 设计约束来自 NFR-S8「审计日志不可被普通成员修改或删除」：
 * 事件一旦写入只允许追加读取，没有 update/delete 接口，`detail` 也做收敛处理，
 * 避免把凭据、原始用户内容等写进一份**长期留存、供人翻阅**的文件。
 */

export const AuditEventClass = {
  /** FR-4.6 令牌/凭据：校验结果、限流、轮换。 */
  Credential: "credential",
  /** destructive 工具执行。 */
  DestructiveTool: "destructive_tool",
  /** 登录 / 会话建立。 */
  Login: "login",
  /** 成员变更（加入、移除、角色调整）。 */
  MemberChange: "member_change",
  /** 权限授予（工具审批、权限模式、授权范围变更）。 */
  PermissionGrant: "permission_grant",
  /** 沙箱拒绝。 */
  SandboxDenial: "sandbox_denial",
  /** 分享（发布、导入、访问）。 */
  Share: "share",
  /** Bot 审批。 */
  BotApproval: "bot_approval",
  /**
   * Bot 触发的 turn（FR-16.8：受理与结束各一条）。
   *
   * 为什么开第九类而不是并进已有类：一次「聊天里的人让 agent 在这个工作区跑了一轮」
   * 在其余八类里都没有如实的落点——`login` 是鉴权、`permission_grant` 是授权决定、
   * `bot_approval` 在界面上就叫「Bot 审批」、`destructive_tool` 是单次工具执行。
   * 硬塞会让**按类别过滤/建 SIEM 规则**的人拿到与名字不符的记录，而审计文件只追加、
   * 不可修改（NFR-S8），写错的类别事后没法纠正。
   */
  BotTurn: "bot_turn",
} as const;

export type AuditEventClass = (typeof AuditEventClass)[keyof typeof AuditEventClass];

export const AUDIT_EVENT_CLASSES: readonly AuditEventClass[] = Object.values(AuditEventClass);

export const AuditOutcome = {
  Allowed: "allowed",
  /** 用户自己停掉的执行：既不是成功也不是失败，审计里必须分得开。 */
  Cancelled: "cancelled",
  Denied: "denied",
  Failed: "failed",
  Succeeded: "succeeded",
} as const;

export type AuditOutcome = (typeof AuditOutcome)[keyof typeof AuditOutcome];

export interface AuditEvent {
  /** 事件主体（用户、设备或 agent 标识）；未认证场景为 undefined。 */
  actor?: string;
  /** 事件类别。 */
  class: AuditEventClass;
  /** 结构化补充信息，只保留标量。 */
  detail?: Record<string, string | number | boolean>;
  outcome: AuditOutcome;
  /** 被作用对象（工具名、会话 id、分享码、成员 id 等）。 */
  target?: string;
  /** 发生时间，ISO 8601（UTC）。 */
  at: string;
  /** 关联的顶层任务链，便于与日志/trace 对照。 */
  traceId?: string;
}

export interface AuditEventInput {
  actor?: string;
  class: AuditEventClass;
  detail?: Record<string, unknown>;
  outcome: AuditOutcome;
  target?: string;
  at?: Date | string;
  traceId?: string;
}

/**
 * 不得进入审计 `detail` 的字段名。
 *
 * 审计文件是**长期留存、供人翻阅**的，把凭据或原始内容写进去等于把泄露面从
 * 「日志」扩大到「归档」。命中即整体丢弃该字段，而不是脱敏后保留——半遮的值
 * 既不可用也不安全。
 */
const FORBIDDEN_DETAIL_KEY_PATTERN =
  /(authorization|credential|hash|key|passphrase|password|secret|token)/i;

const MAX_DETAIL_KEY_LENGTH = 64;
const MAX_DETAIL_VALUE_LENGTH = 512;
const MAX_DETAIL_ENTRIES = 24;

function normalizeTimestamp(value: Date | string | undefined): string {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed.toISOString();
  }
  return new Date().toISOString();
}

/**
 * 收敛 `detail`：只保留标量、限制条目数、丢弃凭据类字段、截断过长字符串。
 * 返回 undefined 而不是空对象，避免每行都写一个无信息量的 `detail: {}`。
 */
export function sanitizeAuditDetail(
  detail: Record<string, unknown> | undefined,
): Record<string, string | number | boolean> | undefined {
  if (!detail) return undefined;

  const sanitized: Record<string, string | number | boolean> = {};
  let entries = 0;
  for (const [rawKey, value] of Object.entries(detail)) {
    if (entries >= MAX_DETAIL_ENTRIES) break;
    if (FORBIDDEN_DETAIL_KEY_PATTERN.test(rawKey)) continue;

    const key = rawKey.slice(0, MAX_DETAIL_KEY_LENGTH);
    if (typeof value === "boolean" || (typeof value === "number" && Number.isFinite(value))) {
      sanitized[key] = value;
      entries += 1;
      continue;
    }
    if (typeof value === "string") {
      // 嵌套对象一律丢弃：审计要的是可聚合的事实，不是又一份原始载荷。
      sanitized[key] = value.slice(0, MAX_DETAIL_VALUE_LENGTH);
      entries += 1;
    }
  }

  return entries > 0 ? sanitized : undefined;
}

export function buildAuditEvent(input: AuditEventInput): AuditEvent {
  const detail = sanitizeAuditDetail(input.detail);
  return {
    ...(input.actor ? { actor: input.actor } : {}),
    at: normalizeTimestamp(input.at),
    class: input.class,
    ...(detail ? { detail } : {}),
    outcome: input.outcome,
    ...(input.target ? { target: input.target } : {}),
    ...(input.traceId ? { traceId: input.traceId } : {}),
  };
}

export function isAuditEventClass(value: unknown): value is AuditEventClass {
  return typeof value === "string" && (AUDIT_EVENT_CLASSES as readonly string[]).includes(value);
}

const AUDIT_OUTCOMES: readonly string[] = Object.values(AuditOutcome);

export function isAuditOutcome(value: unknown): value is AuditOutcome {
  return typeof value === "string" && AUDIT_OUTCOMES.includes(value);
}

/** 逐字段校验一行解析结果；不信任磁盘内容，损坏记录必须能被识别而不是被当成正常事件。 */
export function isAuditEvent(value: unknown): value is AuditEvent {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return (
    isAuditEventClass(record.class) &&
    isAuditOutcome(record.outcome) &&
    typeof record.at === "string" &&
    !Number.isNaN(new Date(record.at).getTime())
  );
}
