/**
 * 物理方向类名检查（PRD-Quin-Work.md FR-9.5）。
 *
 *   pnpm logical-direction:check                    # 与基线比对，多了少了都失败
 *   pnpm logical-direction:check -- --write-baseline # 只在确实要接受新的物理方向写法时用
 *
 * PRD 的原话是：「RTL 是布局问题不是翻译问题。必须在 `packages/ui` 建立规则：新增代码一律用
 * logical properties；存量用 lint 规则标记 `pl-`、`pr-`、`ml-`、`mr-`、`left-`、`right-`、
 * `text-left`、`text-right` 这类前缀，并逐步迁移。」这条脚本就是那句「lint 规则」的可执行版本——仓库用的是 oxlint，它的自定义规则
 * 需要插件管线，而这条判据只需要扫文本；做成棘轮脚本与 `locale-formats:check` 同一套路。
 *
 * **为什么可以机械替换**：`pl-2 → ps-2`、`ml-auto → ms-auto`、`left-0 → start-0`、
 * `text-left → text-start`、`border-l → border-s`、`rounded-l → rounded-s` 在 LTR 下渲染完全相同
 * （这是 PRD 论证本 FR「不违反 R-UI-1」的关键论据）。所以棘轮只要求数目往下走，不要求一次改完。
 */

import { readFile, readdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join, relative, resolve } from "node:path";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const BASELINE_PATH = join(rootDir, "scripts", "logical-direction-baseline.json");
const SCAN_ROOTS = ["packages/ui/src", "packages/web/src"] as const;

/**
 * 物理方向工具类。**只认这几种形态**，避免误伤：
 * - 必须以类名字符串的形式出现（引号/空白/模板串边界），不匹配普通标识符；
 * - 分两条而不是一条：`pl-2`/`left-0` 这类**必须有取值**，而 `border-l`/`text-left`/`rounded-l`
 *   的裸写法本身就是类（1px 边框、对齐、单角圆角没有取值段）。写成一条会漏掉裸写法——
 *   自检第一次跑就抓到了这个缺口；
 * - 边界包含 `:`，因为 Tailwind 的**变体前缀**（`hover:pl-2`、`md:pr-3`、
 *   `@min-[1280px]:ml-2`、`data-inset:pl-7.5`）在冒号之后才是类名。第一版漏了这一类，
 *   实测 `data-inset:pl-7.5` 两边都看不见——判据自己先漏，棘轮就是摆设；
 * - `left-1/2`（居中定位）这类与方向无关的用法也会命中，统一迁移时人要看一眼：
 *   **棘轮只负责数字，判断仍归人**。
 */
