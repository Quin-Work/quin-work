/**
 * 翻译工作流命令行入口（PRD-Quin-Work.md FR-9.3，P0）：导出待翻译清单 → 外部翻译 → 导入校验。
 *
 *   pnpm i18n:export                          # UI 的待翻译清单（zh-CN）→ i18n-todo.zh-CN.json
 *   pnpm i18n:export -- --all                 # 导出全部条目（含已有译文，便于整篇校对）
 *   pnpm i18n:export -- --catalog cli         # 换 CLI catalog
 *   pnpm i18n:export -- --locale en-US        # 目标语言（默认 zh-CN）
 *   pnpm i18n:import <file>                   # 校验并原地写回；--dry-run 只校验
 *
 * 纯逻辑在 `i18nWorkflow.mts`，这里只做参数解析、读写文件与调用自检。
 * 与 `check-i18n-keys.mts` 同一纪律：**先自检，再动真实文件**——一个行为不对的导入器
 * 会安静地写坏 400KB 的目录，那比不提供工具糟得多。
 */

import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join, relative, resolve } from "node:path";
import {
  BUNDLE_SCHEMA_VERSION,
  CATALOGS,
  type CatalogDefinition,
  type ImportIssue,
  type TranslationBundle,
  type BundleEntry,
  extractCatalogKeys,
  planImport,
  selfTest,
} from "./i18nWorkflow.mts";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_CATALOG_ID = "ui";
const DEFAULT_TARGET_LOCALE = "zh-CN";
const SOURCE_LOCALE = "en-US";

interface Arguments {
  catalogId: string;
  dryRun: boolean;
  includeAll: boolean;
  inputPath?: string;
  outPath?: string;
  targetLocale: string;
}

function parseArguments(argv: readonly string[]): Arguments {
  const positional: string[] = [];
  let catalogId = DEFAULT_CATALOG_ID;
  let targetLocale = DEFAULT_TARGET_LOCALE;
  let includeAll = false;
  let dryRun = false;
  let outPath: string | undefined;

  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index] as string;
    if (value === "--all") includeAll = true;
    else if (value === "--dry-run") dryRun = true;
    else if (value === "--catalog") catalogId = argv[(index += 1)] ?? "";
    else if (value === "--locale") targetLocale = argv[(index += 1)] ?? "";
    else if (value === "--out") outPath = argv[(index += 1)];
    else positional.push(value);
  }

  return {
    catalogId,
    dryRun,
    includeAll,
    outPath,
    targetLocale,
    ...(positional[0] === undefined ? {} : { inputPath: positional[0] }),
  };
}

function requireCatalog(id: string): CatalogDefinition {
  const catalog = CATALOGS.find((candidate) => candidate.id === id);
  if (!catalog) {
    throw new Error(`未知 catalog：${id}。可用：${CATALOGS.map((entry) => entry.id).join(", ")}`);
  }
  return catalog;
}

function requireFile(catalog: CatalogDefinition, locale: string): string {
  const path = catalog.localeFiles[locale];
  if (!path) {
    throw new Error(
      `${catalog.label} 没有 ${locale} 目录。已登记：${Object.keys(catalog.localeFiles).join(", ")}`,
    );
  }
  return join(rootDir, path);
}

/** 加载某个 locale 的键值（走真实模块，不做文本解析）。 */
async function loadEntries(
  catalog: CatalogDefinition,
  locale: string,
): Promise<{ entries: Record<string, string>; text: string }> {
  const absolute = requireFile(catalog, locale);
  const loaded = (await import(`file://${absolute.replace(/\\/gu, "/")}`)) as Record<
    string,
    unknown
  >;
  const value = catalog.exportName ? loaded[catalog.exportName] : loaded["default"];
  if (value === undefined || typeof value !== "object") {
    throw new Error(`${relative(rootDir, absolute)} 未导出 ${catalog.exportName ?? "default"}`);
  }
  const text = await readFile(absolute, "utf8");
  // 文本抽取必须与模块导入看到同一批键，否则就地改写会漏键。
  // 这条守卫是「格式漂移」的报警器：有人把值写成多行字符串时，导入器会当场停下，
  // 而不是安静地少改几条。
  const textKeys = extractCatalogKeys(`${text}\n};`);
  const moduleKeys = Object.keys(value as Record<string, string>);
  const missingInText = moduleKeys.filter((key) => !textKeys.has(key));
  if (missingInText.length > 0) {
    throw new Error(
      `${relative(rootDir, absolute)} 有 ${missingInText.length} 个键无法从文本里抽取` +
        `（例如 ${missingInText.slice(0, 3).join(", ")}）。` +
        "多半是值的书写方式变了（多行字符串/计算值）；请先让抽取逻辑跟上再导入。",
    );
  }
  return { entries: value as Record<string, string>, text };
}

