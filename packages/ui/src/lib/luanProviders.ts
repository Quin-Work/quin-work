import {
  LUAN_AGENT_PROVIDER,
  LUAN_AGENT_PROVIDER_LABEL,
  type LuanProvider,
} from "@luan/shared";

export const LUAN_AGENT_PROVIDERS: LuanProvider[] = [LUAN_AGENT_PROVIDER];

export const LUAN_AGENT_PROVIDER_LABELS: Record<LuanProvider, string> = {
  glm: LUAN_AGENT_PROVIDER_LABEL,
};

export function supportsLuanSessionFork(provider: LuanProvider): boolean {
  void provider;
  // 功能开关：fork 入口恢复对所有 Luan Work provider 开放；实际可操作性仍由 task 状态、
  // assistant 目标和运行中保护 guard 控制，避免把 active/failed 分支暴露为可 fork。
  return true;
}

export function shouldHideLuanSessionForkAction(provider: LuanProvider): boolean {
  return !supportsLuanSessionFork(provider);
}
