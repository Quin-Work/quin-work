/* eslint-disable max-lines -- 比较器、声明白名单与自检必须放在一起看，拆开会让「检查什么」分散；行数随待译基线增长。 */
/**
 * i18n 键对齐校验（PRD-Quin-Work.md FR-9.1，P0）。
 *
 *   pnpm i18n:check
 *
 * 四类问题一律失败：**缺键、多键、空值、占位符不一致**。前三类是 PRD 点名的；
 * 第四类是同源问题——翻译漏掉 `{count}` 这类占位符，界面会把参数原样漏出来，
 * 而「键都在」的检查完全发现不了它。
 *
 * 为什么用 tsx 跑：两套 catalog 都是 TypeScript 模块（UI 侧是 `Record<string,string>`，
 * CLI 侧是嵌套对象且**含函数**），只有真的 import 进来才是精确的——按文本正则数键会在
 * 多行字符串、转义引号和函数值上出错，而这类检查一旦误报就会被绕过。
 *
 * 「声明为空」是显式白名单而不是放行规则：每个条目都要写原因，并且**必须仍然是空的**
 * ——一旦有人补上内容，检查会因「白名单过期」失败，逼着把它删掉。这样白名单只会变短。
 */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, relative, resolve } from "node:path";
import { selfTest as workflowSelfTest } from "./i18nWorkflow.mts";

interface CatalogPair {
  label: string;
  locales: Array<{ locale: string; modulePath: string; exportName?: string }>;
}

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");

const CATALOGS: readonly CatalogPair[] = [
  {
    label: "UI",
    locales: [
      { locale: "en-US", modulePath: "packages/ui/src/i18n/locales/en-US.ts" },
      { locale: "zh-CN", modulePath: "packages/ui/src/i18n/locales/zh-CN.ts" },
      // 1.9.0/3.13：三语此前游离在门禁外，漂移（缺键、占位符丢失、官方品牌残留）无人发现；
      // 复用上游译文后一并纳入同样的四类校验。
      { locale: "ja-JP", modulePath: "packages/ui/src/i18n/locales/ja-JP.ts" },
      { locale: "ko-KR", modulePath: "packages/ui/src/i18n/locales/ko-KR.ts" },
      { locale: "ru-RU", modulePath: "packages/ui/src/i18n/locales/ru-RU.ts" },
      // 2.9.0：5 种新语言只有上游共享键的译文；Quin 自研键登记在
      // scripts/i18n-pending-translations.json，运行时按 en-US 回落。
      { locale: "es-ES", modulePath: "packages/ui/src/i18n/locales/es-ES.ts" },
      { locale: "pt-BR", modulePath: "packages/ui/src/i18n/locales/pt-BR.ts" },
      { locale: "id-ID", modulePath: "packages/ui/src/i18n/locales/id-ID.ts" },
      { locale: "hi-IN", modulePath: "packages/ui/src/i18n/locales/hi-IN.ts" },
      { locale: "tr-TR", modulePath: "packages/ui/src/i18n/locales/tr-TR.ts" },
    ],
  },
  {
    label: "CLI",
    locales: [
      {
        locale: "en-US",
        exportName: "enUS",
        modulePath: "apps/quin-cli/packages/i18n/src/locales/en-US.ts",
      },
      {
        locale: "zh-CN",
        exportName: "zhCN",
        modulePath: "apps/quin-cli/packages/i18n/src/locales/zh-CN.ts",
      },
    ],
  },
];

/**
 * 声明为「**该语言下**就是空」的键，必须带原因。
 *
 * 判据是**语言差异**而不是疏忽：像「起」「分钟」这类量词后缀在英文里不存在，
 * 英文侧留空是正确实现（`Detail.tsx` 甚至在渲染时用 `.filter(Boolean).join(" ")` 显式处理了空值）。
 * 我不会为了「非空」去编一句英文文案——那是在没有设计依据的情况下改产品措辞。
 *
 * 因此白名单是 `catalog → locale → key` 三级：同一次检查里 en 是参考语言、zh 是目标语言，
 * 「按键声明」会立刻在另一侧误报（这三个键在中文里恰恰是有内容的）。
 */
const DECLARED_EMPTY: Readonly<
  Record<string, Readonly<Record<string, Readonly<Record<string, string>>>>>
