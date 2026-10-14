import { z } from "zod";
import type { CommandAgentSource } from "./command-types.js";
import type { QuinProvider } from "./quin-task-types-core.js";

export const QUIN_AGENT_PROVIDER = "glm" satisfies QuinProvider;
export const QUIN_AGENT_PROVIDER_LABEL = "Quin Agent";
export const QUIN_COMMAND_AGENT_SOURCE = "quinAgent" satisfies CommandAgentSource;

/**
 * 解析持久化/relay 数据时的 provider 归一 schema：
 * 已移除的第三方 provider 历史值仅作为归一化输入保留，统一收敛为 glm；
 * 其它非法值保持拒绝，与收窄前的校验边界一致。
 */
export const legacyQuinProviderSchema = z
  .enum(["claude", "opencode", "gemini", "codex", "glm"])
  .transform((): typeof QUIN_AGENT_PROVIDER => QUIN_AGENT_PROVIDER);

export const QUIN_ENABLED_AGENT_PROVIDERS = [
  QUIN_AGENT_PROVIDER,
] as const satisfies readonly QuinProvider[];

export const QUIN_COMMAND_AGENT_SOURCES = [
  QUIN_COMMAND_AGENT_SOURCE,
] as const satisfies readonly CommandAgentSource[];

export function normalizeAgentProviderToQuinAgent(_provider?: QuinProvider | null): QuinProvider {
  return QUIN_AGENT_PROVIDER;
}

export function normalizeAgentProvidersToQuinAgent(
  _providers?: ReadonlyArray<QuinProvider> | null,
): QuinProvider[] {
  return [...QUIN_ENABLED_AGENT_PROVIDERS];
}

export function normalizeCommandAgentSourceToQuinAgent(
  _agentSource?: CommandAgentSource | null,
): CommandAgentSource {
  return QUIN_COMMAND_AGENT_SOURCE;
}

export function isQuinAgentProvider(
  provider: QuinProvider | null | undefined,
): provider is typeof QUIN_AGENT_PROVIDER {
  return provider === QUIN_AGENT_PROVIDER;
}
