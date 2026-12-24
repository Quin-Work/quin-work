/**
 * 外部导入台账：记录 renderer 已成功落库的条目键，保证「检测 / 扫描」只展示新增项。
 *
 * 不是业务数据权威源：目标业务库（项目/自动化/记忆/技能）才是事实来源；台账只负责
 * 「别再重复展示同一条外部数据」。文件损坏按空台账处理（宁可多展示，不可拖垮整页）。
 */
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import type {
  ExternalImportCategoryId,
  ExternalImportCategoryItem,
  ExternalImportSourceId,
} from "@quin/shared";

/** 台账只服务非会话类目（会话导入走另一条落库链路，不记台账）。 */
export type ExternalImportLedgerCategory = Exclude<ExternalImportCategoryId, "sessions">;

interface ExternalImportLedgerFile {
  version: 1;
  entries: Record<string, number>;
}

/** 台账键：`${sourceId}:${category}:${itemKey}`，来源与类目之间互不串键。 */
export function externalImportLedgerKey(
  sourceId: ExternalImportSourceId,
  category: ExternalImportLedgerCategory,
  itemKey: string,
): string {
  return `${sourceId}:${category}:${itemKey}`;
}

/**
 * 读取台账文件。
 *
 * 文件不存在、不是合法 JSON、结构不对，一律按空台账处理；逐条丢弃非有限数字的值，
 * 只保留结构可信的条目——宁可多展示一条，也不让坏文件把整页检测拖垮。
 */
export async function readExternalImportLedger(
  filePath: string,
): Promise<Record<string, number>> {
  try {
    const parsed = JSON.parse(await readFile(filePath, "utf-8")) as Partial<ExternalImportLedgerFile>;
    if (parsed.version !== 1 || typeof parsed.entries !== "object" || parsed.entries === null) {
      return {};
    }
    const entries: Record<string, number> = {};
    for (const [key, value] of Object.entries(parsed.entries)) {
      if (typeof value === "number" && Number.isFinite(value)) {
        entries[key] = value;
      }
    }
    return entries;
  } catch {
    return {};
  }
}

/** 过滤掉台账里已提交的条目，只留下「新增」。 */
export function filterUncommittedItems<T extends ExternalImportCategoryItem>(
  items: readonly T[],
  ledger: Record<string, number>,
  sourceId: ExternalImportSourceId,
  category: ExternalImportLedgerCategory,
): T[] {
  return items.filter(
    (item) => ledger[externalImportLedgerKey(sourceId, category, item.key)] === undefined,
  );
}

/** 统计某来源+类目在台账里已提交的条数。 */
export function countCommittedForCategory(
  ledger: Record<string, number>,
  sourceId: ExternalImportSourceId,
  category: ExternalImportLedgerCategory,
): number {
  const prefix = `${sourceId}:${category}:`;
  return Object.keys(ledger).filter((key) => key.startsWith(prefix)).length;
}

/**
 * 提交串行化队列。
 *
 * `commitExternalImportLedger` 是「读 → 合并 → 写回」三步，本身不原子；
 * renderer 并行对多个类目提交时，两次调用会读到同一份旧台账，后写覆盖前写，
 * 先提交的键就会丢失。这里用模块级 promise 链把所有提交串行执行（跨 filePath 共享，
 * 实现简单且不会形成等待环）。队列尾端吞掉错误，避免一次失败阻塞后续提交。
 */
let commitChain: Promise<void> = Promise.resolve();

/**
 * 提交一批已落库的台账键，返回本次真正新增的键数。
 *
 * 原子写：先写同目录临时文件再 rename 覆盖，避免半截 JSON 把台账写坏；
 * 已存在的键不改写时间戳（保留首次提交时间）；write/rename 失败时清理临时文件。
 */
export function commitExternalImportLedger(
  filePath: string,
  entries: ReadonlyArray<{
    sourceId: ExternalImportSourceId;
    category: ExternalImportLedgerCategory;
    keys: readonly string[];
  }>,
): Promise<number> {
  const task = commitChain.then(() => commitExternalImportLedgerSerialized(filePath, entries));
  commitChain = task.then(
    () => undefined,
    () => undefined,
  );
  return task;
}

/** 串行执行体内核：调用方已确保同一时刻只有一个提交在读改写。 */
async function commitExternalImportLedgerSerialized(
  filePath: string,
  entries: ReadonlyArray<{
    sourceId: ExternalImportSourceId;
    category: ExternalImportLedgerCategory;
    keys: readonly string[];
  }>,
): Promise<number> {
  const ledger = await readExternalImportLedger(filePath);
  const now = Date.now();
  let added = 0;
  for (const entry of entries) {
    for (const key of entry.keys) {
      const fullKey = externalImportLedgerKey(entry.sourceId, entry.category, key);
      if (ledger[fullKey] === undefined) {
        ledger[fullKey] = now;
        added += 1;
      }
    }
  }
  if (added === 0) {
    return 0;
  }
  const payload: ExternalImportLedgerFile = { version: 1, entries: ledger };
  const tmpPath = `${filePath}.${process.pid}.${randomUUID()}.tmp`;
  await mkdir(dirname(filePath), { recursive: true });
  try {
    await writeFile(tmpPath, `${JSON.stringify(payload, null, 2)}\n`, "utf-8");
    await rename(tmpPath, filePath);
  } catch (error) {
    // 写入或重命名失败时清掉可能残留的临时文件，再向上抛出错误
    await rm(tmpPath, { force: true }).catch(() => undefined);
    throw error;
  }
  return added;
}
