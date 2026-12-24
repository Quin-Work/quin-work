/**
 * 外部编码工具**数据导入**（数据导入「从应用导入」）。
 *
 * 检测与解析收敛在 main：只有这里能读其它应用的家目录数据。各来源按「能确定的默认路径」
 * 探测——路径不存在就是未检测到，不做模糊猜测。导入只做一件事：各来源解析器
 * （`externalImport/`）产出**统一中间格式**，正文带回 renderer，由 renderer 经
 * quinTaskService 落盘成真实 Quin session。
 *
 * 非会话类目（项目/自动化/记忆/能力）走「provider 扫描 + 台账过滤 + 落库后提交」：
 * 本文件只负责 IPC 胶水、是否受支持与台账读写，具体读取归一化在 categoryRegistry 的
 * provider 里。会话记录仍走专属的 scanSessions/run 链路，不记台账。
 */
import { homedir } from "node:os";
import { join } from "node:path";
import {
  PlatformChannels,
  type ExternalImportCategoryCommitRequest,
  type ExternalImportCategoryCommitResult,
  type ExternalImportCategoryId,
  type ExternalImportCategoryScanRequest,
  type ExternalImportCategoryScanResult,
  type ExternalImportCategoryStatus,
  type ExternalImportInspectRequest,
  type ExternalImportInspectResult,
  type ExternalImportRunRequest,
  type ExternalImportRunResult,
  type ExternalImportScanSessionsRequest,
  type ExternalImportScanSessionsResult,
  type ExternalImportSessionStatus,
  type ExternalImportSourceId,
  type ExternalImportSourceStatus,
} from "@quin/shared";
import { getAppConfigDir } from "@quin/services/node";
import { ipcMain } from "electron";
import { logger } from "./logger.js";
import {
  resolveExternalImportCategoryProvider,
  resolveUnsupportedCategoryReason,
  type ExternalImportLedgerCategory,
} from "./externalImport/categoryRegistry.js";
import {
  commitExternalImportLedger,
  countCommittedForCategory,
  filterUncommittedItems,
  readExternalImportLedger,
} from "./externalImport/externalImportLedger.js";
import { resolveReasonixRoots } from "./externalImport/reasonixPaths.js";
import { resolveExternalSessionSourceAdapter } from "./externalImport/sessionSourceRegistry.js";
import { countJsonlFiles, pathExists } from "./externalImport/sessionImportUtils.js";

interface SourceDefinition {
  id: ExternalImportSourceId;
  /** 来源的数据根目录；不存在即视为未检测到该应用。 */
  dir: string;
  /**
   * 会话目录。
   *
   * 有解析器的来源由解析器自己决定扫哪里（本字段只用于 Trae 这类"检测得到但不能导入"的来源
   * 做计数）；两者不一致时以解析器为准，`inspect` 的计数也跟着解析器走，
   * 否则会出现"检测到 3 条、能导入 0 条"这种对不上的数字。
   */
  sessionDir: string;
}

