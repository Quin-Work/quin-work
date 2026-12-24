/**
 * Reasonix「定时任务」类目 provider：解析 state 根后委托给纯映射扫描。
 */
import type { ExternalImportCategoryProvider } from "./categoryRegistry.js";
import { resolveReasonixRoots } from "./reasonixPaths.js";
import { scanReasonixAutomations } from "./reasonixScheduleMapper.js";

export { scanReasonixAutomations } from "./reasonixScheduleMapper.js";

export const reasonixAutomationsProvider: ExternalImportCategoryProvider = {
  sourceId: "reasonix",
  category: "automations",
  async scan(context) {
    const { state } = await resolveReasonixRoots();
    return scanReasonixAutomations({ state, nowMs: context.nowMs });
  },
};
