import { AuditEventClass, AuditOutcome, buildAuditEvent } from "@luan/services";
import { createServiceLogger, type AuditLog } from "@luan/services/node";
import { createAuditDeduper } from "./auditDedup.js";

/**
 * 把 SSO 登录失败接入审计日志（FR-9.8 → FR-4.7）。
 *
 * 成功的那一半**不在这里**：签发会话由 `issueSessionForUser` 记 `login`（reason=`sso`），
 * 自动开户由 `register` 记 `member_change`——两处都已有单一实现，这里再记一遍只会重复。
 * 这里补的是**失败**：IdP 回调带 error、state 过期/重放、令牌交换被拒、id_token 验不过、
 * 邮箱不可用或账号被禁用。这些恰恰是最需要留痕又最容易漏掉的一类（"没有人登进来"时，
 * 审计里只有成功事件，等于什么都没有）。
 *
 * 去重按「来源 + 原因」一分钟一条：issuer 配错的部署会持续重试，审计文件不能被灌满。
 */

const log = createServiceLogger("server-core:sso-audit");

/** 与 SCIM 同一口径：拒绝洪水要拦，单条事件要留。 */
const REJECTION_DEDUP_WINDOW_MS = 60_000;

export type CoreSsoAuditReason =
  /** IdP 明确回了错误，或回调缺少/重放了 state。 */
  | "login_rejected"
  /** 令牌交换失败（网络、非 2xx、响应畸形）。 */
  | "token_exchange_failed"
  /** id_token 验签或声明校验失败。 */
  | "id_token_rejected"
  /** 映射阶段被拒：邮箱缺失/未验证、账号被禁用、未开启自动开户。 */
  | "account_rejected";

export interface CoreSsoEvent {
  at: number;
  reason: CoreSsoAuditReason;
  /** 来源地址；同时是审计主体（与鉴权审计同口径）。 */
  source: string;
  /** 补充说明（如 IdP 的错误码）；**只放标量**，不放令牌或邮箱。 */
  target?: string;
}

export interface SsoAuditRecorder {
  record(event: CoreSsoEvent): void;
  flush(): Promise<void>;
}

export function createSsoAuditRecorder(
  auditLog: AuditLog,
  onFailure: (error: unknown) => void = (error) =>
    log.error(undefined, "Failed to append SSO audit event", error),
  options: { now?: () => number } = {},
): SsoAuditRecorder {
  const deduper = createAuditDeduper({ now: options.now ?? Date.now, windowMs: REJECTION_DEDUP_WINDOW_MS });
  const inFlight = new Set<Promise<void>>();

  return {
    record(event) {
      if (!deduper.shouldRecord(`${event.source}|${event.reason}|${event.target ?? ""}`)) return;

      const record = buildAuditEvent({
        actor: event.source,
        at: new Date(event.at),
        class: AuditEventClass.Login,
        detail: {
          reason: event.reason,
          source: "sso",
          ...(event.target === undefined ? {} : { failure: event.target }),
        },
        outcome: AuditOutcome.Denied,
        target: event.target ?? "sso",
      });
      const pending = auditLog
        .append(record)
        .then(
          () => undefined,
          (error: unknown) => {
            onFailure(error);
          },
        )
        .finally(() => {
          inFlight.delete(pending);
        });
      inFlight.add(pending);
    },

    async flush() {
      while (inFlight.size > 0) {
        await Promise.allSettled(inFlight);
      }
    },
  };
}

/** 路由侧的薄封装（与 `scimAudit` / `teamAudit` 同形状）。 */
export function createSsoAuditEmitter(options: {
  audit?: { record: (event: CoreSsoEvent) => void } | undefined;
}): { emit: (event: Omit<CoreSsoEvent, "at">) => void } {
  return {
    emit: (event) => {
      options.audit?.record({ at: Date.now(), ...event });
    },
  };
}
