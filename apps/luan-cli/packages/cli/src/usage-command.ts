import { writeFile } from "node:fs/promises";

import {
  exportLuanModelUsage,
  recostLuanModelUsage,
  startProcessProviderRegistryRuntime,
  type LuanModelUsageExportResult,
  type LuanModelUsageRecostReport,
} from "@luan/bootstrap";
import type { RunContext, GlobalOptions } from "@luan/shared-types";

import type { CliEnv } from "./env.js";

const DEFAULT_RECOST_LIMIT = 10_000;
const MAX_RECOST_LIMIT = 1_000_000;

/** 时间边界三种状态：没给（undefined）、合法（number）、非法（null）。 */
type TimeBoundary = number | null | undefined;

/**
 * `luan usage recost` —— 用当前价格表重算历史成本（PRD-Luan-Work.md FR-10.4）。
 *
 * 为什么需要这个命令：价格是用户随时会改的东西（填错单价、provider 调价、换币种），
 * 而历史账本里的金额是"按当时那份价格算出来的"。改完之后面板上的口径与事实不符，
 * 而 token 用量一个字都没错——重算就是拿同一份 token 事实重跑一遍算术，
 * **不动 token、不动时间戳**。
 *
 * 三条产品判断：
 *
 * 1. **默认 dry run**：改历史金额不可逆，`--apply` 才写（同 `luan memory sweep`）；
 * 2. **价格表读不到就别装作算过**：拿不到 provider 定价时直接失败退出，
 *    否则满屏"无价格"会被读成"重算没效果"；
 * 3. **统计要说清"为什么这行没动"**：待重算 / 价格未变 / 无价格 / 无 token 四分类，
 *    与面板上的口径同源。
 */

export const USAGE_COMMAND_USAGE = `Usage:
  luan usage recost [--apply] [--since <time>] [--until <time>] [--limit <n>] [--json]
  luan usage export [--what text|media] [--format csv|json] [--since <time>] [--until <time>]
                    [--limit <n>] [--out <path>] [--json]

子命令:
  recost   用当前价格表重算历史成本金额（token 用量与时间戳保持不变）
  export   导出成本明细（FR-10.11）；账本原样导出，不重算、不补价

选项:
  --apply          仅 recost：真正写入金额；缺省只出计划（dry run，不写库）
  --what <kind>    仅 export：text（模型账本，缺省）或 media（媒体用量，单位各不相同）
  --format <fmt>   仅 export：csv 或 json
  --out <path>     仅 export：写到文件；用「-」或省略则打到 stdout
  --since <time>   只处理这段时间之后开始的行（毫秒时间戳或 ISO-8601）
  --until <time>   只处理这段时间之前开始的行（毫秒时间戳或 ISO-8601）
  --limit <n>      本次最多处理多少行，默认 ${DEFAULT_RECOST_LIMIT}
  --json           输出机器可读 JSON`;

export interface UsageCommandFlags {
  apply?: boolean;
  format?: string;
  what?: string;
  json: boolean;
  limit?: string;
  out?: string;
  since?: string;
  until?: string;
}

export interface UsageCommandDependencies {
  /** 注入点：测试与桌面 Host 复用同一套动作，但不另起一个 provider runtime。 */
  env?: CliEnv;
  exportUsage?: typeof exportLuanModelUsage;
  recost?: typeof recostLuanModelUsage;
  startProviderRegistryRuntime?: typeof startProcessProviderRegistryRuntime;
}

export async function runUsageCommand(
  ctx: RunContext,
  _options: GlobalOptions,
  deps: UsageCommandDependencies,
  rest: readonly string[],
  flags: UsageCommandFlags,
): Promise<number> {
  const subcommand = rest[0];
  if (subcommand !== "recost" && subcommand !== "export") {
    ctx.stderr.write(`${subcommand ? `未知子命令：${subcommand}\n` : ""}${USAGE_COMMAND_USAGE}\n`);
    return 1;
  }

  const since = parseTimeBoundary(flags.since);
  const until = parseTimeBoundary(flags.until);
  const limit = parseLimit(flags.limit);
  if (since === null || until === null) {
    ctx.stderr.write(`--since / --until 需要毫秒时间戳或 ISO-8601 时间\n${USAGE_COMMAND_USAGE}\n`);
    return 1;
  }
  if (limit === null) {
    ctx.stderr.write(`--limit 需要 1-${MAX_RECOST_LIMIT} 之间的整数\n${USAGE_COMMAND_USAGE}\n`);
    return 1;
  }

  // 导出是只读动作：**不需要**价格表，所以先于 provider runtime 分流——
  // 拿不到价格也不该妨碍"把账本原样拿走"。
  if (subcommand === "export") {
    const format = flags.format === undefined ? "csv" : flags.format.trim().toLowerCase();
    if (format !== "csv" && format !== "json") {
      ctx.stderr.write(
        `--format 只支持 csv 或 json（收到：${flags.format}）\n${USAGE_COMMAND_USAGE}\n`,
      );
      return 1;
    }
    const what = flags.what?.trim().toLowerCase() ?? "text";
    if (what !== "text" && what !== "media") {
      ctx.stderr.write(`--what 只支持 text 或 media（收到：${flags.what}）
${USAGE_COMMAND_USAGE}
`);
      return 1;
    }
    try {
      const result = await (deps.exportUsage ?? exportLuanModelUsage)({
        env: deps.env ?? process.env,
        format,
        kind: what,
        limit,
        ...(since === undefined ? {} : { since }),
        ...(until === undefined ? {} : { until }),
      });
      return await writeExport(ctx, result, flags);
    } catch (error) {
      ctx.stderr.write(`导出失败：${error instanceof Error ? error.message : String(error)}\n`);
      return 1;
    }
  }

  const env = deps.env ?? process.env;
  // 价格只有 provider registry 知道（builtin、个人配置与账号三层合并后的结果）。
  // 起不来就直接失败：一份错价比重算没跑更难发现。
  const startRuntime = deps.startProviderRegistryRuntime ?? startProcessProviderRegistryRuntime;
  let runtime: Awaited<ReturnType<typeof startRuntime>>;
  try {
    runtime = await startRuntime(env, { standalone: {} });
  } catch (error) {
    ctx.stderr.write(
      `无法读取价格表：${error instanceof Error ? error.message : String(error)}\n` +
        '先确认模型 provider 配置可读（例如 `luan -p "/model"` 能看到模型列表）后再重试。\n',
    );
    return 1;
  }

  try {
    const report = await (deps.recost ?? recostLuanModelUsage)({
      apply: flags.apply === true,
      env,
      limit,
      resolvePricing: ({ modelId, providerId }) =>
        runtime.runtime.registryService.getModel(providerId, modelId)?.config.pricing,
      ...(since === undefined ? {} : { since }),
      ...(until === undefined ? {} : { until }),
    });
    writeReport(ctx, report, flags.json);
    return 0;
  } catch (error) {
    ctx.stderr.write(`重算失败：${error instanceof Error ? error.message : String(error)}\n`);
    return 1;
  } finally {
    runtime.dispose();
  }
}