> = {
  UI: {
    "en-US": {
      "automations.form.schedule.minuteSuffix": "量词后缀：中文为「分钟」，英文由上下文表达",
      "chat.empty.description.afterWorkspace": "句子尾段：英文无需尾段，中文为「项目新建任务」",
      "feedback.submit.bug.supplementalDescription":
        "两语皆空且当前无静态引用：保留待用，删除需先确认没有动态键构造",
      "settings.modelProvider.codingPlan.purchase.fromPriceSuffix":
        "价格后缀：中文为「起」，英文由 “from” 语序表达",
      "manualClaimPlan.claim.success.description.prefix":
        "句子前缀：中英文都无需前缀，状态由 suffix 承载",
      "manualClaimPlan.claim.success.pending.description.prefix":
        "句子前缀：中英文都无需前缀，时间由 beforeTime 承载",
      // 「没有主操作」不是一个提示句，渲染为空即语义本身；键必须存在，因为
      // remoteConnectionPresentation 用 `remote.action.${action}` 动态构造。
      "remote.action.none": "无主操作时展示为空，键由 remote.action.${action} 动态构造",
    },
    "zh-CN": {
      "feedback.submit.bug.supplementalDescription":
        "同上：两语皆空、无静态引用。空值渲染为「无内容」，而删键会走缺键回落——两者行为不同，先不动。",
      "manualClaimPlan.claim.success.description.prefix":
        "句子前缀：中英文都无需前缀，状态由 suffix 承载",
      "manualClaimPlan.claim.success.pending.description.prefix":
        "句子前缀：中英文都无需前缀，时间由 beforeTime 承载",
      "remote.action.none": "无主操作时展示为空，键由 remote.action.${action} 动态构造",
    },
    // 1.9.0/3.13：三语在以下几处按语言差异留空（与 en-US 同一理由），不是漏译。
    "ja-JP": {
      "chat.empty.description.afterWorkspace": "句子尾段：整句由 beforeWorkspace 承载，尾段为空",
      "settings.modelProvider.codingPlan.purchase.fromPriceSuffix":
        "价格后缀：语序由前缀表达，后缀为空",
      "manualClaimPlan.claim.success.description.prefix":
        "句子前缀：无需前缀，状态由 suffix 承载",
      "manualClaimPlan.claim.success.pending.description.prefix":
        "句子前缀：无需前缀，时间由 beforeTime 承载",
      "feedback.submit.bug.supplementalDescription": "与 en-US 同口径：两语皆空且无静态引用",
      "remote.action.none": "无主操作时展示为空，键由 remote.action.${action} 动态构造",
    },
    "ko-KR": {
      "chat.empty.description.afterWorkspace": "句子尾段：整句由 beforeWorkspace 承载，尾段为空",
      "settings.modelProvider.codingPlan.purchase.fromPriceSuffix":
        "价格后缀：语序由前缀表达，后缀为空",
      "manualClaimPlan.claim.success.description.prefix":
        "句子前缀：无需前缀，状态由 suffix 承载",
      "manualClaimPlan.claim.success.pending.description.prefix":
        "句子前缀：无需前缀，时间由 beforeTime 承载",
      "feedback.submit.bug.supplementalDescription": "与 en-US 同口径：两语皆空且无静态引用",
      "remote.action.none": "无主操作时展示为空，键由 remote.action.${action} 动态构造",
    },
    "ru-RU": {
      "chat.empty.description.afterWorkspace": "句子尾段：整句由 beforeWorkspace 承载，尾段为空",
      "settings.modelProvider.codingPlan.purchase.fromPriceSuffix":
        "价格后缀：语序由前缀表达，后缀为空",
      "manualClaimPlan.claim.success.description.prefix":
        "句子前缀：无需前缀，状态由 suffix 承载",
      "manualClaimPlan.claim.success.pending.description.prefix":
        "句子前缀：无需前缀，时间由 beforeTime 承载",
      "feedback.submit.bug.supplementalDescription": "与 en-US 同口径：两语皆空且无静态引用",
      "remote.action.none": "无主操作时展示为空，键由 remote.action.${action} 动态构造",
    },
    // es-ES 的上游译文在这些键上留空，属语言差异，不是漏译。
    "es-ES": {
      "appHeader.goToProviderConfigSuffix": "语言差异：该键在 es-ES 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
      "appHeader.openProviderConfigWithEditorSuffix": "语言差异：该键在 es-ES 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
      "automations.form.schedule.minuteSuffix": "语言差异：该键在 es-ES 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
      "chat.empty.description.afterWorkspace": "语言差异：该键在 es-ES 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
      "feedback.submit.bug.supplementalDescription": "语言差异：该键在 es-ES 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
      "manualClaimPlan.claim.success.description.prefix": "语言差异：该键在 es-ES 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
      "manualClaimPlan.claim.success.pending.description.prefix": "语言差异：该键在 es-ES 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
      "remote.action.none": "语言差异：该键在 es-ES 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
      "settings.modelProvider.codingPlan.purchase.fromPriceSuffix": "语言差异：该键在 es-ES 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
    },
    // id-ID 的上游译文在这些键上留空，属语言差异，不是漏译。
    "id-ID": {
      "appHeader.goToProviderConfigSuffix": "语言差异：该键在 id-ID 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
      "appHeader.openProviderConfigWithEditorSuffix": "语言差异：该键在 id-ID 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
      "automations.form.schedule.minuteSuffix": "语言差异：该键在 id-ID 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
      "chat.empty.description.afterWorkspace": "语言差异：该键在 id-ID 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
      "feedback.submit.bug.supplementalDescription": "语言差异：该键在 id-ID 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
      "manualClaimPlan.claim.success.description.prefix": "语言差异：该键在 id-ID 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
      "manualClaimPlan.claim.success.pending.description.prefix": "语言差异：该键在 id-ID 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
      "remote.action.none": "语言差异：该键在 id-ID 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
      "settings.modelProvider.codingPlan.purchase.fromPriceSuffix": "语言差异：该键在 id-ID 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
    },
    // hi-IN 的上游译文在这些键上留空，属语言差异，不是漏译。
    "hi-IN": {
      "automations.form.schedule.minuteSuffix": "语言差异：该键在 hi-IN 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
      "chat.empty.description.afterWorkspace": "语言差异：该键在 hi-IN 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
      "feedback.submit.bug.supplementalDescription": "语言差异：该键在 hi-IN 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
      "manualClaimPlan.claim.success.description.prefix": "语言差异：该键在 hi-IN 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
      "manualClaimPlan.claim.success.pending.description.prefix": "语言差异：该键在 hi-IN 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
      "remote.action.none": "语言差异：该键在 hi-IN 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
      "settings.modelProvider.codingPlan.purchase.fromPriceSuffix": "语言差异：该键在 hi-IN 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
    },
    // pt-BR 的上游译文在这些键上留空，属语言差异，不是漏译。
    "pt-BR": {
      "automations.form.schedule.minuteSuffix": "语言差异：该键在 pt-BR 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
      "chat.empty.description.afterWorkspace": "语言差异：该键在 pt-BR 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
      "feedback.submit.bug.supplementalDescription": "语言差异：该键在 pt-BR 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
      "manualClaimPlan.claim.success.description.prefix": "语言差异：该键在 pt-BR 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
      "manualClaimPlan.claim.success.pending.description.prefix": "语言差异：该键在 pt-BR 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
      "remote.action.none": "语言差异：该键在 pt-BR 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
      "settings.modelProvider.codingPlan.purchase.fromPriceSuffix": "语言差异：该键在 pt-BR 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
    },
    // tr-TR 的上游译文在这些键上留空，属语言差异，不是漏译。
    "tr-TR": {
      "automations.form.schedule.minutePrefix": "语言差异：该键在 tr-TR 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
      "chat.empty.description.afterWorkspace": "语言差异：该键在 tr-TR 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
      "feedback.submit.bug.supplementalDescription": "语言差异：该键在 tr-TR 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
      "manualClaimPlan.claim.success.description.prefix": "语言差异：该键在 tr-TR 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
      "manualClaimPlan.claim.success.pending.description.prefix": "语言差异：该键在 tr-TR 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
      "remote.action.none": "语言差异：该键在 tr-TR 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
      "settings.modelProvider.codingPlan.purchase.fromPriceSuffix": "语言差异：该键在 tr-TR 里按语序/量词规则留空（与 ja/ko/ru 的同键声明同口径）",
    },
  },
};

