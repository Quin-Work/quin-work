import { describe, expect, it } from "vitest";
import { deepseekAdapter } from "../src/usage-stats/providers/adapters/deepseek.js";
import { openrouterAdapter } from "../src/usage-stats/providers/adapters/openrouter.js";

type FetchInit = { method?: "GET" | "POST"; headers: Record<string, string>; body?: string };

/** 构造一个记录调用参数的 fetchJson mock，便于断言请求契约。 */
function recorder(body: unknown) {
  const calls: Array<{ url: string; init: FetchInit }> = [];
  const fetchJson = async (url: string, init: FetchInit) => {
    calls.push({ url, init });
    return body;
  };
  return { calls, fetchJson };
}

/** 构造一个直接抛错的 fetchJson mock，模拟网络异常。 */
function failing() {
  return async (): Promise<unknown> => {
    throw new Error("network down");
  };
}

/** 构造一个带 HTTP 状态码的失败 mock，模拟 fetchJson 收到非 2xx 响应。 */
function failingWithStatus(status: number) {
  return async (): Promise<unknown> => {
    throw Object.assign(new Error(`HTTP ${status}`), { status });
  };
}

describe("deepseekAdapter", () => {
  it("取最大币种余额", async () => {
    const { calls, fetchJson } = recorder({
      is_available: true,
      balance_infos: [
        { currency: "USD", total_balance: "1.50", granted_balance: "0.00", topped_up_balance: "1.50" },
        { currency: "CNY", total_balance: "42.18", granted_balance: "0.00", topped_up_balance: "42.18" },
      ],
    });
    const out = await deepseekAdapter.query({
      providerId: "deepseek",
      credential: { token: "k" },
      fetchJson,
    });
    expect(out.balance).toEqual({ amount: 42.18, currency: "CNY" });
    expect(out.kind).toBe("balance");
    expect(out.adapterId).toBe("deepseek");
    expect(calls[0]?.url).toBe("https://api.deepseek.com/user/balance");
    expect(calls[0]?.init.method).toBe("GET");
    expect(calls[0]?.init.headers.authorization).toBe("Bearer k");
  });

  it("无可用余额时按合法零值", async () => {
    const out = await deepseekAdapter.query({
      providerId: "deepseek",
      credential: { token: "k" },
      fetchJson: recorder({ is_available: false, balance_infos: [] }).fetchJson,
    });
    expect(out.balance).toEqual({ amount: 0, currency: "CNY" });
    expect(out.unavailableReason).toBeUndefined();
  });

  it("形状不符为 parse_error", async () => {
    const out = await deepseekAdapter.query({
      providerId: "deepseek",
      credential: { token: "k" },
      fetchJson: recorder({}).fetchJson,
    });
    expect(out.unavailableReason).toBe("parse_error");
    expect(out.balance).toBeUndefined();
  });

  it("网络异常为 network", async () => {
    const out = await deepseekAdapter.query({
      providerId: "deepseek",
      credential: { token: "k" },
      fetchJson: failing(),
    });
    expect(out.unavailableReason).toBe("network");
    expect(out.balance).toBeUndefined();
  });

  it("金额为空字符串时不当 0，为 parse_error", async () => {
    const out = await deepseekAdapter.query({
      providerId: "deepseek",
      credential: { token: "k" },
      fetchJson: recorder({
        is_available: true,
        balance_infos: [{ currency: "CNY", total_balance: "" }],
      }).fetchJson,
    });
    expect(out.unavailableReason).toBe("parse_error");
    expect(out.balance).toBeUndefined();
  });

  it('"0.00" 是合法零余额，不应标记异常', async () => {
    const out = await deepseekAdapter.query({
      providerId: "deepseek",
      credential: { token: "k" },
      fetchJson: recorder({
        is_available: true,
        balance_infos: [{ currency: "CNY", total_balance: "0.00" }],
      }).fetchJson,
    });
    expect(out.balance).toEqual({ amount: 0, currency: "CNY" });
    expect(out.unavailableReason).toBeUndefined();
  });

  it("is_available 为 true 但列表为空时为 parse_error", async () => {
    const out = await deepseekAdapter.query({
      providerId: "deepseek",
      credential: { token: "k" },
      fetchJson: recorder({ is_available: true, balance_infos: [] }).fetchJson,
    });
    expect(out.unavailableReason).toBe("parse_error");
    expect(out.balance).toBeUndefined();
  });

  it("401/403 为 auth_failed", async () => {
    for (const status of [401, 403]) {
      const out = await deepseekAdapter.query({
        providerId: "deepseek",
        credential: { token: "k" },
        fetchJson: failingWithStatus(status),
      });
      expect(out.unavailableReason).toBe("auth_failed");
      expect(out.balance).toBeUndefined();
    }
  });

  it("5xx 仍为 network", async () => {
    const out = await deepseekAdapter.query({
      providerId: "deepseek",
      credential: { token: "k" },
      fetchJson: failingWithStatus(500),
    });
    expect(out.unavailableReason).toBe("network");
  });
});

