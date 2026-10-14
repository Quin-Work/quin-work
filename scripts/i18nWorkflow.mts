/**
 * 翻译工作流的**纯逻辑**（PRD-Quin-Work.md FR-9.3）：清单构造、就地改写、导入校验。
 *
 * 与 `i18n-workflow.mts`（命令行入口）分开是因为源文件 400 行上限——
 * 而且分开之后这些函数可以被自检直接覆盖，不需要启动一个进程。
 *
 * 三件事刻意按「先校验、再落盘」的顺序做：
 * 1. **未知键直接拒**：拼错的键不会报错，只会让界面永远显示 id——那是最难查的一类问题，
 *    所以在入口就拦住，并列出全部非法键供一次改完。
 * 2. **占位符必须与源语言一致**：漏掉 `{count}` 的译文会让界面上原样露出参数，
 *    而「键都在」的检查完全发现不了它（与 `check-i18n-keys.mts` 同一口径）。
 * 3. **不改文件结构**：按 key 就地替换值（保留原有顺序与注释），而不是重新生成整个目录——
 *    重新生成会让一次翻译导入变成 400KB 的全文件 diff，评审时没人看得出来改了什么。
 */

export interface CatalogDefinition {
  /** 命令行里用的名字。 */
  id: string;
  label: string;
  localeFiles: Record<string, string>;
  /** 具名导出时用；缺省用 default。 */
  exportName?: string;
}

export const CATALOGS: readonly CatalogDefinition[] = [
  {
    id: "ui",
    label: "UI",
    localeFiles: {
      "en-US": "packages/ui/src/i18n/locales/en-US.ts",
      "zh-CN": "packages/ui/src/i18n/locales/zh-CN.ts",
    },
  },
  {
    exportName: "enUS",
    id: "cli",
    label: "CLI",
    localeFiles: {},
  },
];

export const BUNDLE_SCHEMA_VERSION = 1;

export interface BundleEntry {
  key: string;
  /** 源语言文本（翻译时的依据）。 */
  source: string;
  /** 已有译文；缺表示尚未翻译。 */
  target?: string;
  needs: "missing" | "empty" | "review";
}

export interface TranslationBundle {
  catalog: string;
  entries: BundleEntry[];
  exportedAt: string;
  schemaVersion: number;
  sourceLocale: string;
  targetLocale: string;
}

function placeholdersOf(value: string): string[] {
  return [...value.matchAll(/\{(\w+)\}/gu)].map((match) => match[1] as string).sort();
}

/** 从 catalog 文件文本里抽出全部键——用来证明「文本抽取」和模块导入看到的键一致。 */
export function extractCatalogKeys(text: string): Set<string> {
  const keys = new Set<string>();
  for (const match of text.matchAll(/^\s*("(?:[^"\\]|\\.)*")\s*:/gmu)) {
    keys.add(JSON.parse(match[1] as string) as string);
  }
  return keys;
}

/**
 * 就地替换某个键的值（保留键名、缩进、逗号与文件其余部分）。
 *
 * 值的字面量可能是同行（短值）或下一行（长值），两种都要吃得下——catalog 里两种写法都有。
 */
export function replaceCatalogValue(text: string, key: string, value: string): string {
  const escapedKey = JSON.stringify(key);
  const pattern = new RegExp(
    `(^[ \\t]*${escapeRegExp(escapedKey)}[ \\t]*:[ \\t\\r\\n]*?)("(?:[^"\\\\]|\\\\.)*")`,
    "mu",
  );
  if (!pattern.test(text)) {
    throw new Error(`catalog 里找不到键：${key}`);
  }
  return text.replace(pattern, (_all, prefix: string) => `${prefix}${JSON.stringify(value)}`);
}

