import {
  normalizeAgentProviderToQuinAgent,
  QUIN_AGENT_PROVIDER,
  type QuinProvider,
} from "@quin/shared";
import { QUIN_AGENT_PROVIDERS } from "./quinProviders.js";

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const LAST_SELECTED_AGENT_PROVIDER_STORAGE_KEY = "quin-last-agent-provider";

function getBrowserStorage(): StorageLike | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function isAgentProvider(value: unknown): value is QuinProvider {
  return typeof value === "string" && QUIN_AGENT_PROVIDERS.includes(value as QuinProvider);
}

export function readLastSelectedAgentProvider(storage: StorageLike | null = getBrowserStorage()): QuinProvider | null {
  const rawValue = storage?.getItem(LAST_SELECTED_AGENT_PROVIDER_STORAGE_KEY);
  if (!isAgentProvider(rawValue)) {
    return QUIN_AGENT_PROVIDER;
  }

  // Bugfix: 单 Quin Work Agent 迁移后，旧本地存储里已移除的第三方 provider 值不能再参与首屏预热。
  // 否则 UI 会短暂以旧 provider 作为事实源发起 prepare/create，和 agent server 的 glm 状态产生竞态。
  return normalizeAgentProviderToQuinAgent(rawValue);
}

export function persistLastSelectedAgentProvider(
  provider: QuinProvider,
  storage: StorageLike | null = getBrowserStorage(),
) {
  // Bugfix: 迁移到单 Quin Work Agent 后，旧本地存储里可能还保存已移除的第三方 provider。
  // 如果继续照读，草稿预热和首发 createTask 会在 UI 层短暂走错 provider。这里统一收敛到 glm。
  storage?.setItem(
    LAST_SELECTED_AGENT_PROVIDER_STORAGE_KEY,
    normalizeAgentProviderToQuinAgent(provider),
  );
}