async function sourceDefinitions(): Promise<SourceDefinition[]> {
  const home = homedir();
  const reasonix = await resolveReasonixRoots();
  const definitions: SourceDefinition[] = [
    {
      id: "claude-code",
      dir: join(home, ".claude"),
      sessionDir: join(home, ".claude", "projects"),
    },
    {
      id: "codex",
      dir: join(home, ".codex"),
      sessionDir: join(home, ".codex", "sessions"),
    },
    {
      id: "kimi-code",
      dir: join(home, ".kimi-code"),
      sessionDir: join(home, ".kimi-code", "sessions"),
    },
    {
      // 上游同源产品（本产品的前身）的数据目录。
      id: "zcode",
      dir: join(home, ".zcode"),
      sessionDir: join(home, ".zcode", "v2", "sessions"),
    },
    {
      // WorkBuddy：会话在 projects/<编码目录>。
      // （`app/session` 是 Electron 的 Chromium 用户数据目录，不是会话。）
      id: "workbuddy",
      dir: join(home, ".workbuddy"),
      sessionDir: join(home, ".workbuddy", "projects"),
    },
    {
      // Qoder：agent 侧数据目录是 ~/.qoder（IDE 自身的 VS Code 用户数据另在
      // %APPDATA%/Qoder，不是这里的探测目标）。国内版用户的数据在 ~/.qoder-cn，
      // 解析器两个根目录都会扫；这里的 sessionDir 只作展示用。
      id: "qoder",
      dir: join(home, ".qoder"),
      sessionDir: join(home, ".qoder", "projects"),
    },
    {
      // MiniMax Code：数据目录默认 ~/.minimax（设置里可改，改了就不再命中）。
      // 会话记录在 v2/sessions/<年>/<月>/<日>/<会话>/messages.jsonl。
      id: "minimax-code",
      dir: join(home, ".minimax"),
      sessionDir: join(home, ".minimax", "v2", "sessions"),
    },
    {
      // Trae（国内版 Trae CN）：家目录数据在 ~/.trae-cn。完整会话锁在 IDE 的 SQLite 里，
      // memory/projects/<项目>/<日期>/session_memory_<会话>.jsonl 是**每会话一条的记忆摘要**
      // （intent/actions/outcome/learned），不是对话流水，所以只检测不导入。
      id: "trae",
      dir: join(home, ".trae-cn"),
      sessionDir: join(home, ".trae-cn", "memory", "projects"),
    },
    {
      // DeepSeek Harness：harness home 默认 ~/.dsh（可用 DSH_HOME 覆盖）。
      // 会话在 sessions/<项目>/<会话>/session[.v4].jsonl.zstd（多帧 zstd）。
      id: "deepseek-harness",
      dir: join(home, ".dsh"),
      sessionDir: join(home, ".dsh", "sessions"),
    },
    {
      // PI：用户级数据都在 agent 目录 ~/.pi/agent（可用 PI_CODING_AGENT_DIR 覆盖）。
      // 会话在 sessions/<工作目录>/<时间戳>_<会话 id>.jsonl。
      id: "pi",
      dir: join(home, ".pi", "agent"),
      sessionDir: join(home, ".pi", "agent", "sessions"),
    },
    {
      // DeepSeek Reasonix Studio：home 与 state 由 reasonixPaths 解析
      // （REASONIX_HOME > 平台默认；state 还认 config.toml 的 [storage].state）。
      id: "reasonix",
      dir: reasonix.home,
      sessionDir: join(reasonix.state, "sessions"),
    },
    {
      // Cursor（VS Code 派生 IDE）：Composer/聊天会话存在用户数据目录的
      // User/globalStorage/state.vscdb；会话解析由 cursorSessionAdapter 负责。
      id: "cursor",
      dir: join(
        process.platform === "win32"
          ? process.env.APPDATA || join(home, "AppData", "Roaming")
          : process.platform === "darwin"
            ? join(home, "Library", "Application Support")
            : process.env.XDG_CONFIG_HOME || join(home, ".config"),
        "Cursor",
      ),
      sessionDir: join(home, ".cursor"),
    },
  ];
  return definitions;
}

/** 走台账的非会话类目顺序，与 inspect 结果里的字段一一对应。 */
const LEDGER_CATEGORIES: ExternalImportLedgerCategory[] = [
  "projects",
  "automations",
  "memory",
  "capabilities",
];

/** 外部导入台账文件：放在 Quin 自己的配置目录下，不写别的应用目录。 */
function ledgerFilePath(): string {
  return join(getAppConfigDir(), "external-import-ledger.json");
}

/** 把旧字段 sessions 的状态投影成 categories.sessions 的新形状。 */
function categoryStatusFromSessions(
  sessions: ExternalImportSessionStatus,
): ExternalImportCategoryStatus {
  return sessions.supported
    ? { supported: true, total: sessions.count }
    : { supported: false, reason: sessions.reason, total: sessions.count };
}

/**
 * 检测单个非会话类目：有 provider 就扫描并过滤掉台账里已提交的条目；
 * 没有 provider 就按注册表给出不支持原因（同时带上已提交数量，让 UI 能显示"导过 N 条"）。
 */