describe("openrouterAdapter", () => {
  it("剩余 = credits - usage", async () => {
    const { calls, fetchJson } = recorder({ data: { total_credits: 50, total_usage: 12.5 } });
    const out = await openrouterAdapter.query({
      providerId: "openrouter",
      credential: { token: "mgmt" },
      fetchJson,
    });
    expect(out.balance).toEqual({ amount: 37.5, currency: "USD" });
    expect(calls[0]?.url).toBe("https://openrouter.ai/api/v1/credits");
    expect(calls[0]?.init.method).toBe("GET");
    expect(calls[0]?.init.headers.authorization).toBe("Bearer mgmt");
  });

  it("缺字段为 parse_error，不当 0", async () => {
    const out = await openrouterAdapter.query({
      providerId: "openrouter",
      credential: { token: "mgmt" },
      fetchJson: recorder({ data: { total_credits: 50 } }).fetchJson,
    });
    expect(out.unavailableReason).toBe("parse_error");
    expect(out.balance).toBeUndefined();
  });

  it("网络异常为 network", async () => {
    const out = await openrouterAdapter.query({
      providerId: "openrouter",
      credential: { token: "mgmt" },
      fetchJson: failing(),
    });
    expect(out.unavailableReason).toBe("network");
  });

  it("total_usage 为 null 时为 parse_error", async () => {
    const out = await openrouterAdapter.query({
      providerId: "openrouter",
      credential: { token: "mgmt" },
      fetchJson: recorder({ data: { total_credits: 50, total_usage: null } }).fetchJson,
    });
    expect(out.unavailableReason).toBe("parse_error");
    expect(out.balance).toBeUndefined();
  });

  it("total_credits 为空字符串时为 parse_error", async () => {
    const out = await openrouterAdapter.query({
      providerId: "openrouter",
      credential: { token: "mgmt" },
      fetchJson: recorder({ data: { total_credits: "", total_usage: 1 } }).fetchJson,
    });
    expect(out.unavailableReason).toBe("parse_error");
    expect(out.balance).toBeUndefined();
  });

  it("负余额保留负数，不夹取为 0", async () => {
    const out = await openrouterAdapter.query({
      providerId: "openrouter",
      credential: { token: "mgmt" },
      fetchJson: recorder({ data: { total_credits: 10, total_usage: 15 } }).fetchJson,
    });
    expect(out.balance).toEqual({ amount: -5, currency: "USD" });
    expect(out.unavailableReason).toBeUndefined();
  });

  it("401/403 为 auth_failed", async () => {
    for (const status of [401, 403]) {
      const out = await openrouterAdapter.query({
        providerId: "openrouter",
        credential: { token: "mgmt" },
        fetchJson: failingWithStatus(status),
      });
      expect(out.unavailableReason).toBe("auth_failed");
      expect(out.balance).toBeUndefined();
    }
  });

  it("5xx 仍为 network", async () => {
    const out = await openrouterAdapter.query({
      providerId: "openrouter",
      credential: { token: "mgmt" },
      fetchJson: failingWithStatus(500),
    });
    expect(out.unavailableReason).toBe("network");
  });
});

describe("adapters 的匹配规则", () => {
  it("DeepSeek 按 baseUrl 主机名命中，account:* 与自定义域名不命中", () => {
    expect(deepseekAdapter.matches({ providerId: "deepseek", baseUrl: "https://api.deepseek.com" })).toBe(true);
    expect(deepseekAdapter.matches({ providerId: "deepseek", baseUrl: "https://api.deepseek.com/v1" })).toBe(true);
    expect(deepseekAdapter.matches({ providerId: "account:bigmodel-individual-coding-plan", baseUrl: "https://api.deepseek.com" })).toBe(false);
    expect(deepseekAdapter.matches({ providerId: "deepseek", baseUrl: "https://deepseek.example.com" })).toBe(false);
    expect(deepseekAdapter.matches({ providerId: "deepseek" })).toBe(false);
  });

  it("OpenRouter 按 baseUrl 主机名命中，account:* 与自定义域名不命中", () => {
    expect(openrouterAdapter.matches({ providerId: "openrouter", baseUrl: "https://openrouter.ai" })).toBe(true);
    expect(openrouterAdapter.matches({ providerId: "openrouter", baseUrl: "https://openrouter.ai/api/v1" })).toBe(true);
    expect(openrouterAdapter.matches({ providerId: "account:bigmodel-individual-coding-plan", baseUrl: "https://openrouter.ai" })).toBe(false);
    expect(openrouterAdapter.matches({ providerId: "openrouter", baseUrl: "https://openrouter.example.com" })).toBe(false);
    expect(openrouterAdapter.matches({ providerId: "openrouter", baseUrl: "not a url" })).toBe(false);
  });

  it("声明的凭据模式", () => {
    expect(deepseekAdapter.credential).toBe("reuse-api-key");
    expect(openrouterAdapter.credential).toBe("dedicated");
    expect(openrouterAdapter.credentialFields).toEqual(["apiKey"]);
  });
});
