import { existsSync, readFileSync, watch } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import {
  USAGE_STATS_INVALIDATED_CHANNEL,
  type AppUsageRequest,
  type AppUsageSnapshot,
} from "@quin/shared";
import type { IBroadcastService } from "../broadcast/broadcast.js";
import { createServiceLogger, type ServiceLogger } from "../logger/serviceLogger.js";
import { getDataBaseDir } from "../paths.js";
import type { IUsageStatsService } from "./usageStats.js";

/** CLI 默认库名；自定义 `storage.sessionDbPath` 会覆盖它。 */
const DEFAULT_DB_FILE_NAME = "db.sqlite";
/** SQLite 的伴随文件：WAL 模式下真实写入常落在 -wal，主文件可能长时间不变。 */
const DB_SIDECAR_SUFFIXES = ["-wal", "-shm", "-journal"] as const;

/** 原插件口径：写库后先静默 300ms，避免一次 turn 的多次写入打出多条通知。 */
export const APP_USAGE_INVALIDATION_DEBOUNCE_MS = 300;
/** 限频：两次通知至少间隔 1.5s，最坏 ≈ 300ms + 1500ms 落到 2s 内。 */
export const APP_USAGE_INVALIDATION_RATE_LIMIT_MS = 1_500;

/** 目录监听器句柄；`close` 用于释放 fs.watch。 */
export interface AppUsageDirWatcher {
  close(): void;
}

export interface AppUsageInvalidationWatcherOptions {
  debounceMs?: number;
  rateLimitMs?: number;
  now?: () => number;
  /** 显式数据库路径（测试注入）；缺省按 env / CLI 配置 / 默认数据目录推导。 */
  databasePaths?: readonly string[];
  /** 路径存在性判定（测试注入）；缺省 `fs.existsSync`。 */
  pathExists?: (path: string) => boolean;
  /** 目录监听工厂（测试注入）；缺省 `fs.watch`。 */
  watchDir?: (dir: string, listener: (fileName: string | null) => void) => AppUsageDirWatcher;
  env?: Record<string, string | undefined>;
  homeDir?: string;
  dataBaseDir?: string;
  logger?: ServiceLogger;
}

export interface AppUsageInvalidationWatcher {
  /**
   * 幂等启动：记录回调并尝试挂上目录监听。已有 watcher 时不再重复挂载；
   * 目录当时还不存在时返回 false，调用方可稍后再次 start 自愈。
   */
  start(onInvalidate: () => void): boolean;
  /** 清理定时器与所有 fs.watch 句柄；幂等。 */
  dispose(): void;
}

/** `~` 只按 CLI 的口径展开到 home，不使用 dataBaseDir（CLI resolvePath 的行为）。 */
function expandHomePath(value: string, homeDir: string): string {
  return value.startsWith("~/") ? join(homeDir, value.slice(2)) : resolve(value);
}

/** 读取 CLI config.json 的 `storage.sessionDbPath`；文件缺失/损坏都按未配置处理。 */
function readConfiguredSessionDbPath(configPath: string): string | undefined {
  try {
    if (!existsSync(configPath)) return undefined;
    const parsed: unknown = JSON.parse(readFileSync(configPath, "utf8"));
    if (typeof parsed !== "object" || parsed === null) return undefined;
    const storage = (parsed as { storage?: unknown }).storage;
    if (typeof storage !== "object" || storage === null) return undefined;
    const value = (storage as { sessionDbPath?: unknown }).sessionDbPath;
    return typeof value === "string" && value.trim() ? value.trim() : undefined;
  } catch {
    return undefined;
  }
}

/**
 * 推导可能承载 usage 账本的 SQLite 路径。
 *
 * CLI 的数据库默认在 `~/.quin/cli/db/db.sqlite`，但可被三处覆盖：
 * `QUIN_SESSION_DB_PATH` / `QUIN_SESSION_DB` 环境变量、CLI config.json 的
 * `storage.sessionDbPath`、以及 `QUIN_DATA_BASE_DIR` 挪动后的数据根。
 * 与 `modelTrajectoryFileTail` 一样同时尝试 home 与 dataBaseDir 两个根，避免
 * 桌面把 `.quin` 放到别处时 Host 监听不到。
 */
