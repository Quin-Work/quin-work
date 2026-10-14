import { AuditEventClass, AuditOutcome, buildAuditEvent } from "@luan/services";
import { createServiceLogger, type AuditLog } from "@luan/services/node";
import type { CoreAuthEvent } from "./authGate.js";

/**
 * 把 Server Core 的鉴权事件接入审计日志（FR-4.6 的事件 → FR-4.7 的存储）。
 *
 * PRD 列的八类事件里，**凭据事件**由这里接入，**分享事件**由 `shareAudit.ts` 接入
 * （随 FR-4.8 落地上线）。其余六类分别在 FR-4.2/4.3/4.4、FR-6、FR-16 落地后接入；
 * 存储与查询这一层已经就位，接新生产者只需要再写一个这样的小映射，不需要动存储。
 */

const log = createServiceLogger("server-core:audit");

export interface AuthAuditRecorder {
  /** 同步入队；实现内部异步落盘，不阻塞请求路径。 */
  record(event: CoreAuthEvent): void;
  /** 等待所有已入队的写入完成。关闭流程必须调用，否则最后几条事件会丢。 */
  flush(): Promise<void>;
}

/**
 * 审计写入失败**不能**中断正在服务的请求——把审计故障升级成服务不可用是更糟的取舍。
 * 但它必须留痕：`error` 级别，便于运维从日志发现审计链路已经断了。
 */
export function createAuthAuditRecorder(
  auditLog: AuditLog,
  onFailure: (error: unknown) => void = (error) =>
    log.error(undefined, "Failed to append auth audit event", error),
): AuthAuditRecorder {
  // 记录在飞行中的写入：进程退出前必须能等到它们落盘。
  const inFlight = new Set<Promise<void>>();

  return {
    record(event) {
      const outcome = event.reason === "granted" ? AuditOutcome.Allowed : AuditOutcome.Denied;
      const record = buildAuditEvent({
        // FR-4.2 本地账号落地前，最接近「主体」的就是来源地址。
        actor: event.source,
        at: new Date(event.at),
        class: AuditEventClass.Credential,
        detail: { path: event.pathname, reason: event.reason },
        outcome,
        target: event.pathname,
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
        // Promise.all 会同步取尽 iterable，之后 inFlight 的增删（含各 promise 自己的
        // finally 删除）不会影响这一批；因此可以安全地直接传 Set 本身。
        await Promise.all(inFlight);
      }
    },
  };
}
