import { planModelUsageRecost } from "@quin/core";
import type { CapabilityPricing } from "@quin/shared/model-pricing";
import type { ModelUsageRecostRow, UsageStorePort } from "@quin/contracts";
import { createConfig } from "@quin/adapters/config";
import { openStartupSqliteSessionStore } from "@quin/adapters/storage";
import { getSessionDbPath } from "./app/session-store.js";

/**
 * 历史成本重算的执行者（PRD-Quin-Work.md FR-10.4）。
 *
 * 计划器（`@quin/core` 的 `planModelUsageRecost`）只回答"要写哪些行"，
 * 这里回答"读谁、写谁、写几行、有没有真的写"。拆开的理由和别的入口一样：
 * 计划是纯逻辑（靠测试钉），执行要碰库与 provider 定价（靠这层的返回值可观测）。
 *
 * 三条纪律：
 *
 * 1. **默认只出计划，写需要显式 `apply`**——改历史金额是不可逆动作，
 *    不能因为"命令跑起来了"就动数据（与 `quin memory sweep` 同一取舍）；
 * 2. **定价解析由调用方注入**：只有入口层知道用户给每个模型填了什么价（provider registry），
 *    bootstrap 不去猜"当前默认模型是哪家"，否则重算结果会随默认模型漂移；
 * 3. **结果要能解释"为什么这行没动"**：`skippedNoPricing` / `skippedNoUsage` / `unchanged`
 *    三分类分别对应"没配价""没 token""价格没变"，缺了任何一个都会让调用方把
 *    "没动"误读成"失败"。
 */

export interface RecostModelUsageInput {
  /** 该 workspace/账号可见的用量账本（生产是 SqliteSessionStore）。 */
  store: Pick<UsageStorePort, "listModelUsageForRecost" | "updateModelUsageCost">;
  /** 价格来源：provider registry 里用户填的价格。返回 undefined/null = 这个模型没有文本价。 */
  resolvePricing: (query: {
    providerId: string;
    modelId: string;
  }) => CapabilityPricing | null | undefined;
  /** 缺省只出计划；`true` 才真正写库。 */
  apply?: boolean;
  since?: number;
  until?: number;
  limit?: number;
}

export interface ModelUsageRecostReport {
  /** 是否真的写了库。`false` = 只读了一次（dry run）。 */
  applied: boolean;
  /** 扫过的行数（只含"记过 token"的行）。 */
  scanned: number;
  /** 这次算出新金额的行数：`applied` 时是已写入数，否则是待写入数。 */
  updated: number;
  /** 价格没变、金额也没变：不写。 */
  unchanged: number;
  /** 当前价格表里找不到这个模型（或它没有文本价）：保持原值不动。 */
  skippedNoPricing: number;
  /** 没有任何 token：重算改变不了它。 */
  skippedNoUsage: number;
}

export async function recostModelUsage(
  input: RecostModelUsageInput,
): Promise<ModelUsageRecostReport> {
  const rows: ModelUsageRecostRow[] = await input.store.listModelUsageForRecost({
    ...(input.limit === undefined ? {} : { limit: input.limit }),
    ...(input.since === undefined ? {} : { since: input.since }),
    ...(input.until === undefined ? {} : { until: input.until }),
  });

  const plan = planModelUsageRecost({ resolvePricing: input.resolvePricing, rows });
  const applied = input.apply === true;

  if (applied) {
    // 逐行写而不是拼一条多行语句：行数上限是 1 万，而每行都走同一条
    // `update ... where id = ?`，中途失败时**已写的行仍然是对的**（幂等，可重跑）。
    for (const update of plan.updates) {
      await input.store.updateModelUsageCost(update);
    }
  }

  return {
    applied,
    scanned: plan.scanned,
    skippedNoPricing: plan.skippedNoPricing,
    skippedNoUsage: plan.skippedNoUsage,
    unchanged: plan.unchanged,
    updated: plan.updates.length,
  };
}

export interface RecostQuinModelUsageOptions {
  env?: NodeJS.ProcessEnv;
  /** 已打开/已注入的账本：桌面 Host 有自己的 store 时走这条，CLI 自己开时留空。 */
  sessionStore?: Pick<UsageStorePort, "listModelUsageForRecost" | "updateModelUsageCost">;
  resolvePricing: RecostModelUsageInput["resolvePricing"];
  apply?: boolean;
  since?: number;
  until?: number;
  limit?: number;
}

export interface QuinModelUsageRecostReport extends ModelUsageRecostReport {
  /** 自己开库时记下实际路径，调用方能把它打给人看（排查"重算的是哪个库"）。 */
  dbPath?: string;
}

/**
 * CLI / 非桌面入口的成品动作：自己解析会话库路径、开库、算完关库。
 *
 * 与 `recostModelUsage` 的分工是"有没有账本所有权"：这条路径拥有 store，
 * 因此必须在 `finally` 里关掉——否则 Windows 上后续进程会撞上文件锁。
 */
export async function recostQuinModelUsage(
  options: RecostQuinModelUsageOptions,
): Promise<QuinModelUsageRecostReport> {
  const ownsStore = options.sessionStore === undefined;
  let store = options.sessionStore;
  let dbPath: string | undefined;
  if (!store) {
    const configResult = createConfig(options.env ? { env: options.env } : {});
    dbPath = getSessionDbPath(configResult);
    store = openStartupSqliteSessionStore({ dbPath });
  }

  try {
    const report = await recostModelUsage({
      apply: options.apply,
      limit: options.limit,
      resolvePricing: options.resolvePricing,
      since: options.since,
      store,
      until: options.until,
    });
    return dbPath === undefined ? report : { ...report, dbPath };
  } finally {
    if (ownsStore) closeIfClosable(store);
  }
}

/** 只在本路径自己开库时才关：注入进来的 store 归调用方管，替别人关是另一种越权。 */
function closeIfClosable(store: object): void {
  const candidate = store as { close?: () => void };
  if (typeof candidate.close === "function") candidate.close();
}
