/**
 * 外部编码工具数据导入（数据导入「从应用导入」）。
 *
 * 检测与解析收敛在 main：只有这里能读其它应用的家目录数据。三个来源各按
 * 「能确定的默认路径」探测——路径不存在就是未检测到，不做模糊猜测。
 * 导入分两类实现：
 * - MCP：解析各源配置，逐条 upsert 进 Quin 的 MCP 用户目录（复用既有服务面）；
 * - 记忆：只把 Markdown 内容带回 renderer，由 renderer 经 memoryService 落库
 *   （main 不绕过服务面直写业务存储）。
 * 任务记录 / 定时任务目前只做**检测计数**（supported=false）：各源会话格式差异大，
 * 在解析器落地前不给用户一个"导入了但打不开"的假成功。
 */
import { readFileSync } from "node:fs";
import { readFile, readdir, stat } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import {
  PlatformChannels,
  type ExternalImportInspectResult,
  type ExternalImportRunRequest,
  type ExternalImportRunResult,
  type ExternalImportSourceId,
  type ExternalImportSourceStatus,
  type ExternalImportCategoryStatus,
} from "@quin/shared";
import { ipcMain } from "electron";
import { saveCliMcpToUserDirectory } from "./mcpUserDirectory/index.js";

interface SourceDefinition {
  id: ExternalImportSourceId;
  dir: string;
  memoryFiles: string[];
  mcpJsonFiles: string[];
  /** codex 的 MCP 在 TOML 里，单独标注。 */
  mcpTomlFiles: string[];
  sessionDir: string;
}

function sourceDefinitions(): SourceDefinition[] {
  const home = homedir();
  return [
    {
      id: "claude-code",
      dir: join(home, ".claude"),
      memoryFiles: [join(home, ".claude", "CLAUDE.md")],
      mcpJsonFiles: [join(home, ".claude.json")],
      mcpTomlFiles: [],
      sessionDir: join(home, ".claude", "projects"),
    },
    {
      id: "codex",
      dir: join(home, ".codex"),
      memoryFiles: [join(home, ".codex", "AGENTS.md")],
      mcpJsonFiles: [],
      mcpTomlFiles: [join(home, ".codex", "config.toml")],
      sessionDir: join(home, ".codex", "sessions"),
    },
    {
      id: "kimi-code",
      dir: join(home, ".kimi-code"),
      memoryFiles: [join(home, ".kimi-code", "AGENTS.md")],
      mcpJsonFiles: [join(home, ".kimi-code", "mcp.json")],
      mcpTomlFiles: [],
      sessionDir: join(home, ".kimi-code", "sessions"),
    },
    {
      // 上游同源产品（本产品的前身）的数据目录：MCP 在 cli/config.json 的 mcpServers 段。
      id: "zcode",
      dir: join(home, ".zcode"),
      memoryFiles: [join(home, ".zcode", "AGENTS.md")],
      mcpJsonFiles: [join(home, ".zcode", "cli", "config.json")],
      mcpTomlFiles: [],
      sessionDir: join(home, ".zcode", "cli", "rollout"),
    },
    {
      // WorkBuddy：记忆是根目录三份身份文件 + app/memory；会话在 app/session。
      id: "workbuddy",
      dir: join(home, ".workbuddy"),
      memoryFiles: [
        join(home, ".workbuddy", "IDENTITY.md"),
        join(home, ".workbuddy", "USER.md"),
        join(home, ".workbuddy", "SOUL.md"),
      ],
      mcpJsonFiles: [],
      mcpTomlFiles: [],
      sessionDir: join(home, ".workbuddy", "app", "session"),
    },
    {
      // Qoder：agent 侧数据目录是 ~/.qoder（IDE 自身的 VS Code 用户数据另在
      // %APPDATA%/Qoder，不是这里的探测目标）。用户级指令是 AGENTS.md，另有
      // memory.md 作为跨项目记忆；MCP 读配置目录下的 mcp.json（也认 .mcp.json）；
      // 会话落在 projects/<项目>/<会话>.jsonl。
      id: "qoder",
      dir: join(home, ".qoder"),
      memoryFiles: [
        join(home, ".qoder", "AGENTS.md"),
        join(home, ".qoder", "memory.md"),
      ],
      mcpJsonFiles: [
        join(home, ".qoder", "mcp.json"),
        join(home, ".qoder", ".mcp.json"),
      ],
      mcpTomlFiles: [],
      sessionDir: join(home, ".qoder", "projects"),
    },
    {
      // MiniMax Code：数据目录默认 ~/.minimax（设置里可改，改了就不再命中）。
      // MCP 现行布局在 mcp/mcp.json，旧布局在根 mcp.json；用户级记忆是
      // memory/user.md；会话记录在 v2/sessions/<年>/<月>/<日>/<会话>/messages.jsonl。
      id: "minimax-code",
      dir: join(home, ".minimax"),
      memoryFiles: [join(home, ".minimax", "memory", "user.md")],
      mcpJsonFiles: [
        join(home, ".minimax", "mcp", "mcp.json"),
        join(home, ".minimax", "mcp.json"),
      ],
      mcpTomlFiles: [],
      sessionDir: join(home, ".minimax", "v2", "sessions"),
    },
    {
      // Trae（国内版 Trae CN）：家目录数据在 ~/.trae-cn。MCP 服务器与用户规则由
      // IDE 侧托管，落在 %APPDATA% 的 VS Code 存储里，没有可读的独立配置文件，
      // 因此这里只探测会话记忆：memory/projects/<项目>/<日期>/session_memory_<会话>.jsonl。
      id: "trae",
      dir: join(home, ".trae-cn"),
      memoryFiles: [],
      mcpJsonFiles: [],
      mcpTomlFiles: [],
      sessionDir: join(home, ".trae-cn", "memory", "projects"),
    },
    {
      // DeepSeek Harness：harness home 默认 ~/.dsh（可用 DSH_HOME 覆盖）。
      // 用户全局指令是 $DSH_HOME/AGENTS.md；MCP 由 profile 的 cordis.patch.yml
      // 插件配置，没有独立配置文件，故不探测；会话在
      // sessions/<项目>/<会话>/session.v4.jsonl.zstd（zstd 压缩）。
      id: "deepseek-harness",
      dir: join(home, ".dsh"),
      memoryFiles: [join(home, ".dsh", "AGENTS.md")],
      mcpJsonFiles: [],
      mcpTomlFiles: [],
      sessionDir: join(home, ".dsh", "sessions"),
    },
    {
      // PI：用户级数据都在 agent 目录 ~/.pi/agent（可用 PI_CODING_AGENT_DIR 覆盖）。
      // MCP 是 mcp.json 的 mcpServers 段；用户指令文件 AGENTS.md；
      // 会话在 sessions/<工作目录>/<时间戳>_<会话 id>.jsonl。
      id: "pi",
      dir: join(home, ".pi", "agent"),
      memoryFiles: [join(home, ".pi", "agent", "AGENTS.md")],
      mcpJsonFiles: [join(home, ".pi", "agent", "mcp.json")],
      mcpTomlFiles: [],
      sessionDir: join(home, ".pi", "agent", "sessions"),
    },
  ];
}

