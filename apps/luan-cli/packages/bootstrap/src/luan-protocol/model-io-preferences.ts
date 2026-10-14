import { luanWorkspaceUpdateModelIoPreferencesParamsSchema } from "@luan/shared";
import { parseParams, type LuanProtocolAgentServerContext } from "./server-types.js";

/**
 * ModelIO 写盘策略是 App 全局偏好，但每个 resident session 持有独立 adapter。
 * 因此协议层同时缓存偏好供未来 session 继承，并立即更新已有 session，避免新旧任务行为分裂。
 */
export async function updateModelIoPreferences(
  context: LuanProtocolAgentServerContext,
  rawParams: unknown,
) {
  const params = parseParams(luanWorkspaceUpdateModelIoPreferencesParamsSchema, rawParams);
  const persistEnabled =
    params.preferences.persistEnabled ?? params.preferences.fullRetentionEnabled;
  const fullRetentionEnabled = params.preferences.fullRetentionEnabled;
  context.appRuntimePreferences.modelIoPersistEnabled = persistEnabled;
  context.appRuntimePreferences.modelIoFullRetentionEnabled = fullRetentionEnabled;

  let updatedSessionCount = 0;
  for (const record of context.sessions.values()) {
    if (record.app.setModelIoPersistEnabled) {
      record.app.setModelIoPersistEnabled(persistEnabled);
      updatedSessionCount += 1;
    } else {
      continue;
    }
    // 总开关关掉时 full 无意义，但**照样同步**：用户可能先关总开关再关 full，
    // 不同步会让再次打开总开关时突然变成全量保留。
    record.app.setModelIoFullRetentionEnabled?.(fullRetentionEnabled);
  }

  return {
    workspace: params.workspace,
    persistEnabled,
    fullRetentionEnabled,
    updatedSessionCount,
  };
}
