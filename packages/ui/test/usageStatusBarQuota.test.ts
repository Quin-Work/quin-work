// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { UsageBalanceSnapshot } from "@quin/services";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { ServiceProvider } from "@/hooks/useServices.js";
import { V4UsageStatusBar } from "../src/v4/composer/usageStatusBar/V4UsageStatusBar.js";
import {
  resolveUsageQuotaCell,
  type UsageQuotaFormat,
} from "../src/v4/composer/usageStatusBar/useUsageBalance.js";

/**
 * 额度格四种渲染：balance / plan / 不可查（—）/ 隐藏（null）。
 * 明细文案走纯函数断言；可见单元格走真实挂载断言。
 */

function renderBar(
  getUsageBalance: (input: unknown) => Promise<UsageBalanceSnapshot | null>,
  target: { providerId?: string; templateId?: string } = {},
) {
  const services = { usageStatsService: { getUsageBalance: vi.fn(getUsageBalance) } };
  return render(
    createElement(
      QuinIntlProvider,
      { initialLocale: "zh-CN" },
      createElement(
        ServiceProvider,
        { services: services as never },
        createElement(V4UsageStatusBar, {
          usage: null,
          turn: null,
          locale: "zh-CN",
          providerId: target.providerId ?? "deepseek",
          templateId: target.templateId ?? "deepseek",
        }),
      ),
    ),
  );
}

function snapshot(overrides: Partial<UsageBalanceSnapshot> = {}): UsageBalanceSnapshot {
  return {
    providerId: "deepseek",
    adapterId: "deepseek",
    kind: "balance",
    fetchedAt: 1_900_000_000_000,
    ...overrides,
  };
}

