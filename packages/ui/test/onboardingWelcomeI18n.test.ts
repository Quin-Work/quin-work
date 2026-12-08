import { describe, expect, it } from "vitest";
import enUS from "@/i18n/locales/en-US.js";
import zhCN from "@/i18n/locales/zh-CN.js";

describe("onboarding welcome i18n", () => {
  // 缺失 key 会被 IntlProvider 原样显示，既破坏引导文案，也会污染复用按钮文案的埋点。
  it.each([
    ["start", "开始使用", "Get started"],
    ["continue", "下一步", "Next"],
    ["saving", "正在保存…", "Saving…"],
    ["back", "返回", "Back"],
    ["error", "保存失败，请重试。", "Failed to save. Please try again."],
  ])("provides translated onboarding %s text in both locales", (key, chinese, english) => {
    const id = `occupationOnboarding.${key}`;
    expect(zhCN[id]).toBe(chinese);
    expect(enUS[id]).toBe(english);
  });

  it("uses the complete English welcome title without changing Chinese", () => {
    expect(enUS["onboarding.welcome.title"]).toBe("Welcome to Quin Work");
    expect(zhCN["onboarding.welcome.title"]).toBe("欢迎使用 Quin Work");
  });
});
describe("onboarding entry i18n", () => {
  it.each([
    ["onboarding.entry.title", "选择工作方式", "Choose how to work"],
    ["onboarding.entry.personal", "个人使用", "Personal"],
    ["onboarding.entry.enterprise", "企业使用", "Enterprise"],
    ["onboarding.entry.enterpriseTitle", "连接企业", "Connect to enterprise"],
    ["onboarding.entry.login", "登录企业工作台", "Sign in to workspace"],
  ])("provides translated onboarding entry text for %s", (id, chinese, english) => {
    expect(zhCN[id]).toBe(chinese);
    expect(enUS[id]).toBe(english);
  });
});
