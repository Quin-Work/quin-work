import { type AuditEvent, type AuditOutcome } from "./events.js";

/**
 * 审计事件的 CEF 序列化（PRD-Luan-Work.md FR-9.10：导出 JSONL + CEF）。
 *
 * CEF（Common Event Format）是 SIEM 的通用摄入格式：一行一个事件，形如
 * `CEF:0|厂商|产品|版本|签名ID|名称|严重度|扩展键值对`。自托管实例的常见诉求是
 * 「把我服务端的审计喂进已有的 SIEM」，所以这里只做**格式转换**，不发明字段：
 * 事件的 actor / target / class / reason / outcome 各自映射到 CEF 的既有语义键。
 *
 * 两处转义是规范的硬要求，也是最容易漏的地方：
 * - **头字段**（厂商/产品/名称）里的 `\` 与 `|` 必须转义，否则整行会被解析错位；
 * - **扩展值**里的 `\` 与 `=` 必须转义，否则一个含 `=` 的值（例如 URL 或 `key=value` 形式的
 *   detail）会把后面的所有键值对推歪。换行一律转成字面 `\n`：一行一个事件是前提，
 *   否则 SIEM 会把一条事件切成两条。
 */

export const CEF_DEVICE_VENDOR = "Luan";
export const CEF_DEVICE_PRODUCT = "Luan Work";
/** 用户可显式覆盖；默认与产品版本解耦，避免版本变化被 SIEM 当作格式变化。 */
export const CEF_DEFAULT_DEVICE_VERSION = "1";

/**
 * 结果 → 严重度。CEF 的 0-10 是「多值得看」，不是「多严重」的精确刻度，
 * 所以这里的口径写死并写下来：**被拒与被拦最值得看**（7），失败次之（6），
 * 成功与放行只是流水（3/4）。改这张表等于改变 SIEM 的告警噪声，别随手调。
 */
const SEVERITY_BY_OUTCOME: Record<AuditOutcome, number> = {
  allowed: 3,
  // 用户自己停掉的执行与"失败"不是一回事：它说明有人介入过，比流水稍值得看，但不当异常告警。
  cancelled: 5,
  denied: 7,
  failed: 6,
  succeeded: 4,
};

/** 头字段转义：`\` 与 `|` 必须转义，换行不能出现在头里。 */
function escapeCefHeader(value: string): string {
  return value
    .replace(/\\/gu, "\\\\")
    .replace(/\|/gu, "\\|")
    .replace(/[\r\n]+/gu, " ");
}

/** 扩展值转义：`\` 与 `=` 必须转义，换行转成字面 `\n`。 */
function escapeCefValue(value: string): string {
  return value
    .replace(/\\/gu, "\\\\")
    .replace(/=/gu, "\\=")
    .replace(/\r\n|\r|\n/gu, "\\n");
}

/**
 * 扩展键只允许字母数字与下划线。
 *
 * detail 的键已经过 `sanitizeAuditDetail` 收敛（长度与敏感字段），但它不保证 CEF 的
 * 键字符集——一个含中文或空格的键在部分 SIEM 里会被当成新事件的开始。
 */
function escapeCefKey(key: string): string {
  return key.replace(/[^A-Za-z0-9_]/gu, "_");
}

/**
 * 扩展值里**不转义** `|`：CEF 规范只要求转义 `\`、`=` 与换行，竖线是头字段的要求。
 * 代价写清楚：一个「按整行朴素 split('|')」的解析器会被扩展里的竖线骗到。本仓的
 * `detail` 取值都是自产的 snake_case 标识（`reason`、`team_id` …），不含竖线；
 * 真出现时要走的是「改值」而不是「在这里多转义一层」——因为多转义一层对朴素解析器
 * 同样没用（它照样在那个位置切开），只会让规范解析器多解一层。
 */

export interface CefSerializeOptions {
  deviceVersion?: string;
}

/** 单条事件 → 一行 CEF（不含换行符）。 */
export function auditEventToCef(event: AuditEvent, options: CefSerializeOptions = {}): string {
  const deviceVersion = options.deviceVersion ?? CEF_DEFAULT_DEVICE_VERSION;
  const reason = typeof event.detail?.["reason"] === "string" ? event.detail["reason"] : undefined;
  const severity = SEVERITY_BY_OUTCOME[event.outcome] ?? 5;

  const extension: string[] = [`rt=${new Date(event.at).getTime()}`];
  if (event.actor) extension.push(`suser=${escapeCefValue(event.actor)}`);
  if (event.target) extension.push(`externalId=${escapeCefValue(event.target)}`);
  if (event.traceId) extension.push(`cs1Label=traceId`, `cs1=${escapeCefValue(event.traceId)}`);
  extension.push(`outcome=${event.outcome}`);
  for (const [key, value] of Object.entries(event.detail ?? {})) {
    extension.push(`${escapeCefKey(key)}=${escapeCefValue(String(value))}`);
  }

  return [
    "CEF:0",
    escapeCefHeader(CEF_DEVICE_VENDOR),
    escapeCefHeader(CEF_DEVICE_PRODUCT),
    escapeCefHeader(deviceVersion),
    // 签名 ID 用事件类别（闭集），名称用 reason——这样 SIEM 里可以「按类别建规则、
    // 按 reason 区分具体动作」，而 reason 是每种生产者的自由取值（不是闭集）。
    escapeCefHeader(event.class),
    escapeCefHeader(reason ?? event.class),
    String(severity),
    extension.join(" "),
  ].join("|");
}

/** 多条事件 → 多行 CEF 文本；每条以 `\n` 结尾（与 JSONL 导出的约定一致）。 */
export function toCefLines(
  events: readonly AuditEvent[],
  options: CefSerializeOptions = {},
): string {
  if (events.length === 0) return "";
  return `${events.map((event) => auditEventToCef(event, options)).join("\n")}\n`;
}
