/**
 * 逻辑方向迁移工具（PRD-Luan-Work.md FR-9.5 的「逐步迁移」那一半）。
 *
 *   node --import tsx scripts/logical-migrate.mts <文件…>
 *
 * `logical-direction:check` 负责**测量**，这个脚本负责**改**——两者共享同一套判据边界
 * （类名必须出现在引号/空白边界上），所以不会把普通标识符当成类名。
 *
 * **只做配对安全的映射**：`pl→ps`、`pr→pe`、`ml→ms`、`mr→me`、`border-l→border-s`、
 * `rounded-l→rounded-s`（及四角）、`text-left→text-start`。这些在 LTR 下渲染完全相同，
 * 这是 PRD 论证本 FR「不违反 R-UI-1」的关键论据。
 *
 * **`left-*` / `right-*` 刻意不在自动映射里**：`left-1/2 -translate-x-1/2` 这类居中定位
 * 与方向无关，机械替换成 `start-1/2` 而不同时翻 translate，会让 RTL 下偏离中心。
 * 剩下的这类只能人看一个改一个——脚本宁可少做，也不做会改错的那种。
 */

import { readFile, writeFile } from "node:fs/promises";

const MAPPINGS: readonly (readonly [string, string])[] = [
  ["pl", "ps"],
  ["pr", "pe"],
  ["ml", "ms"],
  ["mr", "me"],
  ["border-l", "border-s"],
  ["border-r", "border-e"],
  ["rounded-tl", "rounded-ss"],
  ["rounded-tr", "rounded-se"],
  ["rounded-bl", "rounded-bs"],
  ["rounded-br", "rounded-ee"],
  ["rounded-l", "rounded-s"],
  ["rounded-r", "rounded-e"],
  ["text-left", "text-start"],
  ["text-right", "text-end"],
];

/** 与 check 脚本同源：类名出现在引号/反引号/空白**或变体前缀的冒号**之后
 *  （`hover:pl-2`、`md:pr-3`、`@min-[1280px]:ml-2`、`data-inset:pl-7.5`）。
 *  冒号是第一版漏掉的那一类——判据看不见，迁移自然也碰不到。用普通字符串而非模板串：
 *  模板串里出现反引号会把它自己提前闭合（第一版就是这么写崩的）。 */
const BOUNDARY = "(^|[\\s\"'`:])(-?)";
const CLOSER = "(?=[\\s\"'`]|$)";
const VALUE = "[a-z0-9.[\\]/%-]+";

export function migrateSource(source: string): { changes: number; text: string } {
  let text = source;
  let changes = 0;
  for (const [from, to] of MAPPINGS) {
    const withValue = new RegExp(BOUNDARY + from + "-(" + VALUE + ")", "gu");
    text = text.replace(withValue, (_all, head: string, minus: string, value: string) => {
      changes += 1;
      return `${head}${minus}${to}-${value}`;
    });
    // 裸写法（`border-l`、`text-left`）没有取值段，单独一条。
    const bare = new RegExp(BOUNDARY + from + CLOSER, "gu");
    text = text.replace(bare, (_all, head: string, minus: string) => {
      changes += 1;
      return `${head}${minus}${to}`;
    });
  }
  return { changes, text };
}

async function main(): Promise<number> {
  const files = process.argv.slice(2);
  if (files.length === 0) {
    console.error("用法：node --import tsx scripts/logical-migrate.mts <文件…>");
    return 2;
  }
  let total = 0;
  for (const file of files) {
    const text = await readFile(file, "utf8");
    const migrated = migrateSource(text);
    if (migrated.changes === 0) {
      console.log(`0    ${file}`);
      continue;
    }
    await writeFile(file, migrated.text, "utf8");
    total += migrated.changes;
    console.log(`${String(migrated.changes).padStart(3)}  ${file}`);
  }
  console.log(`合计 ${total} 处；接着跑 oxfmt、typecheck、逻辑方向检查与门禁。`);
  return 0;
}

const invoked = process.argv[1]?.replace(/\\/gu, "/") ?? "";
if (invoked.endsWith("/logical-migrate.mts")) {
  process.exitCode = await main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    return 1;
  });
}
