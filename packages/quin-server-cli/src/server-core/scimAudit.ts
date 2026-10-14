import { AuditEventClass, AuditOutcome, buildAuditEvent } from "@quin/services";
import { createServiceLogger, type AuditLog } from "@quin/services/node";
import { createAuditDeduper } from "./auditDedup.js";

/**
 * 把 SCIM 的账号生命周期变更接入审计日志（FR-9.9 → FR-4.7）。
 *
 * 这是审计的第四个生产者（前三：鉴权、分享、团队）。补它的理由与团队那次一样：
 * 「目录把某人停用了」这条如果只存在于目录侧的日志里，本地审计就答不出
 * 「是谁、什么时候、把哪个账号关掉了」——而 SCIM 恰恰是**机器**在改账号，
 * 比人手操作更需要在本地留痕。
 *
 * 口径（与分享/团队一致）：
 *   - 记**变更**（建号、停用、恢复、删除请求）与**凭据拒绝**，不记读端点；
 *   - `detail` 只放**标量**：账号名/邮箱这类自由文本不进审计文件（它长期留存、供人翻阅）；
 *   - 删除是**停用**的语义（见 `scimService`），所以它的事件与停用分开记，
 *     否则事后分不清「目录执行了 DELETE」还是「目录把 active 置 false」。
 */

const log = createServiceLogger("server-core:scim-audit");

/**
 * 审计里的主体串。
 *
 * SCIM 的调用方**不是人**，也不该混进共享凭据或账号这两类里：它是运维授权的一个目录服务。
 * 给它一个固定的主体名，就能回答「这条变更是目录推来的，不是某个人点的」——
 * 凭据拒绝事件里还会带上来源地址（见下），进一步指向「哪个部署在对」。
 */
export const SCIM_AUDIT_ACTOR = "scim-directory";

/**
 * 同类拒绝事件的最小间隔。
 *
 * 目录配置错（比如填了旧 token）会**持续**重试，一次一分钟就是上千条拒绝记录。
 * 审计文件是长期留存物，不能被一个坏配置灌满；但「被拒绝过」这件事必须留一条。
 * 按「来源 + 路径」去重，间隔一分钟，保证既看得见、又灌不满。
 */
const REJECTION_DEDUP_WINDOW_MS = 60_000;

export type CoreScimAuditReason =
  | "user_created"
  /** 建号被拒（`userName` 冲突）：目录会重试，这条要能解释「为什么没建成」。 */
  | "user_create_conflict"
  /** 停用（`active: false`，或 DELETE）：停用与会话撤销在服务层是一体的。 */
  | "user_deprovisioned"
  /** 恢复（`active: true`）。 */
  | "user_reprovisioned"
  /** DELETE 请求（语义同停用，但手段不同，分开记）。 */
  | "user_delete_requested"
  /** SCIM 凭据校验失败。 */
  | "auth_rejected";

export interface CoreScimEvent {
  at: number;
  reason: CoreScimAuditReason;
  /** 被作用的账号 id；拒绝事件没有作用对象，改放请求路径。 */
  target?: string;
  /** 拒绝事件的来源地址（由调用方按 FR-4.5 的信任边界解析，见 `resolveAuthSource`）。 */
  source?: string;
}

export interface ScimAuditRecorder {
  /** 同步入队；实现内部异步落盘，不阻塞请求路径。 */
  record(event: CoreScimEvent): void;
  /** 等待所有已入队的写入完成。关闭流程必须调用，否则最后几条事件会丢。 */
  flush(): Promise<void>;
}

function outcomeOf(reason: CoreScimAuditReason): AuditOutcome {
  if (reason === "auth_rejected") return AuditOutcome.Denied;
  if (reason === "user_create_conflict") return AuditOutcome.Failed;
  return AuditOutcome.Succeeded;
}

export function createScimAuditRecorder(
  auditLog: AuditLog,
  onFailure: (error: unknown) => void = (error) =>
    log.error(undefined, "Failed to append SCIM audit event", error),
  options: { now?: () => number } = {},
): ScimAuditRecorder {
  const deduper = createAuditDeduper({ now: options.now ?? Date.now, windowMs: REJECTION_DEDUP_WINDOW_MS });
  const inFlight = new Set<Promise<void>>();

  return {
    record(event) {
      if (event.reason === "auth_rejected") {
        // 去重只作用于拒绝类事件；真正的变更事件一条都不能少（那才是审计的主体）。
        if (!deduper.shouldRecord(`${event.source ?? "unknown"}|${event.target ?? ""}`)) return;
      }

      const record = buildAuditEvent({
        // 拒绝事件的主体是**来源地址**（与鉴权审计同口径）；变更事件的主体是目录本身。
        actor: event.reason === "auth_rejected" ? (event.source ?? SCIM_AUDIT_ACTOR) : SCIM_AUDIT_ACTOR,
        at: new Date(event.at),
        class: event.reason === "auth_rejected" ? AuditEventClass.Credential : AuditEventClass.MemberChange,
        detail: { reason: event.reason, source: "scim" },
        outcome: outcomeOf(event.reason),
        ...(event.target === undefined ? {} : { target: event.target }),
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

/** 路由侧的薄封装（与 `teamAudit` 同形状：路由已经知道主体是谁，不必再解析一次）。 */
export function createScimAuditEmitter(options: {
  audit?: { record: (event: CoreScimEvent) => void } | undefined;
}): { emit: (event: Omit<CoreScimEvent, "at">) => void } {
  return {
    emit: (event) => {
      options.audit?.record({ at: Date.now(), ...event });
    },
  };
}