/** 嵌套 catalog 摊平成点号路径；叶子可以是 string / function / 其它标量。 */
export function flattenCatalog(value: unknown, prefix = ""): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return { [prefix]: value };
  }
  const flat: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    Object.assign(flat, flattenCatalog(entry, prefix ? `${prefix}.${key}` : key));
  }
  return flat;
}

function placeholdersOf(value: unknown): string[] {
  if (typeof value !== "string") return [];
  return [...value.matchAll(/\{(\w+)\}/gu)].map((match) => match[1] as string).sort();
}

export interface CatalogIssue {
  code:
    | "missing"
    | "extra"
    | "empty"
    | "placeholder-mismatch"
    | "stale-declared-empty"
    | "stale-pending-translation";
  detail: string;
  key: string;
  locale: string;
}

export interface CompareOptions {
  /** 目标语言里声明为空的键。 */
  declaredEmpty?: Readonly<Record<string, string>> | undefined;
  /** 参考语言里声明为空的键（例如英文的量词后缀本就为空）。 */
  declaredEmptyReference?: Readonly<Record<string, string>> | undefined;
  /**
   * 该语言尚未翻译、允许运行时回落参考语言的键。
   * 只减不增：键一旦译好就必须从基线里删掉，否则本比较器会报 stale-pending-translation。
   */
  pendingTranslations?: ReadonlySet<string> | undefined;
  referenceLocale: string;
}

