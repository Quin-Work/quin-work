import { z } from "zod";
import type { CommandAgentSource } from "./command-types.js";
import type { LuanProvider } from "./luan-task-types-core.js";

export const LUAN_AGENT_PROVIDER = "glm" satisfies LuanProvider;
export const LUAN_AGENT_PROVIDER_LABEL = "Luan Agent";
export const LUAN_COMMAND_AGENT_SOURCE = "luanAgent" satisfies CommandAgentSource;

/**
 * 解析持久化/relay 数据时的 provider 归一 schema：
 * 已移除的第三方 provider 历史值仅作为归一化输入保留，统一收敛为 glm；
 * 其它非法值保持拒绝，与收窄前的校验边界一致。
 */
export const legacyLuanProviderSchema = z
  .enum(["claude", "opencode", "gemini", "codex", "glm"])
  .transform((): typeof LUAN_AGENT_PROVIDER => LUAN_AGENT_PROVIDER);

export const LUAN_ENABLED_AGENT_PROVIDERS = [
  LUAN_AGENT_PROVIDER,
] as const satisfies readonly LuanProvider[];

export const LUAN_COMMAND_AGENT_SOURCES = [
  LUAN_COMMAND_AGENT_SOURCE,
] as const satisfies readonly CommandAgentSource[];

export function normalizeAgentProviderToLuanAgent(_provider?: LuanProvider | null): LuanProvider {
  return LUAN_AGENT_PROVIDER;
}

export function normalizeAgentProvidersToLuanAgent(
  _providers?: ReadonlyArray<LuanProvider> | null,
): LuanProvider[] {
  return [...LUAN_ENABLED_AGENT_PROVIDERS];
}

export function normalizeCommandAgentSourceToLuanAgent(
  _agentSource?: CommandAgentSource | null,
): CommandAgentSource {
  return LUAN_COMMAND_AGENT_SOURCE;
}

export function isLuanAgentProvider(
  provider: LuanProvider | null | undefined,
): provider is typeof LUAN_AGENT_PROVIDER {
  return provider === LUAN_AGENT_PROVIDER;
}
