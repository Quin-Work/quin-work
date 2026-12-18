import { supportsGitConfigCount, type GitVersion } from "./gitEnvironmentProvider.js";

// 产品 Git 子进程的统一加固，规则见 docs/git/architecture.md「Git 子进程安全调用约定」。
// core.fsmonitor 置空：自动查询不得执行仓库配置的 fsmonitor 脚本。
const PRODUCT_GIT_CONFIG_ARGS = ["-c", "core.fsmonitor="] as const;
// 输出 patch 时 Git 会执行 diff.<driver>.textconv，而 --no-ext-diff 只禁止 external diff，
// 因此两个参数必须同时带上；只带 --no-ext-diff 时，仓库里的 .gitattributes 与 .git/config 仍能启动命令。
const PATCH_OUTPUT_SUBCOMMANDS = new Set(["diff", "show", "log"]);
const PATCH_OUTPUT_GUARD_ARGS = ["--no-ext-diff", "--no-textconv"] as const;

// 自动与只读查询会对比工作树与 index，可能触发 .gitattributes 声明的 filter.<driver>.clean / process。
// 显式写操作（add / restore / commit / switch / push / worktree / apply）不在此集合中，保留正常 filter 流程。
const FILTER_DISABLED_SUBCOMMANDS = new Set([
  "status",
  "diff",
  "diff-files",
  "diff-index",
  "diff-tree",
  "show",
  "log",
]);
// --includes 防止 [include]/[includeIf] 隐藏配置；--name-only 只读键名，避免超大配置值触发截断绕过。
export const FILTER_CONFIG_DISCOVERY_ARGS = [
  "config",
  "--includes",
  "--null",
  "--name-only",
  "--get-regexp",
  "^filter\\..*\\.(clean|smudge|process|required)$",
] as const;
const FILTER_DRIVER_KEY_PREFIX = "filter.";
const GIT_CONFIG_INDEXED_ENV_PATTERN = /^GIT_CONFIG_(KEY|VALUE)_(\d+)$/i;

/**
 * 生成实际 spawn 的 argv：配置前缀在前，防护参数紧跟子命令，调用方参数保持不变。
 * 调用方不再自行声明这些参数，避免新增调用点漏加。
 *
 * 只按 args[0] 识别子命令。调用方不能在子命令前加全局选项（如 ["-c", "x=y", "diff"]）：
 * 此时 args[0] 为 "-c"，不在 PATCH_OUTPUT_SUBCOMMANDS 中，防护参数不会加上。
 * 新增会输出 patch 或执行 textconv 的子命令（如 diff-tree、format-patch、blame）时，必须加入 PATCH_OUTPUT_SUBCOMMANDS。
 */
export function buildProductGitArgs(args: readonly string[]): string[] {
  const [subcommand, ...rest] = args;
  if (subcommand === undefined) return [...PRODUCT_GIT_CONFIG_ARGS];
  const guard = PATCH_OUTPUT_SUBCOMMANDS.has(subcommand) ? PATCH_OUTPUT_GUARD_ARGS : [];
  return [...PRODUCT_GIT_CONFIG_ARGS, subcommand, ...guard, ...rest];
}

export function shouldDisableGitFilters(args: readonly string[]): boolean {
  const subcommand = args[0];
  return subcommand !== undefined && FILTER_DISABLED_SUBCOMMANDS.has(subcommand);
}

/**
 * 解析 `git config --includes --null --name-only --get-regexp` 输出的 filter 驱动名。
 * Git 会把 section 与 variable 归一为小写，但 driver 名（subsection）保留原大小写且允许含 '.' 或 '='。
 * 遇到非预期格式返回 null，由调用方 fail-closed。
 */
export function parseGitFilterDriverNames(stdout: string): string[] | null {
  const drivers = new Set<string>();
  for (const rawKey of stdout.split("\0")) {
    if (rawKey.length === 0) {
      continue;
    }

    const lastDot = rawKey.lastIndexOf(".");
    if (
      !rawKey.toLowerCase().startsWith(FILTER_DRIVER_KEY_PREFIX) ||
      lastDot < FILTER_DRIVER_KEY_PREFIX.length
    ) {
      return null;
    }

    drivers.add(rawKey.slice(FILTER_DRIVER_KEY_PREFIX.length, lastDot));
  }

  return [...drivers];
}