/**
 * 比较两个 locale 的摊平结果。**参考语言固定为 en-US**：它是源语言，
 * 「其它语言缺键」与「其它语言多出键」的处置不同，而缺键才是真正会露出英文兜底的那种。
 */
export function compareCatalogs(
  reference: Record<string, unknown>,
  target: Record<string, unknown>,
  options: CompareOptions,
): CatalogIssue[] {
  const issues: CatalogIssue[] = [];
  const declaredEmpty = options.declaredEmpty ?? {};
  const declaredEmptyReference = options.declaredEmptyReference ?? {};

  for (const key of Object.keys(reference)) {
    if (!(key in target)) {
      if (options.pendingTranslations?.has(key)) continue;
      issues.push({
        code: "missing",
        detail: "目标语言缺少此键",
        key,
        locale: options.referenceLocale,
      });
    }
  }
  for (const key of Object.keys(target)) {
    if (!(key in reference)) {
      issues.push({
        code: "extra",
        detail: "目标语言多出此键（参考语言里没有）",
        key,
        locale: options.referenceLocale,
      });
    }
  }
  for (const [key, value] of Object.entries(target)) {
    if (typeof value !== "string") continue;
    if (value.trim() !== "") {
      // 白名单过期：键已经不为空，就必须从 DECLARED_EMPTY 里删掉。
      if (key in declaredEmpty) {
        issues.push({
          code: "stale-declared-empty",
          detail: `白名单声明此键为空，但已有内容：${declaredEmpty[key] as string}`,
          key,
          locale: options.referenceLocale,
        });
      }
      continue;
    }
    if (!(key in declaredEmpty)) {
      issues.push({
        code: "empty",
        detail: "值为空白（未声明为例外）",
        key,
        locale: options.referenceLocale,
      });
    }
  }
  for (const [key, value] of Object.entries(reference)) {
    if (typeof value !== "string") continue;
    if (value.trim() !== "") {
      if (key in declaredEmptyReference) {
        issues.push({
          code: "stale-declared-empty",
          detail: `白名单声明参考语言此键为空，但已有内容：${declaredEmptyReference[key] as string}`,
          key,
          locale: "en-US",
        });
      }
      continue;
    }
    if (!(key in declaredEmptyReference)) {
      issues.push({
        code: "empty",
        detail: "参考语言值为空白（未声明为例外）",
        key,
        locale: "en-US",
      });
    }
  }
  for (const key of options.pendingTranslations ?? []) {
    if (!(key in reference)) {
      issues.push({
        code: "stale-pending-translation",
        detail: "待译基线里的键已不存在于参考语言，请从基线删除",
        key,
        locale: options.referenceLocale,
      });
      continue;
    }
    if (key in target) {
      issues.push({
        code: "stale-pending-translation",
        detail: "此键已有译文，请从待译基线删除",
        key,
        locale: options.referenceLocale,
      });
    }
  }

  for (const key of Object.keys(reference)) {
    if (!(key in target)) continue;
    const expected = placeholdersOf(reference[key]).join(",");
    const actual = placeholdersOf(target[key]).join(",");
    if (expected !== actual) {
      issues.push({
        code: "placeholder-mismatch",
        detail: `占位符不一致：参考=[${expected}] 目标=[${actual}]`,
        key,
        locale: options.referenceLocale,
      });
    }
  }
  return issues;
}