const quotaFormat: UsageQuotaFormat = {
  reason: (reason) => `原因:${reason}`,
  stale: () => "数据可能过期",
  title: "额度",
  balance: "余额",
  status: "状态",
  scale: ({ kind, danger, warning }) => [{ text: `档位:${kind}:${danger}:${warning}` }],
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("resolveUsageQuotaCell", () => {
  it("balance 保留两位小数并带币种符号", () => {
    const cell = resolveUsageQuotaCell(
      snapshot({ balance: { amount: 42.18, currency: "CNY" } }),
      quotaFormat,
    );
    expect(cell).toEqual({
      text: "¥42.18",
      detail: {
        title: "额度",
        // 余额行带分档色：42.18 ≤ ¥50 → 蓝色预警，与状态栏格子一致。
        rows: [{ label: "余额", value: "¥42.18", tone: "info" }],
        noteParts: [{ text: "档位:balance:¥10.00:¥50.00" }],
      },
      // 42.18 ≤ ¥50 → 蓝色预警档。
      tone: "info",
    });

    const usd = resolveUsageQuotaCell(
      snapshot({ balance: { amount: 37.5, currency: "USD" } }),
      quotaFormat,
    );
    expect(usd?.text).toBe("$37.50");
  });

  it("plan 单元格取第一个窗口，面板列出全部窗口", () => {
    const cell = resolveUsageQuotaCell(
      snapshot({
        kind: "plan",
        windows: [
          { label: "5h", usedPct: 14 },
          { label: "week", usedPct: 40 },
        ],
      }),
      quotaFormat,
    );
    expect(cell?.text).toBe("5h 14%");
    expect(cell?.detail?.rows).toEqual([
      { label: "5h", value: "14%" },
      { label: "week", value: "40%" },
    ]);
    // 峰值 40% 未到预警线：绿色（充足），面板仍写明档位规则。
    expect(cell?.tone).toBe("success");
    expect(cell?.detail?.noteParts).toEqual([{ text: "档位:plan:90%:70%" }]);
    expect(cell?.detail?.note).toBeUndefined();
  });

  it("套餐按已用峰值分档：≥90% 红、≥70% 蓝、<70% 绿", () => {
    const info = resolveUsageQuotaCell(
      snapshot({
        kind: "plan",
        windows: [
          { label: "5h", usedPct: 20 },
          { label: "week", usedPct: 75 },
        ],
      }),
      quotaFormat,
    );
    expect(info?.tone).toBe("info");

    const danger = resolveUsageQuotaCell(
      snapshot({ kind: "plan", windows: [{ label: "5h", usedPct: 93 }] }),
      quotaFormat,
    );
    expect(danger?.tone).toBe("danger");

    const success = resolveUsageQuotaCell(
      snapshot({ kind: "plan", windows: [{ label: "5h", usedPct: 12 }] }),
      quotaFormat,
    );
    expect(success?.tone).toBe("success");
  });

  it("余额按币种阈值分档：CNY ≤10 红 / ≤50 蓝 / >50 绿；USD ≤1 红 / ≤5 蓝 / >5 绿", () => {
    const cnyDanger = resolveUsageQuotaCell(
      snapshot({ balance: { amount: 8, currency: "CNY" } }),
      quotaFormat,
    );
    expect(cnyDanger?.tone).toBe("danger");

    const cnyInfo = resolveUsageQuotaCell(
      snapshot({ balance: { amount: 30, currency: "CNY" } }),
      quotaFormat,
    );
    expect(cnyInfo?.tone).toBe("info");

    const cnySuccess = resolveUsageQuotaCell(
      snapshot({ balance: { amount: 89, currency: "CNY" } }),
      quotaFormat,
    );
    expect(cnySuccess?.tone).toBe("success");

    const usdInfo = resolveUsageQuotaCell(
      snapshot({ balance: { amount: 3, currency: "USD" } }),
      quotaFormat,
    );
    expect(usdInfo?.tone).toBe("info");

    // 未知币种不猜购买力，保持默认色。
    const other = resolveUsageQuotaCell(
      snapshot({ balance: { amount: 1, currency: "EUR" } }),
      quotaFormat,
    );
    expect(other?.tone).toBeUndefined();
  });

  it("不可用原因 → —，面板状态行给出对应文案", () => {
    const cell = resolveUsageQuotaCell(snapshot({ unavailableReason: "auth_failed" }), quotaFormat);
    expect(cell).toEqual({
      text: "—",
      detail: { title: "额度", rows: [{ label: "状态", value: "原因:auth_failed" }] },
      empty: true,
    });
  });

  it("不可用原因 + stale 时保留过期标记与「数据可能过期」说明", () => {
    const cell = resolveUsageQuotaCell(
      snapshot({ unavailableReason: "network", stale: true }),
      quotaFormat,
    );
    expect(cell).toEqual({
      text: "—",
      detail: {
        title: "额度",
        rows: [{ label: "状态", value: "原因:network" }],
        note: "数据可能过期",
      },
      empty: true,
      stale: true,
    });
  });

  it("余额行颜色跟随分档：CNY 89 → success，8 → danger", () => {
    const rich = resolveUsageQuotaCell(
      snapshot({ balance: { amount: 89, currency: "CNY" } }),
      quotaFormat,
    );
    expect(rich?.detail?.rows).toEqual([
      { label: "余额", value: "¥89.00", tone: "success" },
    ]);

    const poor = resolveUsageQuotaCell(
      snapshot({ balance: { amount: 8, currency: "CNY" } }),
      quotaFormat,
    );
    expect(poor?.detail?.rows).toEqual([{ label: "余额", value: "¥8.00", tone: "danger" }]);

    // 未知币种没有分档：余额行保持默认色（不带 tone）。
    const other = resolveUsageQuotaCell(
      snapshot({ balance: { amount: 1, currency: "EUR" } }),
      quotaFormat,
    );
    expect(other?.detail?.rows).toEqual([{ label: "余额", value: "EUR 1.00" }]);
  });

  it("stale → 文案追加 · 并在面板注明可能过期", () => {
    const cell = resolveUsageQuotaCell(
      snapshot({ balance: { amount: 1, currency: "CNY" }, stale: true }),
      quotaFormat,
    );
    expect(cell).toEqual({
      text: "¥1.00 ·",
      detail: {
        title: "额度",
        rows: [{ label: "余额", value: "¥1.00", tone: "danger" }],
        // 档位分段之后追加 stale 段（默认色），空格分隔，不再用「·」。
        noteParts: [
          { text: "档位:balance:¥10.00:¥50.00" },
          { text: " 数据可能过期" },
        ],
      },
      tone: "danger",
      stale: true,
    });
  });

  it("null 快照隐藏整格", () => {
    expect(resolveUsageQuotaCell(null, quotaFormat)).toBeNull();
  });
});

describe("V4UsageStatusBar 额度格", () => {
  it("balance 渲染金额", async () => {
    renderBar(async () => snapshot({ balance: { amount: 42.18, currency: "CNY" } }));
    const cell = await screen.findByTestId("usage-statusbar-quota");
    expect(cell.textContent).toContain("¥42.18");
    expect(cell.getAttribute("data-usage-statusbar-priority")).toBe("low");
  });

  it("plan 渲染首个窗口", async () => {
    renderBar(async () => snapshot({ kind: "plan", windows: [{ label: "5h", usedPct: 14 }] }));
    const cell = await screen.findByTestId("usage-statusbar-quota");
    expect(cell.textContent).toContain("5h 14%");
  });

  it("不可查渲染 —（保留空态标记）", async () => {
    renderBar(async () => snapshot({ unavailableReason: "network" }));
    const cell = await screen.findByTestId("usage-statusbar-quota");
    expect(cell.textContent).toContain("—");
    expect(cell.getAttribute("data-usage-statusbar-empty")).toBe("true");
  });

  it("null 或 usage_stats_unavailable 时不渲染额度格", async () => {
    renderBar(async () => null);
    await waitFor(() => {
      expect(screen.queryByTestId("usage-statusbar-quota")).toBeNull();
    });

    cleanup();
    const getUsageBalance = async () => {
      throw new Error("usage_stats_unavailable");
    };
    renderBar(getUsageBalance);
    await waitFor(() => {
      expect(screen.queryByTestId("usage-statusbar-quota")).toBeNull();
    });
  });

  it("不支持额度查询的厂商（anthropic）查询返回 null，不渲染额度格", async () => {
    // 不支持额度查询的厂商服务层一律返回 null：状态栏必须整格隐藏，而不是显示 0 / —。
    const getUsageBalance = vi.fn(async () => null);
    renderBar(getUsageBalance, { providerId: "custom-anthropic", templateId: "anthropic" });
    await waitFor(() => expect(getUsageBalance).toHaveBeenCalledTimes(1));
    expect(screen.queryByTestId("usage-statusbar-quota")).toBeNull();
  });

  it("其他查询失败显示 — 与网络原因", async () => {
    renderBar(async () => {
      throw new Error("boom");
    });
    const cell = await screen.findByTestId("usage-statusbar-quota");
    expect(cell.textContent).toContain("—");
  });

  it("切换 provider 时立即清空上一家的余额文案", async () => {
    // 第一次返回金额，第二次永不返回：模拟新 provider 数据未到。
    const getUsageBalance = vi
      .fn()
      .mockResolvedValueOnce(snapshot({ balance: { amount: 42.18, currency: "CNY" } }))
      .mockReturnValueOnce(new Promise(() => {}));
    const services = { usageStatsService: { getUsageBalance } };
    const tree = (providerId: string) =>
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(
          ServiceProvider,
          { services: services as never },
          createElement(V4UsageStatusBar, {
            usage: null,
            turn: null,
            locale: "zh-CN",
            providerId,
            templateId: providerId,
          }),
        ),
      );

    const { rerender } = render(tree("deepseek"));
    const cell = await screen.findByTestId("usage-statusbar-quota");
    expect(cell.textContent).toContain("¥42.18");

    rerender(tree("openrouter"));
    // 新数据回来前整格隐藏，绝不能继续显示 deepseek 的余额。
    expect(screen.queryByTestId("usage-statusbar-quota")).toBeNull();
    expect(screen.queryByText(/¥42\.18/)).toBeNull();
  });
});
