/**
 * 区域格式盲点检查（PRD-Quin-Work.md FR-9.6 / FR-9.7）。
 *
 *   pnpm locale-formats:check                       # 严格模式：出现任何一处就失败
 *   pnpm locale-formats:check -- --write-baseline   # 只在确实要接受新的盲点时用（见下）
 *
 * 它们跟随**系统区域**，而产品要的是跟随**应用语言**（FR-9.7）：用户在设置里把界面切成中文，
 * 时间和数字却还是英文格式，而且这层差异只在「中文系统 + 英文界面」（或反过来）时才现形。
 *
 * **现在是严格模式**：`packages/ui/src` 与 `packages/web/src` 里的盲点已经全部清零
 * （迁移共 27 处），所以只要再出现一处就直接失败。基线文件已删除；万一将来确实需要
 * 暂时接受一批（例如某个模块要整块重构），用 `--write-baseline` 生成并**在评审里说明原因**——
 * 那条棘轮只允许数字往下走。
 *
 * 判据只认「没给语言」的调用：`toLocaleString(locale)`、`new Intl.NumberFormat(locale, …)`
 * 都是正确的写法，不在名单里。
 */

import { readFile, readdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join, relative, resolve } from "node:path";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const BASELINE_PATH = join(rootDir, "scripts", "locale-format-baseline.json");
const SCAN_ROOTS = ["packages/ui/src", "packages/web/src"] as const;

/**
 * 「没给语言」的格式化调用：跟随系统区域，正是这条门禁要盯的形态。
 *
 * 每个 API 只有**一条**模式，且用 `(?:new\s+)?` 把两种调用写法收在一起——
 * 分成「带 new / 不带 new」两条会同时命中同一处（`\bIntl\.` 在 `new Intl.` 里也成立），
 * 于是一处盲点被数成两处。这个坑是自检抓出来的。
 */
