import { describe, expect, it } from "vitest";
import { USAGE_BALANCE_ADAPTERS } from "@quin/shared";
import { BUILTIN_ADAPTERS } from "../src/usage-stats/providers/builtins.js";
import { minimaxAdapter } from "../src/usage-stats/providers/adapters/minimax.js";
import { moonshotKimiAdapter } from "../src/usage-stats/providers/adapters/moonshotKimi.js";
import { opencodeGoAdapter } from "../src/usage-stats/providers/adapters/opencodeGo.js";
import { xiaomiMimoAdapter, composeMimoCookie } from "../src/usage-stats/providers/adapters/xiaomiMimo.js";

type FetchInit = { method?: "GET" | "POST"; headers: Record<string, string>; body?: string };
type FetchJson = (url: string, init: FetchInit) => Promise<unknown>;

/** 记录调用参数的 fetchJson mock。 */
function recorder(payload: unknown) {
  const calls: Array<{ url: string; init: FetchInit }> = [];
  const fetchJson: FetchJson = async (url, init) => {
    calls.push({ url, init });
    return payload;
  };
  return { calls, fetchJson };
}

/** 按顺序返回多个 payload 的 fetchJson mock（多端点适配器用）。 */
function sequence(payloads: readonly unknown[]) {
  const calls: Array<{ url: string; init: FetchInit }> = [];
  const fetchJson: FetchJson = async (url, init) => {
    calls.push({ url, init });
    return payloads[Math.min(calls.length - 1, payloads.length - 1)];
  };
  return { calls, fetchJson };
}

/** 带 HTTP 状态码的失败 mock。 */
function failingWithStatus(status: number): FetchJson {
  return async () => {
    throw Object.assign(new Error(`HTTP ${status}`), { status });
  };
}

describe("moonshotKimiAdapter", () => {
  it("解析订阅的 5 小时与周窗口", async () => {
    const { calls, fetchJson } = recorder({
      limits: [{ detail: { limit: 100, remaining: 25, resetTime: "2026-10-30T12:00:00Z" } }],
      usage: { limit: 1000, remaining: 900, resetTime: "2026-11-05T00:00:00Z" },
    });
    const out = await moonshotKimiAdapter.query({
      providerId: "moonshot-kimi",
      credential: { token: "sk-kimi" },
      fetchJson,
    });
    expect(out.kind).toBe("plan");
    expect(out.adapterId).toBe("moonshot-kimi");
    expect(out.windows).toEqual([
      { label: "5h", usedPct: 75, resetAt: Date.parse("2026-10-30T12:00:00Z") },
      { label: "week", usedPct: 10, resetAt: Date.parse("2026-11-05T00:00:00Z") },
    ]);
    expect(calls[0]?.url).toBe("https://api.kimi.com/coding/v1/usages");
    expect(calls[0]?.init.headers.authorization).toBe("Bearer sk-kimi");
    expect(calls[0]?.init.headers["user-agent"]).toBe("KimiCLI/1.6");
  });

  it("订阅 401 时回落 moonshot 按量余额（分 → 元）", async () => {
    const calls: Array<{ url: string; init: FetchInit }> = [];
    let callCount = 0;
    const fetchJson: FetchJson = async (url, init) => {
      calls.push({ url, init });
      callCount += 1;
      // 首个订阅端点鉴权失败即停止订阅重试，直接回落 PAYG。
      if (callCount === 1) throw Object.assign(new Error("401"), { status: 401 });
      return { data: { available_balance: 4200 } };
    };
    const out = await moonshotKimiAdapter.query({
      providerId: "moonshot-kimi",
      credential: { token: "sk-kimi" },
      fetchJson,
    });
    expect(out.kind).toBe("balance");
    expect(out.balance).toEqual({ amount: 42, currency: "CNY" });
    expect(calls).toHaveLength(2);
    expect(calls[1]?.url).toBe("https://api.moonshot.cn/v1/users/me/balance");
  });

  it("订阅与余额都鉴权失败 → auth_failed", async () => {
    const out = await moonshotKimiAdapter.query({
      providerId: "moonshot-kimi",
      credential: { token: "sk-kimi" },
      fetchJson: failingWithStatus(401),
    });
    expect(out.unavailableReason).toBe("auth_failed");
    expect(out.windows).toBeUndefined();
  });

  it("订阅响应无可用窗口且余额形状不符 → parse_error", async () => {
    const out = await moonshotKimiAdapter.query({
      providerId: "moonshot-kimi",
      credential: { token: "sk-kimi" },
      fetchJson: recorder({ limits: [], usage: null }).fetchJson,
    });
    expect(out.unavailableReason).toBe("parse_error");
  });
});

