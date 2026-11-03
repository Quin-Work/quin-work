/**
 * 用量统计的宿主 → 界面广播频道。
 *
 * 为什么放在 `@quin/shared`：发的人在宿主（services 的 DB 监听），收的人在界面
 * （`useTodayUsage`），两端必须按同一个字面量比对频道名；放在其中一边会让另一边反向依赖。
 * 与 `cuaBroadcastChannels.ts` 同一套约定。
 */

/**
 * 宿主 → 界面：agent 用量库刚发生过写入，界面可失效「今日」缓存并重取。
 *
 * 载荷为空对象：界面只需要一个「快照可能过期」的信号，具体数值仍由
 * `getAppUsageSnapshot` 重新查询，广播不携带统计结果（避免两套事实源）。
 */
export const USAGE_STATS_INVALIDATED_CHANNEL = "state:usage-stats-invalidated";
