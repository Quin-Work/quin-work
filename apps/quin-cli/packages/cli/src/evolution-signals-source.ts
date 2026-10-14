import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { queryEvolutionSignals, type EvolutionSignals } from "@quin/adapters/storage";
import { resolveQuinDataDir } from "@quin/shared/legacy-import";
import type { CliEnv } from "./env.js";

/**
 * 进化信号的取数入口（`signals` / `propose` / `cycle` 共用）。
 *
 * 抽出来的原因很实际：三个子命令都要"打开只读会话库 → 按窗口聚合"，
 * 各写一遍必然漂移（一个忘记 `readOnly`、一个忘记 close），而这是个**只读**入口，
 * 漂移的代价是悄悄写用户的库。
 */

/** 只用到 `prepare`，与 `node:sqlite` 的 `DatabaseSync` 结构兼容。 */
export type EvolutionSignalsDatabase = Parameters<typeof queryEvolutionSignals>[0];

export interface EvolutionSignalsSourceDependencies {
  env?: CliEnv;
  homedir?: () => string;
  now?: () => Date;
  openDatabase?: (path: string) => EvolutionSignalsDatabase;
}

export const DAY_MS = 86_400_000;
export const DEFAULT_DAYS = 7;
export const MAX_DAYS = 365;

export function resolveSignalsDbPath(deps: EvolutionSignalsSourceDependencies): string {
  const env = deps.env ?? process.env;
  const home = (deps.homedir ?? homedir)();
  return resolve(join(resolveQuinDataDir(env, home), "cli", "db", "db.sqlite"));
}

export function defaultOpenDatabase(path: string): EvolutionSignalsDatabase {
  // 不能用 `createRequire(import.meta.url)`：桌面的 CLI 打包产物是 CJS，
  // `import.meta.url` 在那里是 undefined，模块加载即抛
  //「The argument 'filename' must be a file URL object…」——**整个 bundle 起不来**
  // （踩过一次：桌面端本地数据库准备子进程因此全线失败）。
  // `process.getBuiltinModule` 是仓库既有做法（bootstrap 里加载 node:sea 同款），同步且与模块格式无关。
  const { DatabaseSync } = getNodeSqlite();
  return new DatabaseSync(path, { readOnly: true });
}

function getNodeSqlite(): typeof import("node:sqlite") {
  const getBuiltinModule = process.getBuiltinModule as
    | ((id: "node:sqlite") => typeof import("node:sqlite"))
    | undefined;
  if (!getBuiltinModule) throw new Error("process.getBuiltinModule is unavailable");
  return getBuiltinModule("node:sqlite");
}

export function resolveDays(raw: string | undefined): number | undefined {
  if (raw === undefined) return DEFAULT_DAYS;
  if (!/^\d+$/u.test(raw.trim())) return undefined;
  const parsed = Number(raw.trim());
  return parsed >= 1 && parsed <= MAX_DAYS ? parsed : undefined;
}

export function resolveWindow(input: { days: number; now: () => Date }): {
  since: number;
  until: number;
  days: number;
} {
  const until = input.now().getTime();
  return { days: input.days, since: until - input.days * DAY_MS, until };
}

export interface EvolutionSignalsReadResult {
  ok: true;
  signals: EvolutionSignals;
}

export interface EvolutionSignalsReadFailure {
  ok: false;
  message: string;
}

/**
 * 按**显式窗口**读信号（效果度量要"应用前后各一段"）。
 *
 * 与 `readEvolutionSignals` 共用同一个只读入口，避免第二个打开数据库的地方（`readOnly` 之类的细节最容易在这里漏）。
 */
export function readEvolutionSignalsInWindow(input: {
  deps: EvolutionSignalsSourceDependencies;
  window: { since: number; until: number };
}): EvolutionSignalsReadResult | EvolutionSignalsReadFailure {
  return readWithWindow(input.deps, input.window);
}

/** 读信号：库不存在/读失败都返回可展示的失败，而不是抛异常给上层拼字符串。 */
export function readEvolutionSignals(input: {
  deps: EvolutionSignalsSourceDependencies;
  days: number;
}): EvolutionSignalsReadResult | EvolutionSignalsReadFailure {
  const now = input.deps.now ?? (() => new Date());
  return readWithWindow(input.deps, resolveWindow({ days: input.days, now }));
}

function readWithWindow(
  deps: EvolutionSignalsSourceDependencies,
  window: { since: number; until: number },
): EvolutionSignalsReadResult | EvolutionSignalsReadFailure {
  const dbPath = resolveSignalsDbPath(deps);
  if (!existsSync(dbPath)) {
    return {
      message: `找不到用量数据库：${dbPath}\n先运行一次会话（或确认数据目录位置）后再试。`,
      ok: false,
    };
  }
  let database: EvolutionSignalsDatabase | undefined;
  try {
    database = (deps.openDatabase ?? defaultOpenDatabase)(dbPath);
    return { ok: true, signals: queryEvolutionSignals(database, window) };
  } catch (error) {
    return {
      message: `读取进化信号失败：${error instanceof Error ? error.message : String(error)}`,
      ok: false,
    };
  } finally {
    database?.close();
  }
}
