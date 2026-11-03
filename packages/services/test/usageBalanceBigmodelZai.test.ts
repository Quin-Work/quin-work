import { describe, expect, it } from "vitest";
import { bigmodelZaiAdapter } from "../src/usage-stats/providers/adapters/bigmodelZai.js";

type FetchInit = { method?: "GET" | "POST"; headers: Record<string, string>; body?: string };

/** 套餐额度接口的典型成功响应。 */
const body = {
  success: true,
  data: {
    level: "pro",
    limits: [
      { type: "TOKENS_LIMIT", unit: 3, usage: 100, currentValue: 14, nextResetTime: 1_700_000_000_000 },
      { type: "TOKENS_LIMIT", unit: 6, usage: 100, currentValue: 1, nextResetTime: 1_700_100_000_000 },
      { type: "TIME_LIMIT", usage: 100, currentValue: 5 },
    ],
  },
};

/** 构造一个记录调用参数的 fetchJson mock，便于断言请求契约。 */
function recorder(payload: unknown) {
  const calls: Array<{ url: string; init: FetchInit }> = [];
  const fetchJson = async (url: string, init: FetchInit) => {
    calls.push({ url, init });
    return payload;
  };
  return { calls, fetchJson };
}

/** 构造一个直接抛错的 fetchJson mock，模拟传输层失败。 */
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

/** 以指定 limits 构造成功响应。 */
function withLimits(limits: unknown) {
  return { success: true, data: { limits } };
}