async function inspectCategoryStatus(params: {
  sourceId: ExternalImportSourceId;
  category: ExternalImportLedgerCategory;
  nowMs: number;
  ledger: Record<string, number>;
  /** 当前 workspace；存在时附带扫描工作区级能力（project-scope Skill / Command / Plugin / MCP）。 */
  workspacePath?: string;
}): Promise<ExternalImportCategoryStatus> {
  const provider = resolveExternalImportCategoryProvider(params.sourceId, params.category);
  const imported = countCommittedForCategory(params.ledger, params.sourceId, params.category);
  if (!provider) {
    return {
      supported: false,
      reason: resolveUnsupportedCategoryReason(params.sourceId, params.category),
      total: 0,
      ...(imported > 0 ? { imported } : {}),
    };
  }
  try {
    const scan = await provider.scan({
      nowMs: params.nowMs,
      ...(params.workspacePath ? { workspacePath: params.workspacePath } : {}),
    });
    const items = filterUncommittedItems(scan.items, params.ledger, params.sourceId, params.category);
    return {
      supported: true,
      total: items.length,
      ...(imported > 0 ? { imported } : {}),
      ...(scan.skipped > 0 ? { skipped: scan.skipped } : {}),
      ...(scan.breakdown ? { breakdown: scan.breakdown } : {}),
    };
  } catch (error) {
    // provider 失败不能让整页检测崩掉，但也**不得伪装成「没有新增」**：
    // 以可区分的 reason=scanFailed 返回，UI 据此渲染「检测失败，请重试」。
    logger.warn("[external-import] 类目检测失败", {
      sourceId: params.sourceId,
      category: params.category,
      error: error instanceof Error ? error.message : String(error),
    });
    return {
      supported: true,
      total: 0,
      reason: "scanFailed",
      ...(imported > 0 ? { imported } : {}),
    };
  }
}

/**
 * 会话状态：**计数来自解析器真正会读的文件集合**。
 * 用别的目录凑数字会让 UI 出现"检测到 3 条、能导入 0 条"，那比不显示更糟。
 */
async function inspectSessions(source: SourceDefinition): Promise<ExternalImportSessionStatus> {
  const adapter = resolveExternalSessionSourceAdapter(source.id);
  if (adapter) {
    const count = (await adapter.listSessionFiles()).length;
    return { found: count > 0, count, supported: true };
  }
  // 没有解析器就是**明确不支持**（目前只有 Trae：只有每会话一条的记忆摘要，拼不出对话）。
  // 计数仍照实枚举目录，让用户看到"确实有数据，但导不进来"。
  const count = await countJsonlFiles(source.sessionDir, 0);
  return { found: count > 0, count, supported: false, reason: "memorySummaryOnly" };
}

async function inspectSource(
  source: SourceDefinition,
  workspacePath?: string,
): Promise<ExternalImportSourceStatus> {
  const nowMs = Date.now();
  const ledger = await readExternalImportLedger(ledgerFilePath());
  const [dirExists, sessions, nonSessionStatuses] = await Promise.all([
    pathExists(source.dir),
    inspectSessions(source),
    Promise.all(
      LEDGER_CATEGORIES.map((category) =>
        inspectCategoryStatus({ sourceId: source.id, category, nowMs, ledger, ...(workspacePath ? { workspacePath } : {}) }),
      ),
    ),
  ]);
  // 检测判定综合多路证据：目录存在、会话解析器实际读到文件、或任一类目有可导入条目。
  // 只看单个默认目录会让「只有 ~/.qoder-cn」或「只配了 REASONIX_STATE_HOME」的用户整行被误禁用。
  const detected =
    dirExists ||
    sessions.count > 0 ||
    nonSessionStatuses.some((status) => status.supported && status.total > 0);
  const categories: Record<ExternalImportCategoryId, ExternalImportCategoryStatus> = {
    sessions: categoryStatusFromSessions(sessions),
    projects: nonSessionStatuses[0]!,
    automations: nonSessionStatuses[1]!,
    memory: nonSessionStatuses[2]!,
    capabilities: nonSessionStatuses[3]!,
  };
  return { id: source.id, detected, sourceDir: source.dir, sessions, categories };
}

/**
 * 解析要导入的会话。
 *
 * `request.sessionTargets` 是 renderer 已经解析好的「会话 → 目标工作区」：
 * 先按来源原路径匹配 Quin 已有工作区，匹配不到时用用户在向导里指定的那个。
 * main 不知道 Quin 有哪些工作区，这里只负责按给定归属把正文解析出来。
 */
