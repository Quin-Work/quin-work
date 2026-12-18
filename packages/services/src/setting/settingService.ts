/* eslint-disable max-lines -- 设置服务的读写、迁移、默认值与变更广播共用同一份状态机；拆分需要先厘清「谁负责落盘 / 谁负责广播」，属独立重构项（2026-11-12 登记基线债）。 */
import { access, readFile, mkdir, rename, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { homedir } from "node:os";
import type {
  AppSettings,
  ProviderFamilyDomain,
  ProviderFamilyConnectionSelectionSettings,
} from "@quin/shared";
import {
  appSettingsPatchSchema,
  appSettingsSchema,
  DATA_BASE_DIR_MIGRATION_CORRUPT_ERROR_CODE,
  DATA_BASE_DIR_MIGRATION_SYMLINK_ERROR_CODE,
  DATA_BASE_DIR_MIGRATION_UNVERIFIED_ERROR_CODE,
  formatLogPrefix,
  formatZodError,
  voiceRemoteAsrPersistenceSchema,
} from "@quin/shared";
import type { VoiceRemoteAsrSettings } from "@quin/shared";
import type { ISettingService } from "./setting.js";
import { normalizeSettingsPatch } from "#src/setting/normalizeSettingsPatch.js";
import { planAgentConfigSync, runAgentConfigSync } from "#src/setting/agentConfigSync.js";
import {
  CorruptDataDirectoryTarget,
  copyDataDirectory,
  getAgentUserInstructionsFilePath,
  getDataBaseDir,
  validateDataBaseDirTarget,
  verifyDataDirectoryMigrationOnStartup,
} from "#src/paths.js";
import { isEffectiveDevelopmentNodeEnv } from "#src/runtime-tools/nodeEnv.js";
import { maybeThrowInjectedFsFault } from "#src/fs/fsFaultInjection.js";
import { withAtomicFileLock, type AtomicWriteTextOptions } from "../fs/atomicFileUtils.js";
import { atomicWritePrivateTextFile } from "@quin/shared/node";
import {
  USER_INSTRUCTIONS_MAX_BYTES,
  USER_INSTRUCTIONS_TOO_LARGE_ERROR_CODE,
} from "@quin/shared";
import { atomicWriteText } from "../fs/atomicFileUtils.js";
import { withSettingsWriteQueueTimeout } from "./settingsWriteQueue.js";
import {
  migrateLegacyAccountConnectionSettings,
  needsLegacyAccountConnectionMigration,
  readLegacyAccountConnectionSettingsFile,
  readIncompleteLegacyTeamConnections,
  retainLegacyAccountConnectionFields,
  type LegacyTeamConnection,
} from "#src/setting/legacyAccountConnectionSettings.js";
const MAX_RECENT_PROJECTS = 10;
const DEFAULT_PROJECT_NAME = "QuinProject";
const SETTINGS_PARSE_RETRY_DELAY_MS = 300;
const SETTINGS_PARSE_RETRY_COUNT = 3;

const log = (...args: unknown[]) =>
  console.log(formatLogPrefix("settingService", process.pid), ...args);
const debugLog = (...args: unknown[]) => {
  // NODE_ENV 来自用户 shell 时会误导服务层 debug 开关；统一使用 QUIN_RUNTIME_ENV。
  if (!isEffectiveDevelopmentNodeEnv()) {
    return;
  }
  console.debug(formatLogPrefix("settingService", process.pid), ...args);
};

function resolveUserHomeDir() {
  // 独立桌面 Dev 实例已设置自己的 home，设置服务却仍写真实 HOME，
  // 导致启动迁移和外观操作污染其他实例。与 Electron 的显式 home 覆盖保持一致。
  const envHome =
    process.env.QUIN_DESKTOP_HOME_DIR?.trim() ||
    process.env.HOME?.trim() ||
    process.env.USERPROFILE?.trim();
  return envHome && envHome.length > 0 ? envHome : homedir();
}

function getSettingsDir() {
  return join(resolveUserHomeDir(), ".quin", "v2");
}

function getSettingsFile() {
  return join(getSettingsDir(), "setting.json");
}

function getVoiceRemoteAsrSettingsFile() {
  return join(getSettingsDir(), "voice-remote-asr.json");
}

/**
 * 远程 ASR 的独立落点（`voice-remote-asr.json`）。
 *
 * 背景：账号 provider 自动同步会以旧 `voice` 快照整体覆盖 setting.json，写入方在
 * 账号/bundled 进程、不经过本服务，用户手填的远程 ASR 会被静默清掉。这里把它另存一份，
 * **读取时以文件为准**（文件存在即覆盖 settings 内嵌值），写入时与 setting.json 同步维护。
 * 文件缺失/损坏一律退回 setting.json，兼容升级前的旧数据。
 */
async function readVoiceRemoteAsrOverride(): Promise<VoiceRemoteAsrSettings | undefined> {
  try {
    const contents = await readFile(getVoiceRemoteAsrSettingsFile(), "utf8");
    const parsed = voiceRemoteAsrPersistenceSchema.safeParse(JSON.parse(contents));
    return parsed.success ? parsed.data.remoteAsr : undefined;
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      (error as { code?: string }).code === "ENOENT"
    ) {
      return undefined;
    }
    // 损坏的文件不该让整份设置读不出来：退回内嵌值，等下一次保存重写。
    debugLog("voice remote-asr override unreadable, using settings value.", error);
    return undefined;
  }
}

