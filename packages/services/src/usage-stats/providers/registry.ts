import type { UsageBalanceAdapter } from "./types.js";

export function resolveUsageBalanceAdapter(
  ctx: { providerId: string; templateId?: string; baseUrl?: string },
  adapters: readonly UsageBalanceAdapter[],
): UsageBalanceAdapter | null {
  return adapters.find((adapter) => adapter.matches(ctx)) ?? null;
}