/** 把新键插到同前缀的邻居之后；找不到邻居就放在结尾大括号之前。 */
export function insertCatalogEntry(text: string, key: string, value: string): string {
  const closingIndex = text.lastIndexOf("\n};");
  if (closingIndex < 0) throw new Error("catalog 文件结构不符合预期：找不到结尾的 `};`");

  const prefix = key.includes(".") ? key.slice(0, key.lastIndexOf(".")) : "";
  const neighbour = prefix
    ? [...extractCatalogKeys(text)].filter((candidate) => candidate.startsWith(`${prefix}.`)).at(-1)
    : undefined;

  const entry = renderEntry(key, value);
  if (neighbour === undefined) {
    return `${text.slice(0, closingIndex)}\n${entry}${text.slice(closingIndex)}`;
  }
  const neighbourPattern = new RegExp(
    `^[ \\t]*${escapeRegExp(JSON.stringify(neighbour))}[ \\t]*:[^\\n]*(?:\\r?\\n[ \\t]*"(?:[^"\\\\]|\\\\.)*",)?`,
    "mu",
  );
  const matched = neighbourPattern.exec(text);
  if (!matched) return `${text.slice(0, closingIndex)}\n${entry}${text.slice(closingIndex)}`;
  const insertAt = matched.index + matched[0].length;
  return `${text.slice(0, insertAt)}\n${entry}${text.slice(insertAt)}`;
}

/** 与既有书写风格一致：短条目同行，长条目值换行缩进四格。 */
function renderEntry(key: string, value: string): string {
  const inline = `  ${JSON.stringify(key)}: ${JSON.stringify(value)},`;
  if (inline.length <= 100 && !value.includes("\n")) return inline;
  return `  ${JSON.stringify(key)}:\n    ${JSON.stringify(value)},`;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
}

export interface ImportIssue {
  key: string;
  reason: string;
}

export interface ImportPlan {
  issues: ImportIssue[];
  /** 文件路径 → 处理后的文本；只在没有 issues 时才是可用的。 */
  files: Map<string, string>;
  updatedKeys: string[];
  insertedKeys: string[];
}

/**
 * 校验并规划导入。**纯函数**：只读输入、产出计划，由调用方决定要不要落盘。
 * 这样「--dry-run」与真实导入走的是同一条代码路径，不会出现「dry-run 过了但写盘炸了」。
 */
export function planImport(input: {
  bundle: TranslationBundle;
  catalog: CatalogDefinition;
  sourceEntries: Record<string, string>;
  targetEntries: Record<string, string>;
  targetFilePath: string;
  targetText: string;
}): ImportPlan {
  const issues: ImportIssue[] = [];
  const sourceKeys = new Set(Object.keys(input.sourceEntries));

  if (input.bundle.schemaVersion !== BUNDLE_SCHEMA_VERSION) {
    issues.push({ key: "*", reason: `schemaVersion 不支持：${input.bundle.schemaVersion}` });
  }
  if (input.bundle.catalog !== input.catalog.id) {
    issues.push({
      key: "*",
      reason: `清单属于 ${input.bundle.catalog}，却按 ${input.catalog.id} 导入`,
    });
  }

  let text = input.targetText;
  const updatedKeys: string[] = [];
  const insertedKeys: string[] = [];
  const seen = new Set<string>();

  for (const entry of input.bundle.entries) {
    if (seen.has(entry.key)) {
      issues.push({ key: entry.key, reason: "同一份清单里出现了重复键" });
      continue;
    }
    seen.add(entry.key);

    if (!sourceKeys.has(entry.key)) {
      issues.push({ key: entry.key, reason: "源语言里没有这个键（拼错了吗）" });
      continue;
    }
    const target = entry.target?.trim();
    if (!target) {
      // 未翻译的条目允许留在清单里（外部翻译常用「原样返回待办」的方式标记未完成），
      // 但导入时必须显式说明：空值会让界面渲染成一片空白。
      issues.push({ key: entry.key, reason: "译文为空" });
      continue;
    }
    const expected = placeholdersOf(entry.source).join(",");
    const actual = placeholdersOf(target).join(",");
    if (expected !== actual) {
      issues.push({
        key: entry.key,
        reason: `占位符不一致：源=[${expected}] 译文=[${actual}]`,
      });
      continue;
    }

    if (entry.key in input.targetEntries) {
      text = replaceCatalogValue(text, entry.key, target);
      updatedKeys.push(entry.key);
    } else {
      text = insertCatalogEntry(text, entry.key, target);
      insertedKeys.push(entry.key);
    }
  }

  const files = new Map<string, string>();
  if (issues.length === 0) files.set(input.targetFilePath, text);
  return { files, insertedKeys, issues, updatedKeys };
}