async function applyVoiceRemoteAsrOverride(settings: AppSettings): Promise<AppSettings> {
  const remoteAsr = await readVoiceRemoteAsrOverride();
  if (remoteAsr === undefined) return settings;
  return { ...settings, voice: { ...settings.voice, remoteAsr } };
}

async function writeVoiceRemoteAsrOverride(remoteAsr: VoiceRemoteAsrSettings): Promise<void> {
  const settingsDir = getSettingsDir();
  const file = getVoiceRemoteAsrSettingsFile();
  maybeThrowInjectedFsFault({ operation: "mkdir", path: settingsDir });
  await mkdir(settingsDir, { recursive: true });
  maybeThrowInjectedFsFault({ operation: "writeFile", path: file });
  await atomicWritePrivateTextFile(file, JSON.stringify({ remoteAsr }, null, 2));
}

async function removeVoiceRemoteAsrOverride(): Promise<void> {
  await rm(getVoiceRemoteAsrSettingsFile(), { force: true });
}

function bootstrapSettingsFile(): string {
  return join(resolveUserHomeDir(), ".quin", "v2", "setting.json");
}

/**
 * 启动期核对当前数据目录是否由一次已完成的迁移提交而来。
 * 只有 Worker 会调用；核验失败一律上抛，由启动状态呈现结构化错误，绝不静默重建。
 */
export function verifyConfiguredDataDirectoryMigrationOnStartup(
  onCheck?: () => void,
  onCorruptSelected?: (path: string) => Promise<void>,
): Promise<void> {
  return verifyDataDirectoryMigrationOnStartup(
    getDataBaseDir(),
    bootstrapSettingsFile(),
    onCheck,
    onCorruptSelected,
  );
}

function defaultSettings(): AppSettings {
  return appSettingsSchema.parse({});
}

function buildCorruptSettingsBackupPath(settingsFile: string): string {
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  return `${settingsFile}.corrupt-${timestamp}`;
}

