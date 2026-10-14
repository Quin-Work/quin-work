import type { NetworkActivityEntry } from "@luan/shared";

/**
 * 出网记录的**展示聚合**（PRD-Luan-Work.md FR-3.9 设置页那一层）。
 *
 * 为什么按 host 聚合而不是原样列出 200 条：用户的问题是"这台机器在跟谁说话"，
 * 答案的粒度是**目标**而不是**请求**——同一个 host 连着发 30 次是"一个目标"，
 * 平铺 30 行只会让"还有一个陌生域名"淹没在里面。
 *
 * 纯函数：取数（Host → 渲染层）、渲染、清理各自在别处，这里只决定"怎么读这份记录"。
 */

export interface NetworkActivityHostRow {
  host: string;
  /** 该 host 的请求条数。 */
  count: number;
  /** 其中被策略拦下的条数（>0 时界面要能一眼看出来）。 */
  blockedCount: number;
  /** 最近一次的时间（用于排序与展示）。 */
  lastAtMs: number;
  /** 最近一次的判定原因——"为什么被拦"就靠它。 */
  lastReason: NetworkActivityEntry["reason"];
}

export interface NetworkActivitySummary {
  total: number;
  blockedCount: number;
  /** 按最近一次时间倒序；同刻按 host 名稳定排序。 */
  hosts: readonly NetworkActivityHostRow[];
}

export function summarizeNetworkActivity(
  entries: readonly NetworkActivityEntry[],
): NetworkActivitySummary {
  const byHost = new Map<string, NetworkActivityHostRow>();
  let blockedCount = 0;

  for (const entry of entries) {
    const blocked = entry.decision === "blocked";
    if (blocked) {
      blockedCount += 1;
    }
    const existing = byHost.get(entry.host);
    if (!existing) {
      byHost.set(entry.host, {
        blockedCount: blocked ? 1 : 0,
        count: 1,
        host: entry.host,
        lastAtMs: entry.atMs,
        lastReason: entry.reason,
      });
      continue;
    }
    existing.count += 1;
    if (blocked) {
      existing.blockedCount += 1;
    }
    // 记录本身是最新在前，正常读第一条即最近；这里仍按时间比较，
    // 免得将来某处换了顺序就静默显示错的"最近一次"。
    if (entry.atMs > existing.lastAtMs) {
      existing.lastAtMs = entry.atMs;
      existing.lastReason = entry.reason;
    }
  }

  return {
    blockedCount,
    hosts: [...byHost.values()].sort(
      (a, b) => b.lastAtMs - a.lastAtMs || a.host.localeCompare(b.host),
    ),
    total: entries.length,
  };
}