describe("bigmodelZaiAdapter", () => {
  it("映射 5 小时与周窗口", async () => {
    const out = await bigmodelZaiAdapter.query({
      providerId: "bigmodel",
      credential: { token: "k" },
      fetchJson: async () => body,
    });
    expect(out.kind).toBe("plan");
    expect(out.adapterId).toBe("bigmodel-zai");
    expect(out.windows).toEqual([
      { label: "5h", usedPct: 14, resetAt: 1_700_000_000_000 },
      { label: "week", usedPct: 1, resetAt: 1_700_100_000_000 },
    ]);
    expect(out.unavailableReason).toBeUndefined();
  });

  it("无套餐为 no_plan", async () => {
    const out = await bigmodelZaiAdapter.query({
      providerId: "bigmodel",
      credential: { token: "k" },
      fetchJson: async () => ({ success: false, msg: "no valid coding plan" }),
    });
    expect(out.unavailableReason).toBe("no_plan");
  });

  it("缺 data.limits 为 parse_error", async () => {
    const out = await bigmodelZaiAdapter.query({
      providerId: "bigmodel",
      credential: { token: "k" },
      fetchJson: async () => ({ success: true, data: {} }),
    });
    expect(out.unavailableReason).toBe("parse_error");
    expect(out.windows).toBeUndefined();
  });

  it("limits 中没有可识别的套餐窗口时为 parse_error", async () => {
    for (const limits of [[], [{ type: "TIME_LIMIT", usage: 100, currentValue: 5 }]]) {
      const out = await bigmodelZaiAdapter.query({
        providerId: "zai",
        credential: { token: "k" },
        fetchJson: recorder(withLimits(limits)).fetchJson,
      });
      expect(out.unavailableReason).toBe("parse_error");
      expect(out.windows).toBeUndefined();
    }
  });

  it("请求约定了 GET、Bearer 头与官方域名", async () => {
    const { calls, fetchJson } = recorder(body);
    await bigmodelZaiAdapter.query({ providerId: "zai", credential: { token: "tok" }, fetchJson });
    expect(calls).toHaveLength(1);
    expect(new URL(calls[0]!.url).hostname).toBe("zcode.z.ai");
    expect(calls[0]!.init.method).toBe("GET");
    expect(calls[0]!.init.headers.authorization).toBe("Bearer tok");
  });

  it("scheme: raw 时发送裸 Authorization（账号 OAuth 业务接口不带 Bearer）", async () => {
    const raw = recorder(body);
    await bigmodelZaiAdapter.query({
      providerId: "account:zai-individual-coding-plan",
      credential: { token: "oauth-token", scheme: "raw" },
      fetchJson: raw.fetchJson,
    });
    expect(raw.calls[0]!.init.headers.authorization).toBe("oauth-token");

    // 未声明 scheme 的调用方仍按 Bearer 组装，保持既有契约。
    const bearer = recorder(body);
    await bigmodelZaiAdapter.query({
      providerId: "zai",
      credential: { token: "api-key", scheme: "bearer" },
      fetchJson: bearer.fetchJson,
    });
    expect(bearer.calls[0]!.init.headers.authorization).toBe("Bearer api-key");
  });

  it("失败响应的 msg 不含 plan 时为 network", async () => {
    const out = await bigmodelZaiAdapter.query({
      providerId: "bigmodel",
      credential: { token: "k" },
      fetchJson: async () => ({ success: false, msg: "upstream unavailable" }),
    });
    expect(out.unavailableReason).toBe("network");
  });

  it("401/403 为 auth_failed，5xx 为 network", async () => {
    for (const [status, expected] of [
      [401, "auth_failed"],
      [403, "auth_failed"],
      [500, "network"],
    ] as const) {
      const out = await bigmodelZaiAdapter.query({
        providerId: "bigmodel",
        credential: { token: "k" },
        fetchJson: failingWithStatus(status),
      });
      expect(out.unavailableReason).toBe(expected);
    }
    const offline = await bigmodelZaiAdapter.query({
      providerId: "bigmodel",
      credential: { token: "k" },
      fetchJson: failing(),
    });
    expect(offline.unavailableReason).toBe("network");
  });

  it("usedPct 夹取到 0-100，金额非法时不写入", async () => {
    const out = await bigmodelZaiAdapter.query({
      providerId: "bigmodel",
      credential: { token: "k" },
      fetchJson: recorder(
        withLimits([
          { type: "TOKENS_LIMIT", unit: 3, usage: 100, currentValue: 250 },
          { type: "TOKENS_LIMIT", unit: 6, usage: 100, currentValue: -20 },
          { type: "TOKENS_LIMIT", unit: 3, usage: "", currentValue: 5 },
        ]),
      ).fetchJson,
    });
    expect(out.windows).toEqual([
      { label: "5h", usedPct: 100 },
      { label: "week", usedPct: 0 },
      { label: "5h" },
    ]);
  });

  it("usedPct 保留一位小数，去除浮点噪声", async () => {
    const out = await bigmodelZaiAdapter.query({
      providerId: "bigmodel",
      credential: { token: "k" },
      fetchJson: recorder(
        withLimits([
          { type: "TOKENS_LIMIT", unit: 3, usage: 3, currentValue: 1 },
          { type: "tokens_limit", unit: 6, usage: 7, currentValue: 1 },
        ]),
      ).fetchJson,
    });
    expect(out.windows).toEqual([
      { label: "5h", usedPct: 33.3 },
      { label: "week", usedPct: 14.3 },
    ]);
  });

  it("nextResetTime 非有限数时不写入 resetAt", async () => {
    const out = await bigmodelZaiAdapter.query({
      providerId: "bigmodel",
      credential: { token: "k" },
      fetchJson: recorder(
        withLimits([
          { type: "TOKENS_LIMIT", unit: 3, usage: 100, currentValue: 10, nextResetTime: null },
          { type: "TOKENS_LIMIT", unit: 6, usage: 100, currentValue: 10, nextResetTime: "soon" },
        ]),
      ).fetchJson,
    });
    expect(out.windows).toEqual([
      { label: "5h", usedPct: 10 },
      { label: "week", usedPct: 10 },
    ]);
  });

  it("account:* 只命中 zai/bigmodel 家族", () => {
    for (const providerId of [
      "account:zai-individual-coding-plan",
      "account:zai-team-coding-plan",
      "account:zai-start-plan",
      "account:bigmodel-individual-coding-plan",
      "account:bigmodel-team-coding-plan",
      "account:bigmodel-start-plan",
    ]) {
      expect(bigmodelZaiAdapter.matches({ providerId })).toBe(true);
    }
    for (const providerId of [
      "account:deepseek-individual-coding-plan",
      "account:openrouter",
      "account:zaiwei",
    ]) {
      expect(bigmodelZaiAdapter.matches({ providerId })).toBe(false);
    }
  });

  it("非 account 时按 baseUrl 主机名命中，自定义域名不命中", () => {
    expect(bigmodelZaiAdapter.matches({ providerId: "bigmodel", baseUrl: "https://open.bigmodel.cn" })).toBe(true);
    expect(
      bigmodelZaiAdapter.matches({ providerId: "zai", baseUrl: "https://api.z.ai/api/coding/paas/v4" }),
    ).toBe(true);
    expect(
      bigmodelZaiAdapter.matches({ providerId: "bigmodel", baseUrl: "https://bigmodel.example.com" }),
    ).toBe(false);
    expect(bigmodelZaiAdapter.matches({ providerId: "bigmodel" })).toBe(false);
    expect(bigmodelZaiAdapter.matches({ providerId: "bigmodel", baseUrl: "not a url" })).toBe(false);
  });

  it("nextResetTime 为秒级时间戳时归一化为毫秒", async () => {
    const out = await bigmodelZaiAdapter.query({
      providerId: "bigmodel",
      credential: { token: "k" },
      fetchJson: recorder(
        withLimits([
          { type: "TOKENS_LIMIT", unit: 3, usage: 100, currentValue: 10, nextResetTime: 1_700_000_000 },
        ]),
      ).fetchJson,
    });
    expect(out.windows).toEqual([{ label: "5h", usedPct: 10, resetAt: 1_700_000_000_000 }]);
  });

  it("CREDIT_LIMIT 与 TOKENS_LIMIT 等价，可映射为套餐窗口", async () => {
    const out = await bigmodelZaiAdapter.query({
      providerId: "zai",
      credential: { token: "k" },
      fetchJson: recorder(
        withLimits([
          { type: "CREDIT_LIMIT", unit: 3, usage: 100, currentValue: 40 },
          { type: "credit_limit", unit: 6, usage: 100, currentValue: 5 },
        ]),
      ).fetchJson,
    });
    expect(out.windows).toEqual([
      { label: "5h", usedPct: 40 },
      { label: "week", usedPct: 5 },
    ]);
  });

  it("percentage 优先作为已用比例，缺失时回退 currentValue/usage", async () => {
    const out = await bigmodelZaiAdapter.query({
      providerId: "bigmodel",
      credential: { token: "k" },
      fetchJson: recorder(
        withLimits([
          // percentage 已用 14，旧协议的 currentValue/usage 不应覆盖它。
          { type: "TOKENS_LIMIT", unit: 3, percentage: 14, usage: 100, currentValue: 50 },
          // 缺 percentage 时仍能从 currentValue/usage 算出。
          { type: "TOKENS_LIMIT", unit: 6, usage: 100, currentValue: 25 },
        ]),
      ).fetchJson,
    });
    expect(out.windows).toEqual([
      { label: "5h", usedPct: 14 },
      { label: "week", usedPct: 25 },
    ]);
  });

  it("业务信封 code 非 0/200：401/403 为 auth_failed，其余为 network", async () => {
    for (const [code, expected] of [
      [401, "auth_failed"],
      [403, "auth_failed"],
      [500, "network"],
    ] as const) {
      const out = await bigmodelZaiAdapter.query({
        providerId: "bigmodel",
        credential: { token: "k" },
        fetchJson: async () => ({ code, msg: "error" }),
      });
      expect(out.unavailableReason).toBe(expected);
    }
  });

  it("标准 API（按量付费）模板不命中，Coding Plan 模板仍命中", () => {
    // 标准 API 与 Coding Plan 共用 hostname，必须按模板 / providerId 排除。
    expect(
      bigmodelZaiAdapter.matches({
        providerId: "bigmodel",
        templateId: "bigmodel-standard-api",
        baseUrl: "https://open.bigmodel.cn",
      }),
    ).toBe(false);
    expect(
      bigmodelZaiAdapter.matches({
        providerId: "zai",
        templateId: "zai-standard-api",
        baseUrl: "https://api.z.ai/api/paas/v4",
      }),
    ).toBe(false);
    expect(
      bigmodelZaiAdapter.matches({ providerId: "bigmodel-standard-api", baseUrl: "https://open.bigmodel.cn" }),
    ).toBe(false);
    // Coding Plan 模板（zai-api / bigmodel-api）仍按 hostname 命中。
    expect(
      bigmodelZaiAdapter.matches({
        providerId: "zai",
        templateId: "zai-api",
        baseUrl: "https://api.z.ai/api/anthropic",
      }),
    ).toBe(true);
    expect(
      bigmodelZaiAdapter.matches({
        providerId: "bigmodel",
        templateId: "bigmodel-api",
        baseUrl: "https://open.bigmodel.cn/api/anthropic",
      }),
    ).toBe(true);
  });

  it("声明凭据模式为 account-oauth", () => {
    expect(bigmodelZaiAdapter.id).toBe("bigmodel-zai");
    expect(bigmodelZaiAdapter.credential).toBe("account-oauth");
  });
});