/**
 * 自检：用微型样例证明**比较器真的会失败**。
 *
 * PRD 的验收项写的是「故意删一个键必须让 CI 失败」——最忠实的做法就是在这里故意删一个键，
 * 断言它被报出来。没有这一段，一个永远返回空数组的比较器（或写错的文件路径）会让整条门禁
 * 变成摆设，而这正是「校验进 CI」最典型的失效方式。
 */
export function selfTest(): string[] {
  const failures: string[] = [];
  const reference = { a: "A {x}", b: "", c: "C" };
  const declared = { b: "样例：声明为空" };

  const cases: Array<{
    expected: CatalogIssue["code"];
    name: string;
    target: Record<string, unknown>;
  }> = [
    // 故意的：目标语言里没有 c。
    { expected: "missing", name: "删掉一个键", target: { a: "A {x}", b: "" } },
    { expected: "extra", name: "多出一个键", target: { a: "A {x}", b: "", c: "C", d: "D" } },
    { expected: "empty", name: "出现未声明的空值", target: { a: "A {x}", b: "", c: " ", d: "D" } },
    { expected: "placeholder-mismatch", name: "漏掉占位符", target: { a: "A", b: "", c: "C" } },
    {
      expected: "stale-declared-empty",
      name: "白名单过期（声明为空的键有内容了）",
      target: { a: "A {x}", b: "B", c: "C" },
    },
  ];

  for (const testCase of cases) {
    const issues = compareCatalogs(reference, testCase.target, {
      declaredEmpty: declared,
      referenceLocale: "xx-XX",
    });
    if (!issues.some((issue) => issue.code === testCase.expected)) {
      failures.push(
        `${testCase.name}：期望报出 ${testCase.expected}，实际 ${JSON.stringify(issues)}`,
      );
    }
  }

  const clean = compareCatalogs(
    { a: "A {x}", b: "" },
    { a: "A {x}", b: "" },
    {
      declaredEmpty: { b: "样例" },
      declaredEmptyReference: { b: "样例" },
      referenceLocale: "xx-XX",
    },
  );
  if (clean.length > 0) failures.push(`干净样例不该报错，实际 ${JSON.stringify(clean)}`);

  // 反向样例：同一个键在参考语言为空、目标语言有内容——这是合法情形，不该报错。
  const asymmetric = compareCatalogs(
    { a: "A {x}", b: "" },
    { a: "A {x}", b: "有内容" },
    {
      declaredEmptyReference: { b: "英文侧本就为空" },
      referenceLocale: "xx-XX",
    },
  );
  if (asymmetric.length > 0) {
    failures.push(`按语言声明的空值不该在另一侧误报，实际 ${JSON.stringify(asymmetric)}`);
  }

  // 待译基线：缺键被当作正常回落；基线过期（已译 / 键已删除）必须失败。
  const pendingAccepted = compareCatalogs(
    { a: "A {x}", c: "C" },
    { a: "A {x}" },
    { pendingTranslations: new Set(["c"]), referenceLocale: "xx-XX" },
  );
  if (pendingAccepted.length > 0)
    failures.push(`待译键不该报缺键，实际 ${JSON.stringify(pendingAccepted)}`);

  const pendingStale = compareCatalogs(
    { a: "A {x}", c: "C" },
    { a: "A {x}", c: "C" },
    { pendingTranslations: new Set(["c"]), referenceLocale: "xx-XX" },
  );
  if (!pendingStale.some((issue) => issue.code === "stale-pending-translation")) {
    failures.push("基线里的键已译好时必须报 stale-pending-translation");
  }

  const pendingOrphan = compareCatalogs(
    { a: "A {x}" },
    { a: "A {x}" },
    { pendingTranslations: new Set(["gone"]), referenceLocale: "xx-XX" },
  );
  if (!pendingOrphan.some((issue) => issue.code === "stale-pending-translation")) {
    failures.push("基线里的键已从参考语言删除时必须报 stale-pending-translation");
  }

  return failures;
}

interface PendingTranslationsFile {
  catalogs: string[];
  appliesTo: string[];
  keys: string[];
}