const PHYSICAL_PATTERNS: readonly RegExp[] = [
  /(?:^|[\s"'`:])(?:-)?(?:pl|pr|ml|mr|left|right)-[a-z0-9.[\]/%-]+(?=[\s"'`]|$)/gu,
  /(?:^|[\s"'`:])(?:-)?(?:border-l|border-r|rounded-l|rounded-r|rounded-tl|rounded-tr|rounded-bl|rounded-br|text-left|text-right)(?:-[a-z0-9.[\]/%-]+)?(?=[\s"'`]|$)/gu,
];

export function countPhysicalDirectionClasses(source: string): number {
  // 剥掉注释：说明这条规则的注释本身不该被算成债务（`locale-formats` 那边同样的处理）。
  const withoutComments = source
    .replace(/\/\*[\s\S]*?\*\//gu, "")
    .replace(/(^|[^:])\/\/[^\n]*/gu, "$1");
  let total = 0;
  for (const pattern of PHYSICAL_PATTERNS) {
    total += (withoutComments.match(pattern) ?? []).length;
  }
  return total;
}

export function selfTest(): string[] {
  const failures: string[] = [];
  const expect = (condition: boolean, message: string): void => {
    if (!condition) failures.push(message);
  };

  // 该命中的
  expect(
    countPhysicalDirectionClasses('<div className="pl-2 ml-auto" />') === 2,
    "pl-2 与 ml-auto 应命中",
  );
  expect(
    countPhysicalDirectionClasses("<span className={`pr-1 ${x}`} />") === 1,
    "模板串里的 pr-1 应命中",
  );
  expect(
    countPhysicalDirectionClasses('<div className="border-l-2 rounded-r-md" />') === 2,
    "border-l-2 与 rounded-r-md 应命中",
  );
  expect(
    countPhysicalDirectionClasses('<div className="border-l border-r" />') === 2,
    "裸 border-l/border-r 也应命中",
  );
  expect(
    countPhysicalDirectionClasses('<div className="text-left left-4" />') === 2,
    "text-left 与 left-4 应命中",
  );

  // 不该命中的（logical 写法与无关标识符）
  expect(
    countPhysicalDirectionClasses('<div className="ps-2 ms-auto text-start start-4" />') === 0,
    "logical 写法不该命中",
  );
  expect(
    countPhysicalDirectionClasses("const pr = 1; const left = 2;") === 0,
    "普通标识符不该命中",
  );
  expect(
    countPhysicalDirectionClasses('<div className="flex px-2 py-1" />') === 0,
    "非方向类名不该命中",
  );
  expect(countPhysicalDirectionClasses("// 例如 pl-2 要改成 ps-2") === 0, "行注释里的示例不该命中");
  expect(countPhysicalDirectionClasses("/* ml-1 → ms-1 */") === 0, "块注释里的示例不该命中");

  return failures;
}

async function collectFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { recursive: true, withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    if (!entry.isFile() || !/\.(ts|tsx)$/u.test(entry.name)) continue;
    files.push(join(entry.parentPath ?? directory, entry.name));
  }
  return files;
}

async function scan(): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  for (const root of SCAN_ROOTS) {
    for (const file of await collectFiles(join(rootDir, root))) {
      const count = countPhysicalDirectionClasses(await readFile(file, "utf8"));
      if (count > 0) counts.set(relative(rootDir, file).replace(/\\/gu, "/"), count);
    }
  }
  return counts;
}

async function main(): Promise<number> {
  const selfTestFailures = selfTest();
  if (selfTestFailures.length > 0) {
    console.error("逻辑方向检查自检失败（判据本身不可信）：");
    for (const failure of selfTestFailures) console.error(`  - ${failure}`);
    return 1;
  }

  const counts = await scan();
  const total = [...counts.values()].reduce((sum, value) => sum + value, 0);

  if (process.argv.includes("--write-baseline")) {
    const sorted = Object.fromEntries([...counts.entries()].sort(([a], [b]) => a.localeCompare(b)));
    await writeFile(BASELINE_PATH, `${JSON.stringify(sorted, null, 2)}\n`, "utf8");
    console.log(`已写入基线：${counts.size} 个文件 / ${total} 处物理方向类名。`);
    return 0;
  }

  let baseline = new Map<string, number>();
  try {
    baseline = new Map(
      Object.entries(JSON.parse(await readFile(BASELINE_PATH, "utf8")) as Record<string, number>),
    );
  } catch {
    baseline = new Map();
  }

  const problems: string[] = [];
  for (const [file, count] of counts) {
    const allowed = baseline.get(file) ?? 0;
    if (count > allowed) {
      problems.push(
        `${file}：${count} 处（基线 ${allowed}）——新增了物理方向类名。` +
          "改用 logical：pl→ps、pr→pe、ml→ms、mr→me、left→start、right→end、border-l→border-s、rounded-l→rounded-s、text-left→text-start。",
      );
    } else if (count < allowed) {
      problems.push(
        `${file}：${count} 处（基线 ${allowed}）——已迁 ${allowed - count} 处，请跑 --write-baseline 收紧基线。`,
      );
    }
  }
  for (const file of baseline.keys()) {
    if (!counts.has(file)) problems.push(`${file}：已经没有物理方向类名，请从基线里删掉它。`);
  }

  if (problems.length > 0) {
    console.error(`✗ 逻辑方向与基线不一致（当前共 ${total} 处，${counts.size} 个文件）：`);
    for (const problem of problems.slice(0, 25)) console.error(`  - ${problem}`);
    if (problems.length > 25) console.error(`  …还有 ${problems.length - 25} 条`);
    return 1;
  }
  console.log(
    total === 0
      ? "✓ 逻辑方向：0 处物理方向类名（严格模式）——RTL 语言可以直接接进来。"
      : `✓ 逻辑方向：${total} 处已登记（${counts.size} 个文件），与基线一致，只允许减少。`,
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