describe("minimaxAdapter", () => {
  it("把剩余百分比换算成已用窗口", async () => {
    const { calls, fetchJson } = recorder({
      base_resp: { status_code: 0 },
      model_remains: [
        {
          model_name: "general",
          current_interval_remaining_percent: 40,
          end_time: "2026-10-30T10:00:00Z",
          current_weekly_status: 1,
          current_weekly_remaining_percent: 80,
          weekly_end_time: "2026-11-06T00:00:00Z",
        },
      ],
    });
    const out = await minimaxAdapter.query({
      providerId: "minimax",
      credential: { token: "mm-key" },
      fetchJson,
    });
    expect(out.kind).toBe("plan");
    expect(out.windows).toEqual([
      { label: "5h", usedPct: 60, resetAt: Date.parse("2026-10-30T10:00:00Z") },
      { label: "week", usedPct: 20, resetAt: Date.parse("2026-11-06T00:00:00Z") },
    ]);
    expect(calls[0]?.url).toBe("https://api.minimaxi.com/v1/api/openplatform/coding_plan/remains");
    expect(calls[0]?.init.headers.authorization).toBe("Bearer mm-key");
  });

  it("业务信封 401 → auth_failed", async () => {
    const out = await minimaxAdapter.query({
      providerId: "minimax",
      credential: { token: "mm-key" },
      fetchJson: recorder({ base_resp: { status_code: 401 } }).fetchJson,
    });
    expect(out.unavailableReason).toBe("auth_failed");
  });

  it("没有可识别行 → parse_error", async () => {
    const out = await minimaxAdapter.query({
      providerId: "minimax",
      credential: { token: "mm-key" },
      fetchJson: recorder({ base_resp: { status_code: 0 }, model_remains: [] }).fetchJson,
    });
    expect(out.unavailableReason).toBe("parse_error");
  });

  it("主端点非鉴权瞬时失败时回落旧端点", async () => {
    let count = 0;
    const fetchJson: FetchJson = async () => {
      count += 1;
      if (count === 1) throw Object.assign(new Error("404"), { status: 404 });
      return { model_remains: [{ model_name: "general", current_interval_remaining_percent: 50 }] };
    };
    const out = await minimaxAdapter.query({
      providerId: "minimax",
      credential: { token: "mm-key" },
      fetchJson,
    });
    expect(out.windows).toEqual([{ label: "5h", usedPct: 50 }]);
    expect(count).toBe(2);
  });

  it("主端点 429 / 5xx 不重试旧端点", async () => {
    for (const status of [429, 500]) {
      let count = 0;
      const fetchJson: FetchJson = async () => {
        count += 1;
        throw Object.assign(new Error(String(status)), { status });
      };
      const out = await minimaxAdapter.query({
        providerId: "minimax",
        credential: { token: "mm-key" },
        fetchJson,
      });
      expect(out.unavailableReason).toBe("network");
      expect(count).toBe(1);
    }
  });
});

describe("xiaomiMimoAdapter", () => {
  const credential = {
    token: "session=abc",
    extras: { userId: "u1", serviceToken: "t1" },
  };

  it("解析月度窗口、周期截止与余额", async () => {
    const { calls, fetchJson } = sequence([
      { data: { monthUsage: { items: [{ name: "month_total_token", used: 40, limit: 100 }] } } },
      { data: { currentPeriodEnd: "2026-11-01 00:00" } },
      { data: { balance: "CNY 12.50", currency: "CNY" } },
    ]);
    const out = await xiaomiMimoAdapter.query({
      providerId: "xiaomi-mimo",
      credential,
      fetchJson,
    });
    expect(out.kind).toBe("plan");
    expect(out.windows).toEqual([
      { label: "monthly", usedPct: 40, resetAt: Date.parse("2026-11-01T00:00:00+08:00") },
    ]);
    expect(out.balance).toEqual({ amount: 12.5, currency: "CNY" });
    expect(calls).toHaveLength(3);
    expect(calls[0]?.url).toBe("https://platform.xiaomimimo.com/api/v1/tokenPlan/usage");
    expect(calls[0]?.init.headers.cookie).toBe("session=abc; userId=u1; serviceToken=t1");
  });

  it("缺 userId → auth_failed 且不发起网络请求", async () => {
    let called = false;
    const fetchJson: FetchJson = async () => {
      called = true;
      return {};
    };
    const out = await xiaomiMimoAdapter.query({
      providerId: "xiaomi-mimo",
      credential: { token: "session=abc", extras: { serviceToken: "t1" } },
      fetchJson,
    });
    expect(out.unavailableReason).toBe("auth_failed");
    expect(called).toBe(false);
  });

  it("既无窗口又无余额 → parse_error", async () => {
    const out = await xiaomiMimoAdapter.query({
      providerId: "xiaomi-mimo",
      credential,
      fetchJson: sequence([{}, {}, {}]).fetchJson,
    });
    expect(out.unavailableReason).toBe("parse_error");
    expect(out.windows).toBeUndefined();
    expect(out.balance).toBeUndefined();
  });

  it("多行粘贴的 Cookie 归一化为单行并折叠空段", () => {
    const cookie = 'Cookie: "session=abc;\nuserId=u1;;\nserviceToken=t1;"';
    expect(composeMimoCookie(cookie, "u9", "t9")).toBe("session=abc; userId=u1; serviceToken=t1");
  });

  it("Cookie 已含 userId 时不再重复追加", () => {
    const cookie = "session=abc;\nuserId=u1\n";
    expect(composeMimoCookie(cookie, "u9", "t1")).toBe("session=abc; userId=u1; serviceToken=t1");
  });
});

