import { AppUsagePanel } from "@/settings/usage-stats/AppUsagePanel.js";

/**
 * 设置页「使用统计」分节。
 *
 * 只渲染纯用量统计（token / 请求 / 会话 / 热力图 / 模型趋势与占比）。
 * 成本金额、预算告警、路由策略、沙箱档位与编程套餐额度都已被移除：
 * 这一页只回答"用了多少"，不再承担计费、限额与套餐的入口。
 */
export function UsageStatsSection() {
  return <AppUsagePanel />;
}