async function quarantineCorruptSettingsFile(settingsFile: string, error: unknown): Promise<void> {
  const backupPath = buildCorruptSettingsBackupPath(settingsFile);
  try {
    // 用户手动编辑或远端磁盘异常可能把 setting.json 写成非 JSON（例如 ":wq"）。
    // 如果只返回默认值不隔离坏文件，每次启动都会重复解析失败；这里保留备份后让后续 update 重建合法配置。
    maybeThrowInjectedFsFault({ operation: "rename", path: settingsFile });
    await rename(settingsFile, backupPath);
    log("invalid settings json backed up:", backupPath, "error:", error);
  } catch (renameError) {
    if (
      renameError &&
      typeof renameError === "object" &&
      "code" in renameError &&
      (renameError as { code?: string }).code === "ENOENT"
    ) {
      // 启动时多个服务可能同时读取同一个坏 setting.json。
      // 第一个读取已经完成隔离后，后续读取再 rename 会遇到 ENOENT；这是并发下的预期结果，不应当按备份失败刷错误日志。
      log("invalid settings json already quarantined by another reader, returning defaults");
      return;
    }
    log("invalid settings json backup failed, returning defaults. error:", renameError);
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function shouldPersistSettingsMigrations(rawValue: unknown): boolean {
  if (!rawValue || typeof rawValue !== "object" || Array.isArray(rawValue)) return false;
  const raw = rawValue as Record<string, unknown>;
  return (
    (needsLegacyAccountConnectionMigration(rawValue) &&
      readIncompleteLegacyTeamConnections(rawValue).length === 0) ||
    raw.closeToTrayOnWindowsMigrationInitialized !== true ||
    raw.messageStreamShowReasoningMigrationInitialized !== true
  );
}

interface ReadSettingsResult {
  settings: AppSettings;
  needsMigrationPersist: boolean;
}

async function readSettingsWithMeta(): Promise<ReadSettingsResult> {
  const settingsFile = getSettingsFile();
  try {
    // settingService.get() 会被 UI 和远程会话高频调用。
    // 之前每次读取都把完整配置写入生产日志，导致日志暴涨且暴露路径/配置细节；普通读取只保留开发态 debug。
    debugLog("reading settings from:", settingsFile);
    const raw = await readFile(settingsFile, "utf-8");
    let rawValue: unknown;
    try {
      rawValue = JSON.parse(raw);
    } catch (parseError) {
      let lastParseError: unknown = parseError;
      // setting.json 可能正被另一次 update 覆盖写入，读者会短暂读到半截 JSON。
      // 先做短重试，只有连续失败才按坏文件隔离，避免把正常会话配置误清成默认值。
      for (let retryAttempt = 1; retryAttempt <= SETTINGS_PARSE_RETRY_COUNT; retryAttempt += 1) {
        await delay(SETTINGS_PARSE_RETRY_DELAY_MS);
        try {
          rawValue = JSON.parse(await readFile(settingsFile, "utf-8"));
          break;
        } catch (retryParseError) {
          lastParseError = retryParseError;
        }
      }
      if (rawValue === undefined) {
        await quarantineCorruptSettingsFile(settingsFile, lastParseError);
        return {
          settings: defaultSettings(),
          needsMigrationPersist: false,
        };
      }
    }
    const result = appSettingsSchema.safeParse(migrateLegacyAccountConnectionSettings(rawValue));
    if (!result.success) {
      log(
        "read failed schema validation, returning defaults. error:",
        formatZodError(result.error),
      );
      return {
        settings: defaultSettings(),
        needsMigrationPersist: false,
      };
    }
    debugLog("read result:", JSON.stringify(result.data));
    return {
      settings: result.data,
      needsMigrationPersist: shouldPersistSettingsMigrations(rawValue),
    };
  } catch (err) {
    if (
      err &&
      typeof err === "object" &&
      "code" in err &&
      (err as { code?: string }).code === "ENOENT"
    ) {
      debugLog("settings file missing, using defaults");
      return {
        settings: defaultSettings(),
        needsMigrationPersist: false,
      };
    }

    // 文件解析失败等异常兜底返回默认值
    log("read failed, returning defaults. error:", err);
    return {
      settings: defaultSettings(),
      needsMigrationPersist: false,
    };
  }
}

async function readSettings(): Promise<AppSettings> {
  return (await readSettingsWithMeta()).settings;
}

async function writeSettings(
  settings: AppSettings,
  shouldCommit: () => boolean = () => true,
  runExclusiveCommit: (commit: () => Promise<void>) => Promise<void> = (commit) => commit(),
  enterCommitPhase: () => void = () => undefined,
  commitAccountSelection = false,
  migration?: { selectionId?: string; runRename?: AtomicWriteTextOptions["runRename"] },
): Promise<void> {
  const settingsDir = getSettingsDir();
  const settingsFile = getSettingsFile();
  // Windows 下测试只改了 HOME，模块顶层常量如果在导入时就把 homedir() 固化，
  // 后续读写仍会串到真实用户目录。这里改成每次按当前环境解析配置路径，保证本地和测试都稳定。
  log("writing settings to:", settingsFile, JSON.stringify(settings));
  maybeThrowInjectedFsFault({ operation: "mkdir", path: settingsDir });
  await mkdir(settingsDir, { recursive: true });
  if (!shouldCommit()) return;
  maybeThrowInjectedFsFault({ operation: "writeFile", path: settingsFile });
  const raw = await readLegacyAccountConnectionSettingsFile(settingsFile);
  const rollbackFields = retainLegacyAccountConnectionFields(raw);
  const persisted = {
    ...rollbackFields,
    ...settings,
    // 这是仅供 bootstrap 核验的提交代数，不进入 AppSettings 或 RPC。普通写入不能丢失它，
    // 未经迁移直接修改路径时也不能把旧代数移到新路径，造成对未生效凭据的误判。
    dataDirectorySelectionId: migration
      ? migration.selectionId
      : raw.dataBaseDir === settings.dataBaseDir
        ? raw.dataDirectorySelectionId
        : undefined,
  };
  // 旧 Team 尚待 OAuth 补组织时，schema 的默认 {} 不是用户的新选择。
  // 普通偏好保存必须保留新字段缺席；只有迁移提交或用户显式选连接才结束旧导入。
  if (!commitAccountSelection && readIncompleteLegacyTeamConnections(raw).length > 0) {
    delete persisted.providerFamilyConnectionSelections;
  }
  await atomicWriteText(settingsFile, JSON.stringify(persisted, null, 2), {
    // 迁移提交调用方已在设置文件锁内，且替换必须嵌进同一轮同步的 SQLite 提交屏障。
    ...(migration ? { useFileLock: false, runRename: migration.runRename } : {}),
    beforeRename: () => {
      if (!shouldCommit()) {
        // 提交前超时的旧写只能清理临时文件，不能晚到 rename 覆盖新语言偏好。
        throw new Error("stale settings write skipped before atomic rename");
      }
      enterCommitPhase();
    },
    ...(migration
      ? {}
      : {
          runRename: (renameFile: () => Promise<void>) =>
            runExclusiveCommit(async () => {
              if (!shouldCommit())
                throw new Error("stale settings write skipped before atomic rename");
              await renameFile();
            }),
        }),
  });
  log("write done");
}

export function createSettingService(): ISettingService {
  return createSettingServiceWithMigrations().service;
}

export interface SettingServiceDependencies {
  /**
   * 桌面 Host 为 true：数据目录只能经 Main 准入的迁移命令修改（需要原生确认弹窗与窗口生命周期守卫）。
   * Web / 自托管 Server 不注入，普通 `update` / `updateDataBaseDir` 行为不变。
   */
  desktopDataDirectoryManaged?: boolean;
}

/** Host 私有迁移入口，不加入 Setting RPC；普通 get/update 从不等待 OAuth 查询。 */
export function createSettingServiceWithMigrations(
  dependencies: SettingServiceDependencies = {},
): {
  service: ISettingService;
  migrateDesktopDataBaseDir: (
    newDir: string | undefined,
    confirmCorruptTarget?: () => Promise<boolean>,
  ) => Promise<void>;
  prepareLegacyAccountConnections: (
    resolveOrganization: (connection: LegacyTeamConnection) => Promise<string | null>,
  ) => Promise<readonly ProviderFamilyDomain[]>;
} {
  let updateQueue = Promise.resolve();
  let commitQueue = Promise.resolve();
  let writeQueueGeneration = 0;

  const runSettingsCommit = async (commit: () => Promise<void>) => {
    const queued = commitQueue.then(commit, commit);
    commitQueue = queued.catch(() => {});
    await queued;
  };

  const enqueueSettingsWrite = async (
    runUpdate: (shouldCommit: () => boolean, enterCommitPhase: () => void) => Promise<void>,
    isMigration = false,
  ) => {
    const runCurrentUpdate = () => {
      const currentGeneration = ++writeQueueGeneration;
      const shouldCommit = () => currentGeneration === writeQueueGeneration;
      // 迁移跨越文件复制、SQLite 快照和指针替换，不能由普通偏好保存超时先释放锁；
      // 整段迁移持有设置文件锁，唯一提交点仍是 atomicWriteText 的原子替换。
      if (isMigration) {
        return withAtomicFileLock(getSettingsFile(), () =>
          runUpdate(shouldCommit, () => undefined),
        );
      }
      return withSettingsWriteQueueTimeout(
        (enterCommitPhase) => runUpdate(shouldCommit, enterCommitPhase),
        () => {
          if (writeQueueGeneration === currentGeneration) {
            writeQueueGeneration += 1;
          }
        },
      );
    };
    const queued = updateQueue.then(
      () => runCurrentUpdate(),
      () => runCurrentUpdate(),
    );
    updateQueue = queued.catch(() => {});
    await queued;
  };

  const userInstructionsFile = getAgentUserInstructionsFilePath();
  let userInstructionsWriteQueue: Promise<unknown> = Promise.resolve();
  const enqueueUserInstructionsWrite = (write: () => Promise<void>): Promise<void> => {
    const queued = userInstructionsWriteQueue.then(write, write);
    userInstructionsWriteQueue = queued.catch(() => {});
    return queued;
  };

  const migrateDataBaseDir = async (
    newDir: string | undefined,
    confirmCorruptTarget?: () => Promise<boolean>,
  ): Promise<void> => {
    const currentBaseDir = getDataBaseDir();
    const dataBaseDir = newDir?.trim() || undefined;
    const targetBaseDir = dataBaseDir ?? dirname(dirname(getSettingsDir()));
    const validation = validateDataBaseDirTarget(targetBaseDir);
    if (!validation.ok) {
      // 安装器会清理旧安装目录；必须在创建迁移产物前拦截。
      throw Object.assign(new Error(`${validation.code}: ${validation.forbiddenDir}`), {
        code: validation.code,
      });
    }
    const run = (confirmedTarget?: CorruptDataDirectoryTarget) =>
      enqueueSettingsWrite(async (shouldCommit, enterCommitPhase) => {
        let committing = false;
        try {
          await copyDataDirectory(currentBaseDir, targetBaseDir, {
            bootstrapSettingsFile: getSettingsFile(),
            confirmedTarget,
            commit: async (selectionId, runRename) => {
              committing = true;
              // 提交点：指针里的路径与代数在同一份设置文件里原子替换。
              const merged = appSettingsSchema.parse({ ...(await readSettings()), dataBaseDir });
              await writeSettings(
                merged,
                shouldCommit,
                runSettingsCommit,
                enterCommitPhase,
                false,
                { selectionId, runRename },
              );
            },
          });
        } catch (error) {
          if (
            committing ||
            error instanceof CorruptDataDirectoryTarget ||
            (error as NodeJS.ErrnoException | undefined)?.code ===
              DATA_BASE_DIR_MIGRATION_SYMLINK_ERROR_CODE
          )
            throw error;
          const code = DATA_BASE_DIR_MIGRATION_UNVERIFIED_ERROR_CODE;
          throw Object.assign(
            new Error(`${code}: Data directory migration could not be verified`, { cause: error }),
            { code },
          );
        }
      }, true);
    try {
      await run();
    } catch (error) {
      if (!(error instanceof CorruptDataDirectoryTarget)) throw error;
      // 用户确认必须在写队列及文件锁之外，不能阻塞其他设置，也不能持有源 SQLite 写锁。
      if (await confirmCorruptTarget?.()) {
        await run(error);
        return;
      }
      const code = DATA_BASE_DIR_MIGRATION_CORRUPT_ERROR_CODE;
      throw Object.assign(new Error(`${code}: Target database retained`, { cause: error }), {
        code,
      });
    }
  };

  const service: ISettingService = {
    async get(): Promise<AppSettings> {
      // 设置切换后可能立即创建或冷恢复 Session；读取若越过已入队写入，
      // runtime 会固定旧开关值。先等待现有写队列，保证启动偏好读取到已提交的选择。
      await updateQueue;
      const result = await readSettingsWithMeta();
      if (!result.needsMigrationPersist) {
        return applyVoiceRemoteAsrOverride(result.settings);
      }

      await enqueueSettingsWrite(async (shouldCommit, enterCommitPhase) => {
        const latest = await readSettingsWithMeta();
        if (!latest.needsMigrationPersist) {
          return;
        }

        // 初始化原因：旧版设置可能已把无法区分来源的默认值落盘；升级后按 schema 统一迁移一次。
        // 迁移写盘必须进入 updateQueue，并在队列内重读最新文件，避免覆盖并发保存的其他设置。
        await writeSettings(latest.settings, shouldCommit, runSettingsCommit, enterCommitPhase);
      });

      return applyVoiceRemoteAsrOverride(await readSettings());
    },

    async getUserInstructions(): Promise<{ content: string; filePath: string }> {
      // 读取等待已接纳的写入排空：保存后立即重开分区时不能把旧内容当基线。
      await userInstructionsWriteQueue;
      try {
        const content = await readFile(userInstructionsFile, "utf8");
        return { content, filePath: userInstructionsFile };
      } catch (error) {
        if (
          error &&
          typeof error === "object" &&
          "code" in error &&
          (error as { code?: string }).code === "ENOENT"
        ) {
          // 文件不存在等价于未配置个性化指令，不算错误。
          return { content: "", filePath: userInstructionsFile };
        }
        throw error;
      }
    },

    async saveUserInstructions(content: string): Promise<{ filePath: string }> {
      // 最终校验用与 CLI 读取一致的共享常量，防止其他 RPC 调用方绕过 UI 写入超限内容
      // （Agent 只读前 100KB，超限保存会让用户误以为全部生效）。
      if (Buffer.byteLength(content, "utf8") > USER_INSTRUCTIONS_MAX_BYTES) {
        const error = new Error(`user instructions exceed ${USER_INSTRUCTIONS_MAX_BYTES} bytes`);
        (error as Error & { code: string }).code = USER_INSTRUCTIONS_TOO_LARGE_ERROR_CODE;
        throw error;
      }
      await enqueueUserInstructionsWrite(async () => {
        // 建目录必须发生在取锁之前，否则首次保存（目录尚不存在）永远失败。
        maybeThrowInjectedFsFault({ operation: "mkdir", path: dirname(userInstructionsFile) });
        await mkdir(dirname(userInstructionsFile), { recursive: true });
        await withAtomicFileLock(userInstructionsFile, async () => {
          maybeThrowInjectedFsFault({ operation: "writeFile", path: userInstructionsFile });
          // 私有写入固定 0600，只会收紧不会放宽权限。
          await atomicWritePrivateTextFile(userInstructionsFile, content);
        });
      });
      return { filePath: userInstructionsFile };
    },

    async update(patch: Partial<AppSettings>, expectedAccountSettings): Promise<void> {
      if (dependencies.desktopDataDirectoryManaged && Object.hasOwn(patch, "dataBaseDir")) {
        throw new Error("Use the Desktop data directory migration command");
      }
      const runUpdate = async (shouldCommit: () => boolean, enterCommitPhase: () => void) => {
        const validatedPatch = appSettingsPatchSchema.parse(normalizeSettingsPatch(patch));
        // 远程 ASR 的独立落点（见 readVoiceRemoteAsrOverride）：按**原始补丁**判断键是否到场，
        // 因为 schema 归一化会丢掉 undefined 叶子。键在场且为 undefined = 显式清除；
        // 键缺席 = 本补丁不管理该字段，独立文件保持不动。
        const rawVoicePatch = (patch as { voice?: unknown }).voice;
        const hasRemoteAsrPatch =
          typeof rawVoicePatch === "object" &&
          rawVoicePatch !== null &&
          Object.hasOwn(rawVoicePatch, "remoteAsr");
        const remoteAsrPatch = hasRemoteAsrPatch ? validatedPatch.voice?.remoteAsr : undefined;
        const current = await readSettings();
        if (expectedAccountSettings) {
          // 账号查询期间用户可能已手动切换。必须在同一写队列内校验，不能靠调用方先读再写。
          const expected = appSettingsPatchSchema.parse(expectedAccountSettings);
          if (
            current.providerFamilyDomain !== expected.providerFamilyDomain ||
            JSON.stringify(current.providerFamilyConnectionSelections ?? {}) !==
              JSON.stringify(expected.providerFamilyConnectionSelections ?? {})
          ) {
            throw new Error("Account connection settings changed");
          }
        }
        const merged = appSettingsSchema.parse({
          ...current,
          ...validatedPatch,
        });

        // 打开工作区后会几乎同时写 recentProjects 和 lastWorkspaceSession。
        // 之前两个 update 都是基于各自读到的旧 settings 直接覆盖写回，
        // 后写入的补丁会把前一个字段整块抹掉，导致下次启动恢复不到会话。
        // 这里把写入串行化，让每个补丁都基于上一次真正落盘后的最新状态继续合并。
        if (merged.recentProjects) {
          merged.recentProjects = [...new Set(merged.recentProjects)].slice(0, MAX_RECENT_PROJECTS);
        }

        await writeSettings(
          merged,
          shouldCommit,
          runSettingsCommit,
          enterCommitPhase,
          Object.hasOwn(patch, "providerFamilyConnectionSelections"),
        );

        // setting.json 与独立文件同批维护；账号同步覆盖前者时，后者仍保住用户的远程 ASR。
        if (shouldCommit() && hasRemoteAsrPatch) {
          if (remoteAsrPatch === undefined) await removeVoiceRemoteAsrOverride();
          else await writeVoiceRemoteAsrOverride(remoteAsrPatch);
        }

        // 称呼与身份（N7）、用量预算（FR-10.6）、路由策略（FR-10.7）、沙箱档位（FR-6.5）：
        // 设置与 agent 配置是两个文件，必须显式搬运一步。判断与执行都在
        // `agentConfigSync` 里（收在一处，设置项再多也不用改这里）。只在补丁真的带了
        // 相关字段、且尚未提交失败时才写——否则每次改个无关开关都要多写一个文件。
        if (shouldCommit()) {
          await runAgentConfigSync(planAgentConfigSync(patch, merged));
        }
      };

      await enqueueSettingsWrite(runUpdate);
    },

    async updateDataBaseDir(newDir: string | undefined): Promise<void> {
      if (dependencies.desktopDataDirectoryManaged) {
        throw new Error("Use the Desktop data directory migration command");
      }
      await migrateDataBaseDir(newDir);
    },

    async ensureDefaultProject(userHomeDir: string): Promise<{ path: string; created: boolean }> {
      const path = join(userHomeDir, DEFAULT_PROJECT_NAME);
      let existedBefore = true;

      try {
        await access(path).catch(() => {
          existedBefore = false;
        });
        maybeThrowInjectedFsFault({ operation: "mkdir", path });
        await mkdir(path, { recursive: true });
      } catch (error) {
        log("ensureDefaultProject failed:", error);
        throw error;
      }

      return { path, created: !existedBefore };
    },
  };

  let inFlight: Promise<readonly ProviderFamilyDomain[]> | null = null;
  let migrationComplete = false;
  return {
    service,
    migrateDesktopDataBaseDir: migrateDataBaseDir,
    prepareLegacyAccountConnections(resolveOrganization) {
      // 已完成导入后不让每次请求鉴权重复读迁移文件。恢复旧备份需要重启 Host。
      if (migrationComplete) return Promise.resolve([]);
      if (inFlight) return inFlight;
      const run = async (): Promise<readonly ProviderFamilyDomain[]> => {
        await service.get();
        const original = await readLegacyAccountConnectionSettingsFile(getSettingsFile());
        const incomplete = readIncompleteLegacyTeamConnections(original);
        if (incomplete.length === 0) return [];
        // 网络在写队列外：代理设置读取及用户操作均可继续，不形成 get -> HTTP -> get 循环。
        const resolved = await Promise.all(
          incomplete.map(async (connection) => ({
            ...connection,
            organizationId: await resolveOrganization(connection).catch(() => null),
          })),
        );
        await enqueueSettingsWrite(async (shouldCommit, enterCommitPhase) => {
          const latest = await readLegacyAccountConnectionSettingsFile(getSettingsFile());
          // 只核对迁移输入，不因普通语言/窗口设置变化丢失合法结果，也不覆盖用户新账号意图。
          if (
            Object.hasOwn(latest, "providerFamilyConnectionSelections") ||
            latest.providerFamilyDomain !== original.providerFamilyDomain ||
            JSON.stringify(retainLegacyAccountConnectionFields(latest)) !==
              JSON.stringify(retainLegacyAccountConnectionFields(original))
          )
            return;
          if (resolved.some((entry) => !entry.organizationId?.trim())) return;
          const migrated = appSettingsSchema.parse(migrateLegacyAccountConnectionSettings(latest));
          const selections: ProviderFamilyConnectionSelectionSettings = {
            ...migrated.providerFamilyConnectionSelections,
          };
          for (const { family, productId, projectId, organizationId } of resolved) {
            selections[family] = {
              kind: "team-coding-plan",
              productId,
              projectId,
              organizationId: organizationId!.trim(),
            };
          }
          await writeSettings(
            { ...migrated, providerFamilyConnectionSelections: selections },
            shouldCommit,
            runSettingsCommit,
            enterCommitPhase,
            true,
          );
        });
        return readIncompleteLegacyTeamConnections(
          await readLegacyAccountConnectionSettingsFile(getSettingsFile()),
        ).map((entry) => entry.family);
      };
      const pending = run();
      inFlight = pending;
      void pending.then(
        (unresolved) => {
          migrationComplete = unresolved.length === 0;
          if (inFlight === pending) inFlight = null;
        },
        () => {
          if (inFlight === pending) inFlight = null;
        },
      );
      return pending;
    },
  };
}