async function pathExists(target: string): Promise<boolean> {
  try {
    await stat(target);
    return true;
  } catch {
    return false;
  }
}

async function countJsonlFiles(dir: string, depth: number): Promise<number> {
  if (depth > 4) return 0;
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return 0;
  }
  let count = 0;
  for (const entry of entries) {
    const abs = join(dir, entry.name);
    if (entry.isDirectory()) count += await countJsonlFiles(abs, depth + 1);
    else if (entry.isFile() && isSessionRecord(entry.name)) count += 1;
  }
  return count;
}

/** DeepSeek Harness 的会话是 zstd 压缩的 .jsonl.zstd，和 .jsonl 一样算一条记录。 */
function isSessionRecord(fileName: string): boolean {
  return fileName.endsWith(".jsonl") || fileName.endsWith(".jsonl.zstd");
}

async function countSessions(sessionDir: string): Promise<number> {
  if (!(await pathExists(sessionDir))) return 0;
  return countJsonlFiles(sessionDir, 0);
}

async function firstExisting(paths: readonly string[]): Promise<string | null> {
  for (const path of paths) {
    if (await pathExists(path)) return path;
  }
  return null;
}

function category(found: boolean, count: number, supported: boolean): ExternalImportCategoryStatus {
  return { found, count, supported };
}

async function inspectSource(source: SourceDefinition): Promise<ExternalImportSourceStatus> {
  const detected = await pathExists(source.dir);
  const sessionCount = await countSessions(source.sessionDir);
  const memoryPath = await firstExisting(source.memoryFiles);
  const mcpPath = await firstExisting([...source.mcpJsonFiles, ...source.mcpTomlFiles]);
  return {
    id: source.id,
    detected,
    sourceDir: source.dir,
    categories: {
      sessions: category(sessionCount > 0, sessionCount, false),
      automations: category(false, 0, false),
      memory: category(memoryPath !== null, memoryPath ? 1 : 0, true),
      mcp: category(mcpPath !== null, mcpPath ? 1 : 0, true),
    },
  };
}

interface ParsedMcpServer {
  name: string;
  config: {
    command?: string;
    args?: string[];
    env?: Record<string, string>;
    url?: string;
  };
}

function parseJsonMcpServers(filePath: string): ParsedMcpServer[] {
  const parsed: ParsedMcpServer[] = [];
  try {
    const raw = JSON.parse(readFileSyncUtf8(filePath)) as {
      mcpServers?: Record<string, { command?: string; args?: string[]; env?: Record<string, string>; url?: string }>;
    };
    for (const [name, config] of Object.entries(raw.mcpServers ?? {})) {
      parsed.push({ name, config: { ...config } });
    }
  } catch {
    // 解析失败按 0 条处理：导入向导如实报 0，不猜格式。
  }
  return parsed;
}

