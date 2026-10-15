/**
 * 外部编码工具**会话记录**导入（数据导入「从应用导入」）。
 *
 * 检测与解析收敛在 main：只有这里能读其它应用的家目录数据。各来源按「能确定的默认路径」
 * 探测——路径不存在就是未检测到，不做模糊猜测。导入只做一件事：各来源解析器
 * （`externalImport/`）产出**统一中间格式**，正文带回 renderer，由 renderer 经
 * quinTaskService 落盘成真实 Quin session。
 *
 * 记忆与 MCP 不再从这里导入：前者的落库目标是用户自己的记忆库、后者是用户自己的 MCP
 * 目录，混在「会话记录」这个入口里既说不清归属也说不清影响面。
 */
import { homedir } from "node:os";
import { join } from "node:path";
import {
  PlatformChannels,
  type ExternalImportInspectResult,
  type ExternalImportRunRequest,
  type ExternalImportRunResult,
  type ExternalImportScanSessionsRequest,
  type ExternalImportScanSessionsResult,
  type ExternalImportSessionStatus,
  type ExternalImportSourceId,
  type ExternalImportSourceStatus,
} from "@quin/shared";
import { ipcMain } from "electron";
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

function sourceDefinitions(): SourceDefinition[] {
  const home = homedir();
  return [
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
  ];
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

async function inspectSource(source: SourceDefinition): Promise<ExternalImportSourceStatus> {
  const [detected, sessions] = await Promise.all([
    pathExists(source.dir),
    inspectSessions(source),
  ]);
  return { id: source.id, detected, sourceDir: source.dir, sessions };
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
  ipcMain.handle(PlatformChannels.ExternalImportInspect, async (): Promise<ExternalImportInspectResult> => {
    const sources = await Promise.all(sourceDefinitions().map(inspectSource));
    return { sources };
  });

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
}
