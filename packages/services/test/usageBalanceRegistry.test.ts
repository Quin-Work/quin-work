import { describe, expect, it } from "vitest";
import { resolveUsageBalanceAdapter } from "../src/usage-stats/providers/registry.js";
import type { UsageBalanceAdapter } from "../src/usage-stats/providers/types.js";

const fake: UsageBalanceAdapter = {
  id: "fake",
  label: "Fake",
  credential: "reuse-api-key",
  matches: ({ baseUrl }) => baseUrl === "https://api.deepseek.com",
  query: async () => ({
    providerId: "p",
    adapterId: "fake",
    kind: "balance",
    balance: { amount: 1, currency: "CNY" },
    fetchedAt: 0,
  }),
};

const always: UsageBalanceAdapter = {
  id: "always",
  label: "Always",
  credential: "reuse-api-key",
  matches: () => true,
  query: async () => ({
    providerId: "p",
    adapterId: "always",
    kind: "balance",
    balance: { amount: 1, currency: "CNY" },
    fetchedAt: 0,
  }),
};

describe("resolveUsageBalanceAdapter", () => {
  it("按 baseUrl 命中", () => {
    expect(resolveUsageBalanceAdapter({ providerId: "deepseek", baseUrl: "https://api.deepseek.com" }, [fake])?.id).toBe("fake");
  });
  it("未命中返回 null", () => {
    expect(resolveUsageBalanceAdapter({ providerId: "x", baseUrl: "https://example.com" }, [fake])).toBeNull();
  });
  it("registry 不再按 account: 短路：matches 接受 account 的适配器会被返回", () => {
    // 适配器自行放行 account:* —— registry 不再拦截，应原样返回该适配器。
    const accountAware: UsageBalanceAdapter = {
      ...always,
      id: "account-aware",
      matches: ({ providerId }) => providerId.startsWith("account:zai-"),
    };
    expect(resolveUsageBalanceAdapter({ providerId: "account:zai-start-plan" }, [accountAware])?.id).toBe("account-aware");
    // 对照：同一适配器面对不接受的 account 仍返回 null，说明拒绝职责在 matches。
    expect(resolveUsageBalanceAdapter({ providerId: "account:other-plan" }, [accountAware])).toBeNull();
  });
  it("多个适配器都匹配时按注册顺序返回第一个", () => {
    const second: UsageBalanceAdapter = { ...always, id: "second" };
    expect(resolveUsageBalanceAdapter({ providerId: "deepseek" }, [always, second])?.id).toBe("always");
    expect(resolveUsageBalanceAdapter({ providerId: "deepseek" }, [second, always])?.id).toBe("second");
  });
});