const BLIND_PATTERNS: readonly RegExp[] = [
  /\btoLocaleString\(\s*(?:\)|undefined\b)/gu,
  /\btoLocaleDateString\(\s*(?:\)|undefined\b)/gu,
  /\btoLocaleTimeString\(\s*(?:\)|undefined\b)/gu,
  /\b(?:new\s+)?Intl\.NumberFormat\(\s*undefined\b/gu,
  /\b(?:new\s+)?Intl\.DateTimeFormat\(\s*undefined\b/gu,
  /\b(?:new\s+)?Intl\.RelativeTimeFormat\(\s*undefined\b/gu,
];

export function countBlindCalls(source: string): number {
  // 先剥掉注释，避免把「说明这条规则的注释」本身算成盲点（本文件与 formatters.ts 里都有）。
  const withoutComments = source
    .replace(/\/\*[\s\S]*?\*\//gu, "")
    .replace(/(^|[^:])\/\/[^\n]*/gu, "$1");
  let total = 0;
  for (const pattern of BLIND_PATTERNS) {
    total += (withoutComments.match(pattern) ?? []).length;
  }
  return total;
}

export function selfTest(): string[] {
  const failures: string[] = [];
  const expect = (condition: boolean, message: string): void => {
    if (!condition) failures.push(message);
  };

  // 盲点必须被认出
  expect(countBlindCalls("const s = value.toLocaleString();") === 1, "无参 toLocaleString 应命中");
  expect(
    countBlindCalls("new Intl.NumberFormat(undefined, { style: 'percent' }).format(x)") === 1,
    "undefined 语言的 NumberFormat 应命中",
  );
  expect(countBlindCalls("at.toLocaleDateString(undefined)") === 1, "undefined 参数的日期应命中");

  // 正确写法不能被当成盲点
  expect(countBlindCalls("value.toLocaleString(locale)") === 0, "显式语言不该命中");
  expect(countBlindCalls('new Intl.NumberFormat("zh-CN")') === 0, "字面语言不该命中");
  expect(countBlindCalls("new Intl.NumberFormat(locale, options)") === 0, "变量语言不该命中");
  expect(countBlindCalls("formatMessage({ id: 'a' })") === 0, "普通调用不该命中");

  // 注释里的示例不能算盲点，否则这条规则自己就会把数字抬高
  expect(
    countBlindCalls("// 例如 new Intl.NumberFormat(undefined) 是错的\nconst a = 1;") === 0,
    "行注释里的示例不该命中",
  );
  expect(
    countBlindCalls("/* new Intl.NumberFormat(undefined) */ const a = 1;") === 0,
    "块注释里的示例不该命中",
  );

  return failures;
}

async function collectSourceFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { recursive: true, withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    if (!/\.(ts|tsx)$/u.test(entry.name)) continue;
    files.push(join(entry.parentPath ?? directory, entry.name));
  }
  return files;
}

async function scan(): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  for (const root of SCAN_ROOTS) {
    for (const file of await collectSourceFiles(join(rootDir, root))) {
      const source = await readFile(file, "utf8");
      const count = countBlindCalls(source);
      if (count > 0) counts.set(relative(rootDir, file).replace(/\\/gu, "/"), count);
    }
  }
  return counts;
}

function readBaseline(raw: string): Map<string, number> {
  const parsed = JSON.parse(raw) as Record<string, number>;
  return new Map(Object.entries(parsed));
}

async function main(): Promise<number> {
  const selfTestFailures = selfTest();
  if (selfTestFailures.length > 0) {
    console.error("区域格式检查自检失败（判据本身不可信）：");
    for (const failure of selfTestFailures) console.error(`  - ${failure}`);
    return 1;
  }

  const counts = await scan();
  const total = [...counts.values()].reduce((sum, value) => sum + value, 0);

  if (process.argv.includes("--write-baseline")) {
    const sorted = Object.fromEntries([...counts.entries()].sort(([a], [b]) => a.localeCompare(b)));
    await writeFile(BASELINE_PATH, `${JSON.stringify(sorted, null, 2)}\n`, "utf8");
    console.log(`已写入基线：${counts.size} 个文件 / ${total} 处盲点。`);
    return 0;
  }

  // 基线缺失 = 严格模式（期望的常态）：任何一处盲点都算失败。
  // 只有 `--write-baseline` 会创建它，而且那是「确实要暂时接受一批」时才该做的事。
  let baseline = new Map<string, number>();
  try {
    baseline = readBaseline(await readFile(BASELINE_PATH, "utf8"));
  } catch {
    baseline = new Map();
  }

  const problems: string[] = [];
  for (const [file, count] of counts) {
    const allowed = baseline.get(file) ?? 0;
    if (count > allowed) {
      problems.push(
        `${file}：${count} 处（基线 ${allowed}）——新增了跟随系统区域的格式化调用。` +
          "改用 `@quin/ui` 的 `useLocaleFormatters()` / `createLocaleFormatters(locale)`。",
      );
    } else if (count < allowed) {
      problems.push(
        `${file}：${count} 处（基线 ${allowed}）——已经改好了 ${allowed - count} 处，` +
          "请跑 `--write-baseline` 把基线收紧（这条棘轮只允许往下走）。",
      );
    }
  }
  for (const file of baseline.keys()) {
    if (!counts.has(file)) {
      problems.push(`${file}：已经没有任何盲点，请从基线里删掉它。`);
    }
  }

  if (problems.length > 0) {
    console.error(`✗ 区域格式盲点与基线不一致（当前共 ${total} 处）：`);
    for (const problem of problems) console.error(`  - ${problem}`);
    return 1;
  }
  console.log(
    total === 0
      ? "✓ 区域格式：0 处盲点（严格模式）——所有数字/时间格式化都显式跟随应用语言。"
      : `✓ 区域格式：${total} 处已登记盲点，与基线一致（分布在 ${counts.size} 个文件，只允许减少）。`,
  );
  return 0;
}

const invokedPath = process.argv[1] ? resolve(process.argv[1]) : undefined;
if (invokedPath && invokedPath === fileURLToPath(import.meta.url)) {
  const code = await main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    return 1;
  });
  process.exitCode = code;
}
