import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import enUS from "../src/i18n/locales/en-US.js";
import zhCN from "../src/i18n/locales/zh-CN.js";

const capturedSelects: Array<Record<string, unknown>> = [];

vi.mock("react", async () => {
  const actual = await vi.importActual<typeof import("react")>("react");
  return {
    ...actual,
    // 行内只有乐观值/保存中两个本地状态；静态渲染不需要真实 setState。
    useState: (initialValue: unknown) => [initialValue, vi.fn()] as const,
  };
});

vi.mock("@/components/lib/utils.js", () => ({
  cn: (...values: Array<string | false | null | undefined>) => values.filter(Boolean).join(" "),
}));

vi.mock("@/components/ui/select.js", () => ({
  Select: (props: Record<string, unknown>) => {
    capturedSelects.push(props);
    return createElement("div", null, props.children as unknown);
  },
  SelectContent: ({ children }: { children: unknown }) => createElement("div", null, children),
  SelectItem: ({ children }: { children: unknown }) => createElement("div", null, children),
  SelectTrigger: ({ children }: { children: unknown }) => createElement("button", null, children),
  SelectValue: () => createElement("span"),
}));

vi.mock("@/components/ui/toast.js", () => ({ toast: vi.fn() }));

vi.mock("@/logger.js", () => ({ logger: { warn: vi.fn() } }));

vi.mock("@/settings/SettingsPageParts.js", () => ({
  SettingsRow: ({
    label,
    description,
    control,
  }: {
    label: unknown;
    description?: unknown;
    control: unknown;
  }) => createElement("div", null, label, description, control),
}));

vi.mock("@/i18n/IntlProvider.js", () => ({
  useQuinIntl: () => ({
    intl: {
      formatMessage: ({ id }: { id: string }) => {
        const messages: Record<string, string> = {
          "settings.usageDataRetention": "用量数据保留",
          "settings.usageDataRetentionDescription": "desc",
          "settings.usageDataRetention.option.forever": "永久保留",
          "settings.usageDataRetention.option.30": "30 天",
          "settings.usageDataRetention.option.90": "90 天",
          "settings.usageDataRetention.option.180": "180 天",
          "settings.usageDataRetention.option.365": "365 天",
        };
        return messages[id] ?? id;
      },
    },
  }),
}));

async function renderSetting(value: number | null, onChange = vi.fn(async () => {})) {
  const { UsageDataRetentionSetting } = await import(
    "../src/settings/UsageDataRetentionSetting.js"
  );
  const markup = renderToStaticMarkup(
    createElement(UsageDataRetentionSetting, { onChange, value }),
  );
  return { markup, onChange };
}

describe("UsageDataRetentionSetting", () => {
  beforeEach(() => {
    capturedSelects.length = 0;
  });

  it("默认永久保留，并列出 5 个档位", async () => {
    const { markup } = await renderSetting(null);

    expect(capturedSelects[0]?.value).toBe("forever");
    for (const label of ["永久保留", "30 天", "90 天", "180 天", "365 天"]) {
      expect(markup).toContain(label);
    }
  });

  it("选择有限天数与永久保留分别提交数字和 null", async () => {
    const onChange = vi.fn(async () => {});
    await renderSetting(30, onChange);

    expect(capturedSelects[0]?.value).toBe("30");
    (capturedSelects[0]!.onValueChange as (value: string) => void)("90");
    expect(onChange).toHaveBeenCalledWith(90);

    (capturedSelects[0]!.onValueChange as (value: string) => void)("forever");
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it("中英文档位文案齐全", () => {
    expect(zhCN["settings.usageDataRetention"]).toBe("用量数据保留");
    expect(zhCN["settings.usageDataRetention.option.forever"]).toBe("永久保留");
    expect(zhCN["settings.usageDataRetention.option.365"]).toBe("365 天");
    expect(enUS["settings.usageDataRetention"]).toBe("Usage data retention");
    expect(enUS["settings.usageDataRetention.option.forever"]).toBe("Keep forever");
    expect(enUS["settings.usageDataRetention.option.365"]).toBe("365 days");
  });
});