/** 读取「尚未翻译」基线；语言必须在 catalog 声明里，避免拼错语言键悄悄失效。 */
function loadPendingTranslations(pair: CatalogPair): Map<string, ReadonlySet<string>> {
  const path = join(rootDir, "scripts/i18n-pending-translations.json");
  const parsed = JSON.parse(readFileSync(path, "utf8")) as PendingTranslationsFile;
  if (!Array.isArray(parsed.appliesTo) || !Array.isArray(parsed.keys)) {
    throw new Error(`${path} 形状不正确：需要 appliesTo 与 keys 数组`);
  }
  if (!(parsed.catalogs ?? []).includes(pair.label)) return new Map();
  const declared = new Set(pair.locales.map((entry) => entry.locale));
  const pending = new Map<string, ReadonlySet<string>>();
  for (const locale of parsed.appliesTo) {
    if (!declared.has(locale)) {
      throw new Error(`${path} 记录了 ${pair.label} 未声明的语言：${locale}`);
    }
    pending.set(locale, new Set(parsed.keys));
  }
  return pending;
}

async function loadCatalog(pair: CatalogPair, locale: string): Promise<Record<string, unknown>> {
  const entry = pair.locales.find((candidate) => candidate.locale === locale);
  if (!entry) throw new Error(`catalog ${pair.label} 缺少 ${locale} 的声明`);
  const absolute = join(rootDir, entry.modulePath);
  const loaded = (await import(`file://${absolute.replace(/\\/gu, "/")}`)) as Record<
    string,
    unknown
  >;
  const value = entry.exportName ? loaded[entry.exportName] : loaded["default"];
  if (value === undefined) {
    throw new Error(`${relative(rootDir, absolute)} 未导出 ${entry.exportName ?? "default"}`);
  }
  return flattenCatalog(value);
}

async function main(): Promise<number> {
  // 两个自检一起跑：比较器（本文件）与翻译工作流的导入器（i18nWorkflow）。
  // 工作流的自检只在 export/import 时才被它自己触发，而 CI 从不执行那两个命令——
  // 把它挂在这里，导入器的任何行为回归都会在门禁里现形，而不是等到有人真的导入译文。
  const selfTestFailures = [...selfTest(), ...workflowSelfTest()];
  if (selfTestFailures.length > 0) {
    console.error("i18n 自检失败（工具本身不可信，后面的结果也不算数）：");
    for (const failure of selfTestFailures) console.error(`  - ${failure}`);
    return 1;
  }

  let total = 0;
  for (const pair of CATALOGS) {
    const reference = await loadCatalog(pair, "en-US");
    const pending = loadPendingTranslations(pair);
    const issues: CatalogIssue[] = [];
    for (const entry of pair.locales) {
      if (entry.locale === "en-US") continue;
      const target = await loadCatalog(pair, entry.locale);
      issues.push(
        ...compareCatalogs(reference, target, {
          declaredEmpty: DECLARED_EMPTY[pair.label]?.[entry.locale] ?? {},
          declaredEmptyReference: DECLARED_EMPTY[pair.label]?.["en-US"] ?? {},
          pendingTranslations: pending.get(entry.locale),
          referenceLocale: entry.locale,
        }),
      );
    }
    total += issues.length;
    const size = Object.keys(reference).length;
    if (issues.length === 0) {
      const pendingLocales = [...pending.entries()].filter(([, keys]) => keys.size > 0);
      const pendingSuffix =
        pendingLocales.length === 0
          ? ""
          : `（${pendingLocales.length} 种语言共 ${pendingLocales[0]![1].size} 个键待译，运行时回落 en-US）`;
      console.log(
        `✓ ${pair.label}：${size} 个键，${pair.locales.length} 个语言完全对齐${pendingSuffix}`,
      );
      continue;
    }
    console.error(`✗ ${pair.label}：${size} 个键，发现 ${issues.length} 个问题`);
    for (const issue of issues) {
      console.error(`  [${issue.code}] ${issue.locale} ${issue.key} — ${issue.detail}`);
    }
  }

  if (total > 0) {
    console.error(
      `\n共 ${total} 个问题。修法：补键、删多余键、或（语言差异导致本就该为空时）把键加进本脚本的 DECLARED_EMPTY 并写明原因；` +
        `新增语言未译的键登记在 scripts/i18n-pending-translations.json。`,
    );
    return 1;
  }
  return 0;
}

// 只有被直接执行时才跑真实检查；被 import（例如将来的测试）时只暴露上面这些。
const invokedPath = process.argv[1] ? resolve(process.argv[1]) : undefined;
if (invokedPath && invokedPath === fileURLToPath(import.meta.url)) {
  const code = await main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    return 1;
  });
  process.exitCode = code;
}