// 允许同步读（调用点都在 async 包裹内，文件都很小）；避免为每行 TOML 造异步状态机。
function readFileSyncUtf8(filePath: string): string {
  return readFileSync(filePath, "utf8");
}

/**
 * 最小 TOML 解析：只认 codex config.toml 里 `[mcp_servers.<name>]` 段的
 * command / args / env 三种键。多余字段忽略——导入是加法，不搬全部配置。
 */
function parseTomlMcpServers(filePath: string): ParsedMcpServer[] {
  const parsed: ParsedMcpServer[] = [];
  let current: ParsedMcpServer | null = null;
  let content: string;
  try {
    content = readFileSyncUtf8(filePath);
  } catch {
    return parsed;
  }
  for (const rawLine of content.split(/\r?\n/u)) {
    const line = rawLine.trim();
    const section = /^\[mcp_servers\.(.+?)\]$/u.exec(line);
    if (section) {
      const name = section[1] ?? "";
      const server: ParsedMcpServer = { name, config: {} };
      current = server;
      parsed.push(server);
      continue;
    }
    if (!current || line.startsWith("#") || line.startsWith("[")) continue;
    const pair = /^([A-Za-z_]+)\s*=\s*(.+)$/u.exec(line);
    if (!pair) continue;
    const key = pair[1];
    const rawValue = pair[2];
    if (key === undefined || rawValue === undefined) continue;
    const server = current;
    const value = rawValue.trim().replace(/^"|"$/gu, "");
    if (key === "command") server.config.command = value;
    else if (key === "args") {
      try {
        const args = JSON.parse(rawValue.replace(/'/gu, '"'));
        if (Array.isArray(args)) server.config.args = args.map(String);
      } catch {
        // args 解析失败就跳过该键，其余字段照常导入。
      }
    } else if (key === "env") {
      try {
        const env = JSON.parse(rawValue.replace(/([{,]\s*)([A-Za-z_][A-Za-z0-9_]*)\s*=/gu, '$1"$2"='));
        if (env && typeof env === "object") {
          server.config.env = Object.fromEntries(
            Object.entries(env as Record<string, unknown>).map(([k, v]) => [k, String(v)]),
          );
        }
      } catch {
        // env 同上。
      }
    }
  }
  return parsed.filter((server) => server.config.command || server.config.url);
}

export function registerDesktopExternalImportIpc(): void {
  ipcMain.handle(PlatformChannels.ExternalImportInspect, async (): Promise<ExternalImportInspectResult> => {
    const sources = await Promise.all(sourceDefinitions().map(inspectSource));
    return { sources };
  });

  ipcMain.handle(
    PlatformChannels.ExternalImportRun,
    async (_event, request: ExternalImportRunRequest): Promise<ExternalImportRunResult> => {
      const source = sourceDefinitions().find((candidate) => candidate.id === request.sourceId);
      const result: ExternalImportRunResult = { importedMcp: 0, memoryItems: [], skipped: [], errors: [] };
      if (!source) {
        result.errors.push(`unknown source: ${request.sourceId}`);
        return result;
      }

      if (request.importMcp) {
        const jsonPath = await firstExisting(source.mcpJsonFiles);
        const tomlPath = await firstExisting(source.mcpTomlFiles);
        const servers = [
          ...(jsonPath ? parseJsonMcpServers(jsonPath) : []),
          ...(tomlPath ? parseTomlMcpServers(tomlPath) : []),
        ];
        for (const server of servers) {
          try {
            await saveCliMcpToUserDirectory({
              action: "upsert",
              source: "quinagentmcp",
              name: server.name,
              config: server.config,
            });
            result.importedMcp += 1;
          } catch (error) {
            result.errors.push(`mcp ${server.name}: ${error instanceof Error ? error.message : String(error)}`);
          }
        }
      }

      if (request.importMemory) {
        for (const memoryPath of source.memoryFiles) {
          if (!(await pathExists(memoryPath))) continue;
          try {
            const content = await readFile(memoryPath, "utf8");
            if (content.trim().length === 0) continue;
            const base = memoryPath.split(/[\\/]/u).at(-1)?.replace(/\.md$/iu, "") ?? "memory";
            result.memoryItems.push({
              fileName: `imported-${source.id}-${base}.md`,
              content,
            });
          } catch (error) {
            result.errors.push(`memory: ${error instanceof Error ? error.message : String(error)}`);
          }
        }
      }

      if (!request.importMcp) result.skipped.push("mcp");
      if (!request.importMemory) result.skipped.push("memory");
      result.skipped.push("sessions", "automations");
      return result;
    },
  );
}