describe("opencodeGoAdapter", () => {
  it("解析 rolling / weekly / monthly 窗口（percent 即已用）", async () => {
    const { calls, fetchJson } = recorder({
      usage: {
        rolling: { percent: 60, resetsAt: "2026-10-30T12:00:00Z" },
        weekly: { percent: 20, resetsAt: "2026-11-05T00:00:00Z" },
        monthly: { percent: 0, resetsAt: "2026-11-30T00:00:00Z" },
      },
    });
    const out = await opencodeGoAdapter.query({
      providerId: "opencode-go-chat",
      credential: { token: "oc-key" },
      fetchJson,
    });
    expect(out.kind).toBe("plan");
    expect(out.windows).toEqual([
      { label: "5h", usedPct: 60, resetAt: Date.parse("2026-10-30T12:00:00Z") },
      { label: "week", usedPct: 20, resetAt: Date.parse("2026-11-05T00:00:00Z") },
      // percent=0 时 resetsAt 只是占位值，必须丢弃。
      { label: "monthly", usedPct: 0 },
    ]);
    expect(calls[0]?.url).toBe("https://opencode.ai/zen/go/v1/usage");
    expect(calls[0]?.init.headers.authorization).toBe("Bearer oc-key");
  });

  it("403 → no_plan，401 → auth_failed", async () => {
    const noPlan = await opencodeGoAdapter.query({
      providerId: "opencode-go-chat",
      credential: { token: "k" },
      fetchJson: failingWithStatus(403),
    });
    expect(noPlan.unavailableReason).toBe("no_plan");

    const auth = await opencodeGoAdapter.query({
      providerId: "opencode-go-chat",
      credential: { token: "k" },
      fetchJson: failingWithStatus(401),
    });
    expect(auth.unavailableReason).toBe("auth_failed");
  });

  it("响应缺 usage 或没有可用窗口 → parse_error", async () => {
    const out = await opencodeGoAdapter.query({
      providerId: "opencode-go-chat",
      credential: { token: "k" },
      fetchJson: recorder({ usage: { rolling: { percent: -1 } } }).fetchJson,
    });
    expect(out.unavailableReason).toBe("parse_error");
  });
});

