import type { Context, Hono } from "hono";
import { toCefLines } from "@luan/services";
import type { AccountAuthService, AuditLog, AuditQuery } from "@luan/services/node";
import { AuditEventClass } from "@luan/services";
import { requireAdmin } from "./authRoutes.js";

/**
 * 审计日志导出（PRD-Luan-Work.md FR-9.10：JSONL + CEF，按时间/事件类型/用户过滤）。
 *
 * 存储层（`createFileAuditLog`）早就实现了 `read` / `exportJsonl` 与过滤，缺的是**入口**——
 * 这一层做的就是把它暴露成一个可 curl 的端点，加上 CEF 序列化（SIEM 的通用摄入格式）。
 *
 * 三条边界：
 * 1. **只有管理员能导出**（服务器级凭据或 `role === "admin"` 的账号）。审计里同时含有所有人的
 *    行为记录，普通成员不该能整体拉走；这条规则与账号管理端点共用同一份实现（`requireAdmin`）。
 * 2. **过滤参数写错就报错**，不静默忽略——`?since=昨天` 被当成「不过滤」会导出一份看起来完整、
 *    实际不是你想要的数据，而它可能正被喂给告警规则。
 * 3. **不落地、不缓存**（`no-store` + `attachment`）：这是敏感数据的一次性导出。
 *
 * **`actor` 的含义按类别不同，导出侧不替调用方抹平**：凭据事件与登录事件记的是**来源地址**
 * （认证成功前没有可靠的用户身份，用户名在 `detail.username`；既有测试钉住了这个口径），
 * 而分享与团队事件记的是 `shared-root` / userId。所以「按人查」应当配合类别过滤
 * （例如先 `class=member_change` 再按 actor），或者按 `detail.username` 二次筛选。
 * 把两种含义合并成一种需要改生产者的取值，属于行为变更，不在这一层偷偷做。
 */

export const AUDIT_EXPORT_PATH = "/api/audit/export";

/** 允许导出的两种格式；未知格式明确报错而不是回落。 */
const EXPORT_FORMATS = ["jsonl", "cef"] as const;
type ExportFormat = (typeof EXPORT_FORMATS)[number];

export interface AuditRouteOptions {
  auditLog: AuditLog;
  accountAuth?: AccountAuthService | undefined;
  isServerCredential?: ((context: Context) => boolean) | undefined;
  /** CEF 头里的设备版本；缺省用 `CEF_DEFAULT_DEVICE_VERSION`。 */
  deviceVersion?: string;
}

function isExportFormat(value: string): value is ExportFormat {
  return (EXPORT_FORMATS as readonly string[]).includes(value);
}

/**
 * 解析时间参数：接受 ISO 8601 或毫秒时间戳。
 *
 * 返回 `null` 表示**给了值但解析不了**——调用方必须报错；`undefined` 才是「没给」。
 * 这两者混在一起是这类端点最常见的静默错误来源。
 */
function parseTimestamp(raw: string | null): Date | undefined | null {
  const value = raw?.trim();
  if (!value) return undefined;
  if (/^\d+$/u.test(value)) {
    const ms = Number(value);
    return Number.isFinite(ms) ? new Date(ms) : null;
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function parseQuery(context: Context): AuditQuery | { error: string } {
  const url = new URL(context.req.url);
  const since = parseTimestamp(url.searchParams.get("since"));
  if (since === null) return { error: "since must be ISO 8601 or a millisecond timestamp" };
  const until = parseTimestamp(url.searchParams.get("until"));
  if (until === null) return { error: "until must be ISO 8601 or a millisecond timestamp" };

  const classes = url.searchParams
    .getAll("class")
    .flatMap((value) => value.split(","))
    .map((value) => value.trim())
    .filter((value) => value.length > 0);
  for (const value of classes) {
    if (!(Object.values(AuditEventClass) as readonly string[]).includes(value)) {
      return {
        error: `Unknown event class: ${value}. Expected one of ${Object.values(AuditEventClass).join(", ")}`,
      };
    }
  }

  const actor = url.searchParams.get("actor")?.trim();
  return {
    ...(actor ? { actor } : {}),
    ...(classes.length > 0 ? { classes: classes as AuditEventClass[] } : {}),
    ...(since ? { since } : {}),
    ...(until ? { until } : {}),
  };
}

function exportFileName(format: ExportFormat, now: number): string {
  // 文件名带时间戳：运维一次导出多个时间窗时不会互相覆盖。
  const stamp = new Date(now).toISOString().replace(/[:.]/gu, "-");
  return `luan-audit-${stamp}.${format}`;
}

export function registerAuditRoutes(app: Hono, options: AuditRouteOptions): void {
  app.get(AUDIT_EXPORT_PATH, async (context) => {
    // 闸门已经做了认证（`/api/*` 受保护），但闸门放行的是**任何**有效会话；
    // 「谁能整体导出审计」是授权问题，必须在这里再判一次。
    const forbidden = requireAdmin(context, {
      accountAuth: options.accountAuth as AccountAuthService,
      ...(options.isServerCredential ? { isServerCredential: options.isServerCredential } : {}),
    });
    if (forbidden) return forbidden;

    const url = new URL(context.req.url);
    const format = (url.searchParams.get("format")?.trim() || "jsonl").toLowerCase();
    if (!isExportFormat(format)) {
      return context.json(
        { error: `format must be one of ${EXPORT_FORMATS.join(", ")}` },
        400,
      );
    }
    const query = parseQuery(context);
    if ("error" in query) return context.json({ error: query.error }, 400);

    const body =
      format === "cef"
        ? toCefLines(
            await options.auditLog.read(query),
            options.deviceVersion === undefined ? {} : { deviceVersion: options.deviceVersion },
          )
        : await options.auditLog.exportJsonl(query);

    return context.body(body, 200, {
      "cache-control": "no-store",
      "content-disposition": `attachment; filename="${exportFileName(format, Date.now())}"`,
      "content-type":
        format === "cef" ? "text/plain; charset=utf-8" : "application/x-ndjson; charset=utf-8",
    });
  });
}