function buildBundle(input: {
  catalog: CatalogDefinition;
  includeAll: boolean;
  sourceEntries: Record<string, string>;
  targetEntries: Record<string, string>;
  targetLocale: string;
}): TranslationBundle {
  const entries: BundleEntry[] = [];
  for (const [key, source] of Object.entries(input.sourceEntries)) {
    const target = input.targetEntries[key];
    const needs: BundleEntry["needs"] =
      target === undefined ? "missing" : target.trim() === "" ? "empty" : "review";
    if (!input.includeAll && needs === "review") continue;
    entries.push({ key, needs, source, ...(target === undefined ? {} : { target }) });
  }
  return {
    catalog: input.catalog.id,
    entries,
    exportedAt: new Date().toISOString(),
    schemaVersion: BUNDLE_SCHEMA_VERSION,
    sourceLocale: SOURCE_LOCALE,
    targetLocale: input.targetLocale,
  };
}

function printIssues(issues: readonly ImportIssue[]): void {
  console.error(`✗ 校验未通过（${issues.length} 条），未写入任何文件：`);
  for (const issue of issues.slice(0, 40)) {
    console.error(`  [${issue.key}] ${issue.reason}`);
  }
  if (issues.length > 40) console.error(`  …还有 ${issues.length - 40} 条`);
}

async function runExport(args: Arguments): Promise<number> {
  const catalog = requireCatalog(args.catalogId);
  const [source, target] = await Promise.all([
    loadEntries(catalog, SOURCE_LOCALE),
    loadEntries(catalog, args.targetLocale),
  ]);
  const bundle = buildBundle({
    catalog,
    includeAll: args.includeAll,
    sourceEntries: source.entries,
    targetEntries: target.entries,
    targetLocale: args.targetLocale,
  });
  const outPath = resolve(rootDir, args.outPath ?? `i18n-todo.${args.targetLocale}.json`);
  await writeFile(outPath, `${JSON.stringify(bundle, null, 2)}\n`, "utf8");
  const counts = bundle.entries.reduce<Record<string, number>>((accumulator, entry) => {
    accumulator[entry.needs] = (accumulator[entry.needs] ?? 0) + 1;
    return accumulator;
  }, {});
  console.log(
    `✓ 已导出 ${relative(rootDir, outPath)}：${bundle.entries.length} 条` +
      `（missing ${counts["missing"] ?? 0} / empty ${counts["empty"] ?? 0} / review ${counts["review"] ?? 0}）`,
  );
  console.log("  交给译者后，用 `pnpm i18n:import <file>` 校验并写回。");
  return 0;
}

async function runImport(args: Arguments): Promise<number> {
  if (!args.inputPath) throw new Error("用法：pnpm i18n:import <file> [--dry-run]");
  const bundle = JSON.parse(
    await readFile(resolve(rootDir, args.inputPath), "utf8"),
  ) as TranslationBundle;
  const catalog = requireCatalog(bundle.catalog ?? args.catalogId);
  const targetLocale = bundle.targetLocale ?? args.targetLocale;

  const [source, target] = await Promise.all([
    loadEntries(catalog, SOURCE_LOCALE),
    loadEntries(catalog, targetLocale),
  ]);
  const plan = planImport({
    bundle,
    catalog,
    sourceEntries: source.entries,
    targetEntries: target.entries,
    targetFilePath: requireFile(catalog, targetLocale),
    targetText: target.text,
  });

  if (plan.issues.length > 0) {
    printIssues(plan.issues);
    return 1;
  }

  const summary =
    `更新 ${plan.updatedKeys.length} 条，新增 ${plan.insertedKeys.length} 条` +
    `（catalog=${catalog.label}，locale=${targetLocale}）`;
  if (args.dryRun) {
    console.log(`✓ 试运行通过：${summary}；未写入文件。`);
    return 0;
  }
  for (const [path, text] of plan.files) {
    await writeFile(path, text, "utf8");
    console.log(`✓ 已写入 ${relative(rootDir, path)}：${summary}`);
  }
  console.log("  接着跑 `pnpm fmt` 归一化排版，再跑 `pnpm i18n:check` 复核。");
  return 0;
}

async function main(): Promise<number> {
  const failures = selfTest();
  if (failures.length > 0) {
    console.error("i18n 工作流自检失败（导入器不可信，未触碰任何 catalog）：");
    for (const failure of failures) console.error(`  - ${failure}`);
    return 1;
  }

  const [command, ...rest] = process.argv.slice(2);
  const args = parseArguments(rest);
  if (command === "export") return await runExport(args);
  if (command === "import") return await runImport(args);
  console.error(
    "用法：i18n-workflow.mts <export|import> [--catalog ui|cli] [--locale zh-CN] [--all] [--dry-run]",
  );
  return 2;
}

const invokedPath = process.argv[1] ? resolve(process.argv[1]) : undefined;
if (invokedPath && invokedPath === fileURLToPath(import.meta.url)) {
  const code = await main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    return 1;
  });
  process.exitCode = code;
}