export function resolveAppUsageDatabasePaths(
  options: Pick<
    AppUsageInvalidationWatcherOptions,
    "env" | "homeDir" | "dataBaseDir" | "databasePaths"
  > = {},
): string[] {
  if (options.databasePaths) return [...options.databasePaths];

  const env = options.env ?? process.env;
  const homeDir = options.homeDir ?? homedir();
  const dataBaseDir = options.dataBaseDir ?? getDataBaseDir();
  const paths = new Set<string>();

  for (const key of ["QUIN_SESSION_DB_PATH", "QUIN_SESSION_DB"]) {
    const value = env[key]?.trim();
    if (value) paths.add(expandHomePath(value, homeDir));
  }

  const cliRoots = new Set([join(homeDir, ".quin", "cli"), join(dataBaseDir, ".quin", "cli")]);
  for (const root of cliRoots) {
    paths.add(join(root, "db", DEFAULT_DB_FILE_NAME));
    const configured = readConfiguredSessionDbPath(join(root, "config.json"));
    if (configured) paths.add(expandHomePath(configured, homeDir));
  }

  return [...paths];
}

/** fs.watch 给出的文件名是否属于任一候选库（含 WAL/SHM/journal 伴随文件）。 */
export function isAppUsageDbFile(
  fileName: string,
  baseNames: ReadonlySet<string>,
): boolean {
  for (const baseName of baseNames) {
    if (fileName === baseName) return true;
    if (DB_SIDECAR_SUFFIXES.some((suffix) => fileName === `${baseName}${suffix}`)) return true;
  }
  return false;
}

function defaultWatchDir(log: ServiceLogger) {
  return (dir: string, listener: (fileName: string | null) => void): AppUsageDirWatcher => {
    const watcher = watch(dir, { persistent: false }, (_eventType, fileName) => {
      listener(fileName === null ? null : fileName.toString());
    });
    watcher.on("error", (error) => {
      log.warn(undefined, "用量数据库目录监听异常", {
        dir,
        error: error instanceof Error ? error.message : String(error),
      });
    });
    return watcher;
  };
}

/**
 * 监听 agent 用量库的写入并按「debounce 300ms + 限频 1.5s」回调。
 *
 * 只目录监听、不轮询：页面不可见时也不产生任何周期任务。
 * 回调失败由调用方处理（广播发送是 best-effort）。
 */