export function buildDisabledFilterConfigEntries(
  drivers: readonly string[],
): Array<readonly [string, string]> {
  const entries: Array<readonly [string, string]> = [];
  for (const driver of drivers) {
    // 同时置空 clean/process/smudge 并将 required 设为 false，
    // 防止 required=true 导致只读 status/diff 以退出码 128 失败。
    entries.push([`filter.${driver}.clean`, ""]);
    entries.push([`filter.${driver}.process`, ""]);
    entries.push([`filter.${driver}.smudge`, ""]);
    entries.push([`filter.${driver}.required`, "false"]);
  }
  return entries;
}

export type FilterOverrideInjection =
  | {
      ok: true;
      envEntries: Array<readonly [string, string]>;
      configArgs: string[];
    }
  | {
      ok: false;
      error: string;
    };

export function buildFilterOverrideInjection(
  drivers: readonly string[],
  gitVersion: GitVersion | null | undefined,
): FilterOverrideInjection {
  if (drivers.length === 0) {
    return { ok: true, envEntries: [], configArgs: [] };
  }

  const entries = buildDisabledFilterConfigEntries(drivers);
  if (supportsGitConfigCount(gitVersion)) {
    // Git >= 2.31 支持 GIT_CONFIG_COUNT：键和值放在独立环境变量中，
    // 避免 `-c key=value` 按首个 `=` 切分导致含 `=` 的 driver 名绕过，也避免 Windows 命令行长度限制。
    return { ok: true, envEntries: entries, configArgs: [] };
  }

  // Git < 2.31 会忽略 GIT_CONFIG_COUNT，只能回退到 `-c`；含 `=` 的 driver 名无法安全表达，必须 fail-closed。
  if (drivers.some((driver) => driver.includes("="))) {
    return {
      ok: false,
      error:
        "Refusing to run read-only Git command: filter driver name contains '=' and Git < 2.31 does not support GIT_CONFIG_COUNT.",
    };
  }

  return {
    ok: true,
    envEntries: [],
    configArgs: entries.flatMap(([key, value]) => ["-c", `${key}=${value}`]),
  };
}

/**
 * 将配置覆写追加到环境变量的 GIT_CONFIG_COUNT 序列中。
 * 大小写无关地读取并规整已有 GIT_CONFIG_* 变量，避免 Windows 上产生异大小写重复键。
 */
export function mergeGitConfigEnv(
  baseEnv: NodeJS.ProcessEnv,
  entries: ReadonlyArray<readonly [string, string]>,
): NodeJS.ProcessEnv {
  if (entries.length === 0) {
    return baseEnv;
  }

  let existingCount = 0;
  const existingKeys = new Map<number, string>();
  const existingValues = new Map<number, string>();
  const env: NodeJS.ProcessEnv = {};

  for (const [key, value] of Object.entries(baseEnv)) {
    const upper = key.toUpperCase();
    if (upper === "GIT_CONFIG_COUNT") {
      if (typeof value === "string" && /^\d+$/.test(value)) {
        existingCount = Number.parseInt(value, 10);
      }
      continue;
    }

    const indexedMatch = key.match(GIT_CONFIG_INDEXED_ENV_PATTERN);
    if (indexedMatch) {
      const kind = indexedMatch[1]!.toUpperCase();
      const index = Number.parseInt(indexedMatch[2]!, 10);
      if (typeof value === "string") {
        if (kind === "KEY") {
          existingKeys.set(index, value);
        } else {
          existingValues.set(index, value);
        }
      }
      continue;
    }

    env[key] = value;
  }

  const combined: Array<readonly [string, string]> = [];
  for (let index = 0; index < existingCount; index += 1) {
    const existingKey = existingKeys.get(index);
    const existingValue = existingValues.get(index);
    if (existingKey !== undefined && existingValue !== undefined) {
      combined.push([existingKey, existingValue]);
    }
  }
  combined.push(...entries);

  env.GIT_CONFIG_COUNT = String(combined.length);
  combined.forEach(([configKey, configValue], index) => {
    env[`GIT_CONFIG_KEY_${index}`] = configKey;
    env[`GIT_CONFIG_VALUE_${index}`] = configValue;
  });

  return env;
}

export function mergeCommandEnv(
  baseEnv: NodeJS.ProcessEnv,
  overrideEnv: NodeJS.ProcessEnv | undefined,
): NodeJS.ProcessEnv {
  if (!overrideEnv) {
    return baseEnv;
  }

  const overrideUpperKeys = new Set(Object.keys(overrideEnv).map((key) => key.toUpperCase()));
  const merged: NodeJS.ProcessEnv = {};
  for (const [key, value] of Object.entries(baseEnv)) {
    if (overrideUpperKeys.has(key.toUpperCase())) {
      continue;
    }
    merged[key] = value;
  }
  return {
    ...merged,
    ...overrideEnv,
  };
}