/** 自检：用微型样例证明导出选择、就地替换、插入与四类拒绝都真的成立。 */
export function selfTest(): string[] {
  const failures: string[] = [];
  const expect = (condition: boolean, message: string): void => {
    if (!condition) failures.push(message);
  };

  // extractCatalogKeys：两种书写风格都要认
  const fixture = [
    "const x: Record<string, string> = {",
    '  "a.b": "短值",',
    '  "a.c":',
    '    "很长的值",',
    "};",
  ].join("\n");
  const keys = extractCatalogKeys(fixture);
  expect(
    keys.size === 2 && keys.has("a.b") && keys.has("a.c"),
    "extractCatalogKeys 应认出两种写法",
  );

  // 替换（同行与换行两种）都要保留结构
  const replacedInline = replaceCatalogValue(fixture, "a.b", "新值");
  expect(replacedInline.includes('"a.b": "新值",'), "同行替换失败");
  const replacedWrapped = replaceCatalogValue(fixture, "a.c", "新长值");
  expect(replacedWrapped.includes('"a.c":\n    "新长值",'), "换行替换失败");
  expect(replacedInline.split("\n").length === fixture.split("\n").length, "替换不应改变行数");

  // 插入：插到同前缀邻居之后
  const inserted = insertCatalogEntry(fixture, "a.d", "另一个值");
  const indexOfC = inserted.indexOf('"a.c"');
  const indexOfD = inserted.indexOf('"a.d"');
  expect(indexOfD > indexOfC && indexOfD < inserted.indexOf("};"), "新键应插在同前缀邻居之后");

  // 四类拒绝 + 正常路径
  // 关键：`targetEntries` 必须与 `fixture` 文本**一致**，否则测的是自相矛盾的输入
  // （第一版就是这样，于是「更新」那条用例走了「插入」分支而失败）。
  const base = {
    catalog: CATALOGS[0] as CatalogDefinition,
    sourceEntries: { "a.b": "值 {x}", "a.c": "无占位符", "a.d": "新增键" },
    targetEntries: { "a.b": "短值", "a.c": "很长的值" },
    targetFilePath: "target.ts",
    targetText: fixture,
  };
  const bundle = (entries: BundleEntry[]): TranslationBundle => ({
    catalog: "ui",
    entries,
    exportedAt: new Date(0).toISOString(),
    schemaVersion: BUNDLE_SCHEMA_VERSION,
    sourceLocale: "en-US",
    targetLocale: "zh-CN",
  });

  expect(
    planImport({
      ...base,
      bundle: bundle([{ key: "nope", needs: "missing", source: "x", target: "y" }]),
    }).issues.length === 1,
    "未知键必须被拒",
  );
  expect(
    planImport({
      ...base,
      bundle: bundle([{ key: "a.c", needs: "missing", source: "无占位符", target: "  " }]),
    }).issues.length === 1,
    "空译文必须被拒",
  );
  expect(
    planImport({
      ...base,
      bundle: bundle([{ key: "a.b", needs: "missing", source: "值 {x}", target: "没有占位符" }]),
    }).issues.length === 1,
    "占位符不一致必须被拒",
  );
  expect(
    planImport({ ...base, bundle: { ...bundle([]), schemaVersion: 99 } }).issues.length === 1,
    "未知 schemaVersion 必须被拒",
  );
  const ok = planImport({
    ...base,
    bundle: bundle([{ key: "a.b", needs: "missing", source: "值 {x}", target: "新 {x}" }]),
  });
  expect(ok.issues.length === 0 && ok.updatedKeys.includes("a.b"), "已有键走更新路径");
  expect(ok.files.size === 1, "只有校验全过才产出落盘计划");
  expect(
    [...ok.files.values()][0]?.includes('"a.b": "新 {x}",') === true,
    "更新后的文本应包含新值",
  );

  const insertedPlan = planImport({
    ...base,
    bundle: bundle([{ key: "a.d", needs: "missing", source: "新增键", target: "新增译文" }]),
  });
  expect(
    insertedPlan.issues.length === 0 && insertedPlan.insertedKeys.includes("a.d"),
    "源语言有、目标语言没有的键走插入路径",
  );

  return failures;
}
