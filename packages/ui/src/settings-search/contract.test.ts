import { describe, expect, it } from "vitest";
import { fontSizeSearchResult } from "@/settings-search/contract.example.js";
import { SETTINGS_SEARCH_ITEMS } from "@/settings-search/settingsSearchIndex.js";
import {
  matchesSettingsNavigation,
  settingsNavigationSearchKeys,
} from "@/settings-search/settingsNavigationSearch.js";
import { createSettingsPageConfig } from "@/settings/settingsPageConfig.js";
import enUS from "@/i18n/locales/en-US.js";
import zhCN from "@/i18n/locales/zh-CN.js";

/** 本模块自己渲染的界面文案（不在设置项索引里，但同样不能缺键）。 */
const MODULE_UI_LOCALE_KEYS = ["settings.search.results", "settings.search.section"] as const;

// 修复原因：迁移时曾用「待补语言包键」白名单兜住这四条文案，语言包补齐后按该白名单自己的
// 约定删除，避免清单长期挂着反而掩盖真实缺键。

/**
 * 契约测试：索引只描述「有哪些可搜索的设置行」，
 * 因此真正要守住的是「索引里的每一条都能落到真实分区、真实文案和真实设置行上」。
 */
describe("settings-search 契约", () => {
  it("样板结果指向索引里真实存在的条目", () => {
    const entry = SETTINGS_SEARCH_ITEMS.find((item) => item.id === fontSizeSearchResult.setting);
    expect(entry).toBeDefined();
    expect(entry?.section).toBe(fontSizeSearchResult.section);
  });

  it("条目 id 与说明在中英文语言包里都有文案", () => {
    // 缺少文案时界面会回退成裸 key：搜到一个「settings.xxx」比搜不到更糟，
    // 所以把「索引登记了语言包里没有的 key」当成契约违规。
    for (const item of SETTINGS_SEARCH_ITEMS) {
      for (const [locale, catalog] of [
        ["en-US", enUS],
        ["zh-CN", zhCN],
      ] as const) {
        for (const key of [item.id, item.description]) {
          expect(catalog[key], `${locale}:${key}`).toBeTruthy();
        }
      }
    }
  });

  it("模块自身界面文案也不会缺键", () => {
    for (const key of MODULE_UI_LOCALE_KEYS) {
      expect(enUS[key], `en-US:${key}`).toBeTruthy();
      expect(zhCN[key], `zh-CN:${key}`).toBeTruthy();
    }
  });

  it("条目所属分区都存在于桌面端设置页配置里", () => {
    // 搜索结果是导航指令：指向一个不存在的分区会让选中后既跳不过去也定位不到。
    const sectionIds = new Set(
      createSettingsPageConfig({ isDesktop: true, isMacDesktop: true }).settingsSections.map(
        (section) => section.id,
      ),
    );
    for (const item of SETTINGS_SEARCH_ITEMS) {
      expect(sectionIds.has(item.section), item.id).toBe(true);
    }
  });

  it("中文标题可用拼音全拼或首字母命中", () => {
    const keys = settingsNavigationSearchKeys(["界面字号"]);

    expect(matchesSettingsNavigation("jmzh", keys)).toBe(true);
    expect(matchesSettingsNavigation("jiemianzihao", keys)).toBe(true);
    expect(matchesSettingsNavigation("浏览器", keys)).toBe(false);
  });
});
