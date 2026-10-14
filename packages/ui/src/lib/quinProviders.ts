import {
  QUIN_AGENT_PROVIDER,
  QUIN_AGENT_PROVIDER_LABEL,
  type QuinProvider,
} from "@quin/shared";

export const QUIN_AGENT_PROVIDERS: QuinProvider[] = [QUIN_AGENT_PROVIDER];

export const QUIN_AGENT_PROVIDER_LABELS: Record<QuinProvider, string> = {
  glm: QUIN_AGENT_PROVIDER_LABEL,
};

export function supportsQuinSessionFork(provider: QuinProvider): boolean {
  void provider;
  // 功能开关：fork 入口恢复对所有 Quin Work provider 开放；实际可操作性仍由 task 状态、
  // assistant 目标和运行中保护 guard 控制，避免把 active/failed 分支暴露为可 fork。
  return true;
}

export function shouldHideQuinSessionForkAction(provider: QuinProvider): boolean {
  return !supportsQuinSessionFork(provider);
}