async function parseRequestedSessions(
  request: ExternalImportRunRequest,
  result: ExternalImportRunResult,
): Promise<void> {
  const targets = request.sessionTargets ?? [];
  if (targets.length === 0) {
    return;
  }
  const adapter = resolveExternalSessionSourceAdapter(request.sourceId);
  if (!adapter) {
    result.errors.push(`sessions: ${request.sourceId} 不支持导入会话记录`);
    return;
  }

  const targetBySessionId = new Map(targets.map((target) => [target.sessionId, target.workspacePath]));
  const candidates = await adapter.scan();
  for (const candidate of candidates) {
    const targetWorkspacePath = targetBySessionId.get(candidate.sessionId);
    if (!targetWorkspacePath) {
      continue;
    }
    try {
      result.sessionItems.push(await adapter.parse(candidate, targetWorkspacePath));
    } catch (error) {
      result.errors.push(
        `session ${candidate.sessionId}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  const foundSessionIds = new Set(candidates.map((candidate) => candidate.sessionId));
  for (const target of targets) {
    if (!foundSessionIds.has(target.sessionId)) {
      result.skipped.push(`session ${target.sessionId}`);
    }
  }
}

export function registerDesktopExternalImportIpc(): void {
  ipcMain.handle(
    PlatformChannels.ExternalImportInspect,
    async (_event, request?: ExternalImportInspectRequest): Promise<ExternalImportInspectResult> => {
      const workspacePath = request?.workspacePath;
      const sources = await Promise.all(
        (await sourceDefinitions()).map((source) => inspectSource(source, workspacePath)),
      );
      return { sources };
    },
  );

  ipcMain.handle(
    PlatformChannels.ExternalImportScanSessions,
    async (_event, request: ExternalImportScanSessionsRequest): Promise<ExternalImportScanSessionsResult> => {
      const adapter = resolveExternalSessionSourceAdapter(request.sourceId);
      if (!adapter) {
        return { candidates: [] };
      }
      return { candidates: await adapter.scan() };
    },
  );

  ipcMain.handle(
    PlatformChannels.ExternalImportRun,
    async (_event, request: ExternalImportRunRequest): Promise<ExternalImportRunResult> => {
      const result: ExternalImportRunResult = { sessionItems: [], skipped: [], errors: [] };
      await parseRequestedSessions(request, result);
      return result;
    },
  );

  ipcMain.handle(
    PlatformChannels.ExternalImportScanCategory,
    async (_event, request: ExternalImportCategoryScanRequest): Promise<ExternalImportCategoryScanResult> => {
      const base = { sourceId: request.sourceId, category: request.category };
      if (request.category === "sessions") {
        // 会话类目不走台账扫描：契约里 scanCategory 只服务非会话类目，这里兜底返回空。
        return { ...base, supported: true, items: [], skipped: 0 };
      }
      const provider = resolveExternalImportCategoryProvider(request.sourceId, request.category);
      if (!provider) {
        return {
          ...base,
          supported: false,
          reason: resolveUnsupportedCategoryReason(request.sourceId, request.category),
          items: [],
          skipped: 0,
        };
      }
      try {
        const scan = await provider.scan({
          nowMs: Date.now(),
          ...(request.workspacePath ? { workspacePath: request.workspacePath } : {}),
        });
        const ledger = await readExternalImportLedger(ledgerFilePath());
        const items = filterUncommittedItems(scan.items, ledger, request.sourceId, request.category);
        return {
          ...base,
          supported: true,
          items,
          skipped: scan.skipped,
          ...(scan.breakdown ? { breakdown: scan.breakdown } : {}),
        };
      } catch (error) {
        // 扫描失败不得伪装成「0 条」成功：记录日志后让 IPC 拒绝，renderer 捕获后进入 scanFailed 态。
        logger.warn("[external-import] 类目扫描失败", {
          sourceId: request.sourceId,
          category: request.category,
          error: error instanceof Error ? error.message : String(error),
        });
        throw error;
      }
    },
  );

  ipcMain.handle(
    PlatformChannels.ExternalImportCommitCategory,
    async (
      _event,
      request: ExternalImportCategoryCommitRequest,
    ): Promise<ExternalImportCategoryCommitResult> => {
      // 一条都没选就不碰台账（避免无意义地建目录/重写文件）。
      if (request.keys.length === 0) return { committed: 0 };
      const committed = await commitExternalImportLedger(ledgerFilePath(), [
        { sourceId: request.sourceId, category: request.category, keys: request.keys },
      ]);
      return { committed };
    },
  );
}