export function createAppUsageInvalidationWatcher(
  options: AppUsageInvalidationWatcherOptions = {},
): AppUsageInvalidationWatcher {
  const debounceMs = options.debounceMs ?? APP_USAGE_INVALIDATION_DEBOUNCE_MS;
  const rateLimitMs = options.rateLimitMs ?? APP_USAGE_INVALIDATION_RATE_LIMIT_MS;
  const now = options.now ?? Date.now;
  const pathExists = options.pathExists ?? existsSync;
  const log = options.logger ?? createServiceLogger("usage-stats-invalidation");
  const watchDir = options.watchDir ?? defaultWatchDir(log);

  let disposed = false;
  let listener: (() => void) | null = null;
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  let rateTimer: ReturnType<typeof setTimeout> | null = null;
  let lastEmittedAt = Number.NEGATIVE_INFINITY;
  // 持续写入（事件间隔一直小于 debounce）时不能无限推迟：超过 debounce+限频就强制结算。
  let pendingSince: number | null = null;
  const maxWaitMs = debounceMs + rateLimitMs;
  const watchers: AppUsageDirWatcher[] = [];

  const unref = (timer: ReturnType<typeof setTimeout> | null): void => {
    (timer as { unref?: () => void } | null)?.unref?.();
  };

  const emit = (): void => {
    rateTimer = null;
    if (disposed || !listener) return;
    lastEmittedAt = now();
    listener();
  };

  const flush = (): void => {
    debounceTimer = null;
    pendingSince = null;
    if (disposed) return;
    const elapsed = now() - lastEmittedAt;
    if (elapsed >= rateLimitMs) {
      emit();
      return;
    }
    // 限频窗口内：把这次变化排队到窗口结束，避免直接丢弃（丢一次就永远等不到下一轮）。
    if (!rateTimer) {
      rateTimer = setTimeout(emit, Math.max(0, rateLimitMs - elapsed));
      unref(rateTimer);
    }
  };

  const schedule = (): void => {
    if (disposed) return;
    const current = now();
    if (pendingSince === null) pendingSince = current;
    // 上限保证「持续写库」也最坏 ≈ debounce + 限频（2s 内）落一次通知。
    if (current - pendingSince >= maxWaitMs) {
      if (debounceTimer) clearTimeout(debounceTimer);
      flush();
      return;
    }
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(flush, debounceMs);
    unref(debounceTimer);
  };

  const start = (onInvalidate: () => void): boolean => {
    listener = onInvalidate;
    if (disposed || watchers.length > 0) return false;

    // 同一目录可能承载多个候选库（默认 db.sqlite + 自定义配置路径）。
    const dirs = new Map<string, Set<string>>();
    for (const dbPath of resolveAppUsageDatabasePaths(options)) {
      const dir = dirname(dbPath);
      const baseNames = dirs.get(dir) ?? new Set<string>();
      baseNames.add(basename(dbPath));
      dirs.set(dir, baseNames);
    }

    for (const [dir, baseNames] of dirs) {
      if (!pathExists(dir)) continue;
      try {
        watchers.push(
          watchDir(dir, (fileName) => {
            // fileName 为 null 时平台没给出名字：宁可多通知一次，也不要漏掉。
            if (fileName === null || isAppUsageDbFile(fileName, baseNames)) schedule();
          }),
        );
      } catch (error) {
        // 目录监听是增强路径：失败只降级为「今日不跟手」，不影响正常取数。
        log.debug(undefined, "无法监听用量数据库目录", {
          dir,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }
    return watchers.length > 0;
  };

  const dispose = (): void => {
    disposed = true;
    listener = null;
    pendingSince = null;
    if (debounceTimer) clearTimeout(debounceTimer);
    if (rateTimer) clearTimeout(rateTimer);
    debounceTimer = null;
    rateTimer = null;
    for (const watcher of watchers.splice(0)) watcher.close();
  };

  return { start, dispose };
}

export interface AppUsageInvalidationBroadcaster {
  /** 幂等：首次调用时启动库写入监听。 */
  ensureStarted(): void;
  dispose(): void;
}

/**
 * 把「写库监听 → 广播失效」接成一体，`createUsageStatsService` 只持有这一个对象。
 *
 * 广播是 best-effort：没有接收端或发送失败只记 debug，不影响用量查询本身。
 */
export function createAppUsageInvalidationBroadcaster(
  broadcast: Pick<IBroadcastService, "send">,
  watcher: AppUsageInvalidationWatcher = createAppUsageInvalidationWatcher(),
  log: ServiceLogger = createServiceLogger("usage-stats-invalidation"),
): AppUsageInvalidationBroadcaster {
  return {
    ensureStarted(): void {
      watcher.start(() => {
        void broadcast
          .send({ channel: USAGE_STATS_INVALIDATED_CHANNEL, payload: {} })
          .catch((error: unknown) => {
            log.debug(undefined, "广播用量失效通知失败", {
              error: error instanceof Error ? error.message : String(error),
            });
          });
      });
    },
    dispose: () => watcher.dispose(),
  };
}

/**
 * 给用量服务套一层「写库 → 广播」装饰器（仅 Host 侧注册使用）。
 *
 * 选择装饰而不是改 `createUsageStatsService`：数据访问门面保持纯净，远端 workspace
 * 装配（远端库不在本机）可以继续直接注册未包装的服务，不会误挂本地监听。
 */
export function withAppUsageInvalidation(
  service: IUsageStatsService,
  broadcast: Pick<IBroadcastService, "send">,
  watcher?: AppUsageInvalidationWatcher,
  log?: ServiceLogger,
): IUsageStatsService & { disposeAll(): void } {
  const broadcaster = createAppUsageInvalidationBroadcaster(broadcast, watcher, log);
  return {
    ...service,
    async getAppUsageSnapshot(request: AppUsageRequest): Promise<AppUsageSnapshot> {
      // 首次取数才挂监听；目录还不存在时下次取数会自愈重试。
      broadcaster.ensureStarted();
      return service.getAppUsageSnapshot(request);
    },
    disposeAll: () => broadcaster.dispose(),
  };
}