describe("新增适配器的匹配规则", () => {
  it("Kimi 按模板 / 官方主机名命中，account:* 与自定义域名不命中", () => {
    expect(moonshotKimiAdapter.matches({ providerId: "moonshot-kimi" })).toBe(true);
    expect(moonshotKimiAdapter.matches({ providerId: "custom", templateId: "moonshot-kimi" })).toBe(true);
    expect(moonshotKimiAdapter.matches({ providerId: "x", baseUrl: "https://api.kimi.com/v1" })).toBe(true);
    expect(moonshotKimiAdapter.matches({ providerId: "x", baseUrl: "https://api.moonshot.cn/v1" })).toBe(true);
    expect(
      moonshotKimiAdapter.matches({ providerId: "account:moonshot-kimi", baseUrl: "https://api.kimi.com" }),
    ).toBe(false);
    expect(moonshotKimiAdapter.matches({ providerId: "x", baseUrl: "https://kimi.example.com" })).toBe(false);
    expect(moonshotKimiAdapter.matches({ providerId: "x", baseUrl: "not a url" })).toBe(false);
  });

  it("MiniMax 按模板 / 官方主机名命中，account:* 不命中", () => {
    expect(minimaxAdapter.matches({ providerId: "minimax" })).toBe(true);
    expect(minimaxAdapter.matches({ providerId: "custom", templateId: "minimax" })).toBe(true);
    expect(minimaxAdapter.matches({ providerId: "x", baseUrl: "https://api.minimaxi.com/v1" })).toBe(true);
    expect(minimaxAdapter.matches({ providerId: "x", baseUrl: "https://api.minimax.cn/v1" })).toBe(true);
    expect(minimaxAdapter.matches({ providerId: "x", baseUrl: "https://api.minimax.io/v1" })).toBe(true);
    expect(
      minimaxAdapter.matches({ providerId: "account:minimax", baseUrl: "https://api.minimaxi.com" }),
    ).toBe(false);
    expect(minimaxAdapter.matches({ providerId: "x", baseUrl: "https://minimax.example.com" })).toBe(false);
  });

  it("MiMo 按模板 / 控制台主机名命中，account:* 不命中", () => {
    expect(xiaomiMimoAdapter.matches({ providerId: "xiaomi-mimo" })).toBe(true);
    expect(xiaomiMimoAdapter.matches({ providerId: "x", templateId: "xiaomi-mimo-token-plan" })).toBe(true);
    expect(xiaomiMimoAdapter.matches({ providerId: "x", baseUrl: "https://platform.xiaomimimo.com" })).toBe(true);
    expect(xiaomiMimoAdapter.matches({ providerId: "account:xiaomi-mimo" })).toBe(false);
    expect(xiaomiMimoAdapter.matches({ providerId: "unknown" })).toBe(false);
  });

  it("OpenCode Go 只命中 /zen/go 预设，/zen/v1 按量版不命中", () => {
    expect(opencodeGoAdapter.matches({ providerId: "x", templateId: "opencode-go-chat" })).toBe(true);
    expect(opencodeGoAdapter.matches({ providerId: "x", templateId: "opencode-go-messages" })).toBe(true);
    expect(opencodeGoAdapter.matches({ providerId: "x", templateId: "opencode-go-responses" })).toBe(true);
    expect(opencodeGoAdapter.matches({ providerId: "x", baseUrl: "https://opencode.ai/zen/go" })).toBe(true);
    expect(opencodeGoAdapter.matches({ providerId: "x", baseUrl: "https://opencode.ai/zen/go/v1" })).toBe(true);
    expect(opencodeGoAdapter.matches({ providerId: "x", baseUrl: "https://opencode.ai/zen/v1" })).toBe(false);
    expect(opencodeGoAdapter.matches({ providerId: "x", baseUrl: "http://opencode.ai/zen/go" })).toBe(false);
    expect(
      opencodeGoAdapter.matches({ providerId: "account:opencode-go", baseUrl: "https://opencode.ai/zen/go" }),
    ).toBe(false);
  });

  it("模板 baseUrl 改成中转站后三家都不命中（key 不得发往官方域）", () => {
    const relay = "https://relay.example.com/v1";
    expect(
      moonshotKimiAdapter.matches({ providerId: "moonshot-kimi", templateId: "moonshot-kimi", baseUrl: relay }),
    ).toBe(false);
    expect(
      minimaxAdapter.matches({ providerId: "minimax", templateId: "minimax", baseUrl: relay }),
    ).toBe(false);
    expect(
      opencodeGoAdapter.matches({
        providerId: "opencode-go-chat",
        templateId: "opencode-go-chat",
        baseUrl: relay,
      }),
    ).toBe(false);
  });
});

describe("元数据与运行期适配器的一致性（新增四家）", () => {
  const adapters = [moonshotKimiAdapter, minimaxAdapter, xiaomiMimoAdapter, opencodeGoAdapter];

  it("id / credential / credentialFields 与 shared 元数据一致", () => {
    for (const adapter of adapters) {
      const meta = USAGE_BALANCE_ADAPTERS.find((item) => item.id === adapter.id);
      expect(meta, `元数据缺少 ${adapter.id}`).toBeDefined();
      expect(meta?.credential).toBe(adapter.credential);
      expect(meta?.credentialFields ?? []).toEqual(adapter.credentialFields ?? []);
    }
  });

  it("四家都已登记到 BUILTIN_ADAPTERS", () => {
    const ids = BUILTIN_ADAPTERS.map((adapter) => adapter.id);
    expect(ids).toEqual(
      expect.arrayContaining(["moonshot-kimi", "minimax", "xiaomi-mimo", "opencode-go"]),
    );
  });

  it("凭据模式：Kimi/MiMo 专用，MiniMax/OpenCode Go 复用推理 key", () => {
    expect(moonshotKimiAdapter.credential).toBe("dedicated");
    expect(minimaxAdapter.credential).toBe("reuse-api-key");
    expect(xiaomiMimoAdapter.credential).toBe("dedicated");
    expect(opencodeGoAdapter.credential).toBe("reuse-api-key");
    expect(xiaomiMimoAdapter.credentialFields).toEqual(["cookie", "userId", "serviceToken"]);
  });
});
