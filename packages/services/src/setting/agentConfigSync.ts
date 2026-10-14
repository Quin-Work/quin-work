import type { AppSettings } from "@quin/shared";
import { syncPersonaToAgentConfig } from "./personaSync.js";

/**
 * 设置 → agent 配置的搬运（把"哪些字段需要跨文件同步"收在一处）。
 *
 * 为什么单独成模块：这段逻辑本来长在 `settingService` 的写事务里，而它每次加一个
 * 需要搬运的设置项就长出五行——`settingService.ts` 因此顶到 400 行上限（仓库硬约束）。
 * 抽出后，"设置与 agent 配置是两个文件、必须显式搬运"这件事只有一个地方要读。
 *
 * 三条不能改的约定：
 * 1. **只在补丁真的带了该字段时才搬运**：否则每次改个无关开关都要多写一个文件；
 * 2. **共用同一次读改写**：对同一份 config.json 开两个写者会互相覆盖；
 * 3. `undefined` 在同步侧表示"不动这一项"，所以这里必须显式区分"没带这个键"与"带了空值"。
 */

/** 需要跨文件搬运到 agent 配置的设置项。 */
export interface AgentConfigSyncPlan {
  readonly outputStyleRef: AppSettings["outputStyleRef"] | null | undefined;
  readonly persona: AppSettings["persona"];
  readonly sandboxOsEnabled: boolean | undefined;
  readonly sandboxPresets: readonly string[] | undefined;
  readonly usageBudget: AppSettings["usageBudget"];
  readonly usageRouting: AppSettings["usageRouting"];
  readonly imageSafety: AppSettings["imageSafety"];
}

/**
 * 由补丁实际触及的键构造搬运计划。
 *
 * `touched` 用 `Object.hasOwn(patch, key)` 判断而不是看值是否为空：用户把某项**清空**
 * 也是一次真实变更（例如把预算删掉），必须搬运；只有"这次补丁压根没提这个键"才跳过。
 */
export function planAgentConfigSync(
  patch: Partial<AppSettings>,
  merged: AppSettings,
): AgentConfigSyncPlan {
  const touchesPersona = Object.hasOwn(patch, "persona");
  const touchesOutputStyleRef = Object.hasOwn(patch, "outputStyleRef");
  const touchesUsageBudget = Object.hasOwn(patch, "usageBudget");
  const touchesUsageRouting = Object.hasOwn(patch, "usageRouting");
  const touchesImageSafety = Object.hasOwn(patch, "imageSafety");
  const touchesSandbox = Object.hasOwn(patch, "sandbox");
  return {
    outputStyleRef: touchesOutputStyleRef ? (merged.outputStyleRef ?? null) : undefined,
    persona: touchesPersona ? merged.persona : undefined,
    // 沙箱档位只收紧不放松，所以"用户清空"也有意义：写一行显式的 presets（见同步侧注释）。
    sandboxOsEnabled: touchesSandbox ? (merged.sandbox?.osEnabled ?? false) : undefined,
    sandboxPresets: touchesSandbox ? (merged.sandbox?.presets ?? []) : undefined,
    usageBudget: touchesUsageBudget ? merged.usageBudget : undefined,
    usageRouting: touchesUsageRouting ? merged.usageRouting : undefined,
    imageSafety: touchesImageSafety ? merged.imageSafety : undefined,
  };
}

/** 计划里是否有任何一项需要搬运；全空时省掉一次文件读改写。 */
export function agentConfigSyncPlanIsEmpty(plan: AgentConfigSyncPlan): boolean {
  return (
    plan.persona === undefined &&
    plan.outputStyleRef === undefined &&
    plan.usageBudget === undefined &&
    plan.usageRouting === undefined &&
    plan.imageSafety === undefined &&
    plan.sandboxOsEnabled === undefined &&
    plan.sandboxPresets === undefined
  );
}

/** 执行搬运：计划为空则什么都不做（跳过整次文件写）。 */
export async function runAgentConfigSync(
  plan: AgentConfigSyncPlan,
  homeDir?: string,
): Promise<void> {
  if (agentConfigSyncPlanIsEmpty(plan)) return;
  await syncPersonaToAgentConfig(plan.persona, {
    outputStyleRef: plan.outputStyleRef,
    usageBudget: plan.usageBudget,
    usageRouting: plan.usageRouting,
    imageSafety: plan.imageSafety,
    sandboxOsEnabled: plan.sandboxOsEnabled,
    sandboxPresets: plan.sandboxPresets,
    ...(homeDir === undefined ? {} : { homeDir }),
  });
}
