import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  isSupportedLocale,
  resolveLocaleFromLanguageTag,
  resolveLocaleFromLanguageTags,
  textDirectionForLanguageTag,
  textDirectionForLocale,
} from "@quin/shared";

/**
 * 系统语言 → 受支持语言的解析（PRD-Quin-Work.md FR-9.13：跟随系统语言，**无法判断时 en-US**）。
 *
 * 这段判断此前在五处各写了一遍（UI 的 IntlProvider、ErrorBoundary、桌面主进程、桌面渲染进程、Web 登录页），
 * 所以这里的用例同时是「五处口径一致」的契约：谁再复制一份判断，就会与这些断言对不上。
 */

test("zh* 一律落到 zh-CN（含地区与书写系统变体）", () => {
  for (const tag of [
    "zh",
    "zh-CN",
    "zh-cn",
    "ZH-CN",
    "zh-Hans",
    "zh-Hans-CN",
    "zh_TW",
    "  zh-CN  ",
  ]) {
    assert.equal(resolveLocaleFromLanguageTag(tag), "zh-CN", `${tag} 应解析为 zh-CN`);
  }
});

test("明确支持的英文标签落到 en-US", () => {
  for (const tag of ["en", "en-US", "en-GB", "en_US", "EN-us"]) {
    assert.equal(resolveLocaleFromLanguageTag(tag), "en-US", `${tag} 应解析为 en-US`);
  }
});

test("无法判断时是 en-US（FR-9.13 的核心断言，此前是 zh-CN）", () => {
  // 这里只能放**不在** catalog 里的语言：ja/ko/ru/es/pt/id/hi/tr 自 2.9.0 起已是受支持语言，
  // 把它们当「判不出来」的例子会让这条断言在语言集扩张后静默失真。
  for (const tag of [undefined, null, "", "   ", "C", "POSIX", "fr-FR", "de-DE", "ar-SA", "*-*"]) {
    assert.equal(
      resolveLocaleFromLanguageTag(tag),
      "en-US",
      `${String(tag)} 判不出来时应回落到 en-US`,
    );
  }
  assert.equal(
    DEFAULT_LOCALE,
    "en-US",
    "兜底常量本身也必须是 en-US，否则各处 ?? DEFAULT_LOCALE 会不一致",
  );
});

test("新增语言落到各自目录（2.9.0：5 → 10 种）", () => {
  const cases: Array<[string, string]> = [
    ["ja", "ja-JP"],
    ["ja-JP", "ja-JP"],
    ["ko-KR", "ko-KR"],
    ["ru", "ru-RU"],
    ["es-MX", "es-ES"],
    // 只提供巴西变体，pt-PT 也落到 pt-BR（比回落英文更接近用户预期）。
    ["pt-PT", "pt-BR"],
    // 旧 ISO 639 代码 in 仍可能来自系统环境。
    ["in-ID", "id-ID"],
    ["hi", "hi-IN"],
    ["tr-TR", "tr-TR"],
  ];
  for (const [tag, expected] of cases) {
    assert.equal(resolveLocaleFromLanguageTag(tag), expected, `${tag} 应解析为 ${expected}`);
  }
});

test("繁体目前拿简体目录——这是**已知取舍**，不是通用规则", () => {
  // 只有 zh-CN 一个中文目录时，给繁体机器简体总比回落到英文好。
  // 将来加 zh-Hant 目录时，改的就是 resolveLocaleFromLanguageTag 一处；这条用例会随之更新。
  assert.equal(resolveLocaleFromLanguageTag("zh-Hant-TW"), "zh-CN");
});

test("isSupportedLocale：只认 catalog 里真实存在的完整标签", () => {
  for (const value of SUPPORTED_LOCALES) {
    assert.equal(isSupportedLocale(value), true, `${value} 是受支持语言`);
  }
  for (const value of ["zh", "zh-cn", "en", "system", "", null, undefined, 42, {}]) {
    assert.equal(isSupportedLocale(value), false, `${JSON.stringify(value)} 不应被当成受支持语言`);
  }
});

test("候选列表：取第一个**非空**候选，空串与 C/POSIX 不能把后面的候选挡掉", () => {
  // 这正是 Web 登录页曾经的缺陷形态：document.documentElement.lang 未设置时是空字符串，
  // 用 `??` 会停在空值上，于是中文机器也拿到英文。
  assert.equal(resolveLocaleFromLanguageTags(["", "zh-CN"]), "zh-CN");
  assert.equal(resolveLocaleFromLanguageTags(["   ", null, "zh-CN"]), "zh-CN");
  assert.equal(resolveLocaleFromLanguageTags([undefined, "C", "zh-CN"]), "zh-CN");
  assert.equal(resolveLocaleFromLanguageTags(["POSIX", "en-GB"]), "en-US");
  // 显式传入的语言优先于文档语言（调用方最清楚当前页面是什么语言）。
  assert.equal(resolveLocaleFromLanguageTags(["en-US", "zh-CN"]), "en-US");
  // 全空 → 兜底。
  assert.equal(resolveLocaleFromLanguageTags([undefined, "", null]), "en-US");
  assert.equal(resolveLocaleFromLanguageTags([]), "en-US");
});

test("文字方向：RTL 语言族推导正确，其余为 ltr（FR-9.5 的基础设施）", () => {
  for (const tag of ["ar", "ar-SA", "he-IL", "fa-IR", "ur-PK", "AR-sa"]) {
    assert.equal(textDirectionForLanguageTag(tag), "rtl", `${tag} 应为 rtl`);
  }
  for (const tag of [undefined, null, "", "  ", "en-US", "zh-CN", "ja-JP"]) {
    assert.equal(textDirectionForLanguageTag(tag), "ltr", `${String(tag)} 应为 ltr`);
  }
  // 当前两个受支持语言都是 ltr；这个入口存在的意义是 ar-SA 目录落地时不必再全仓排查。
  assert.equal(textDirectionForLocale("zh-CN"), "ltr");
  assert.equal(textDirectionForLocale("en-US"), "ltr");
});