/** `--json` 与人类输出同源：两者渲染的是同一份报告，不存在"JSON 里有、人看不到"的字段。 */
function writeReport(ctx: RunContext, report: LuanModelUsageRecostReport, json: boolean): void {
  if (json) {
    ctx.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    return;
  }
  if (report.dbPath) ctx.stdout.write(`账本：${report.dbPath}\n`);
  ctx.stdout.write(
    `扫描 ${report.scanned} 行：待重算 ${report.updated}、价格未变 ${report.unchanged}、` +
      `无价格 ${report.skippedNoPricing}、无 token ${report.skippedNoUsage}\n`,
  );
  if (report.updated === 0) {
    ctx.stdout.write("没有需要重算的行：当前价格表与账本上的金额一致。\n");
  } else if (report.applied) {
    ctx.stdout.write(`已写入 ${report.updated} 行金额；token 用量与时间戳未改动。\n`);
  } else {
    ctx.stdout.write(`这是计划（dry run）：加 --apply 才会写入这 ${report.updated} 行。\n`);
  }
  if (report.skippedNoPricing > 0) {
    ctx.stdout.write(
      `其中 ${report.skippedNoPricing} 行在当前价格表里找不到对应模型（或该模型没填文本价），` +
        "保持原值未动。\n",
    );
  }
}

function parseTimeBoundary(raw: string | undefined): TimeBoundary {
  if (raw === undefined) return undefined;
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  // 纯数字按毫秒时间戳读；其余按 ISO-8601 交给 Date.parse，失败即非法。
  if (/^\d+$/u.test(trimmed)) return Number(trimmed);
  const parsed = Date.parse(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseLimit(raw: string | undefined): number | null {
  if (raw === undefined) return DEFAULT_RECOST_LIMIT;
  const trimmed = raw.trim();
  if (!/^\d+$/u.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return parsed >= 1 && parsed <= MAX_RECOST_LIMIT ? parsed : null;
}

/**
 * 写出导出结果（FR-10.11）。
 *
 * `--out -` 或省略 = 打到 stdout；给了路径就写文件。两种情况下都**只在 stderr 打摘要**：
 * stdout 上的正文必须干净，否则 `luan usage export > costs.csv` 会把摘要混进 CSV。
 */
async function writeExport(
  ctx: RunContext,
  result: LuanModelUsageExportResult,
  flags: UsageCommandFlags,
): Promise<number> {
  const target = flags.out?.trim();
  if (target === undefined || target === "" || target === "-") {
    ctx.stdout.write(result.content);
  } else {
    await writeFile(target, result.content, "utf8");
  }

  if (flags.json) {
    // 机器可读摘要：行数、格式、目标文件与是否可能被截断。
    ctx.stdout.write(
      `${JSON.stringify(
        {
          contentWritten:
            target === undefined || target === "" || target === "-" ? "stdout" : target,
          format: result.format,
          kind: result.kind,
          rowCount: result.rowCount,
          truncated: result.truncated,
        },
        null,
        2,
      )}\n`,
    );
    return 0;
  }

  ctx.stderr.write(
    `已导出 ${result.rowCount} 行（${result.kind}/${result.format}）` +
      (target === undefined || target === "" || target === "-" ? "\n" : ` → ${target}\n`),
  );
  if (result.truncated) {
    // 取满就是"可能还有"：必须提醒，否则用户会以为拿到了全部明细。
    ctx.stderr.write(
      `注意：已达到本次上限（${result.rowCount} 行），可能还有更早的记录未导出。` +
        "请用 --since/--until 缩小时间窗，或提高 --limit。\n",
    );
  }
  return 0;
}
