import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import {
  parseToolArtifactFileName,
  TOOL_ARTIFACT_LIST_MAX,
  buildToolArtifactUri,
  resolveToolArtifactSessionDir,
  type ToolArtifactListItem,
} from "@luan/shared/tool-artifacts";
import { resolveConfigPath, resolveLuanStorageRoot } from "../subagents/subagentStorage.js";
import type { IToolArtifactsService } from "./toolArtifacts.js";

/** 会话清单的来源：只要「某个工作区有哪些 taskId」这一件事。 */
export interface ToolArtifactsTaskScopeSource {
  listTasks(params: {
    workspacePath: string;
    workspaceIdentity?: string;
  }): Promise<readonly { taskId: string }[]>;
}

export interface CreateToolArtifactsServiceOptions {
  /** 产物根目录；默认 `<data>/.luan/cli/artifacts`。 */
  artifactsRootDir?: string;
  /** 会话集合的来源（窗口 Host 传 `luanTaskService`）。缺席时清单为空。 */
  taskScope?: ToolArtifactsTaskScopeSource;
  /** 单个会话目录要扫的条目上限，防止一个病态目录拖垮整次刷新。 */
  maxEntriesPerSession?: number;
}

const DEFAULT_MAX_ENTRIES_PER_SESSION = 500;

/**
 * 工具产物清单的 Host 侧实现（FR-20）。
 *
 * 它是**纯读**：按 `@luan/shared/tool-artifacts` 的共享布局读 CLI 写下的那个目录
 *（`<storage.dir>/cli/artifacts/<sessionId>/…`），不改任何状态、不缓存。
 *
 * 两处换算都在这里，且只在这里：
 *
 * 1. **作用域**：调用方给的是 workspace，磁盘上是 `sess_<uuid>`。中间那一步
 *    （workspace → 该工作区的 taskId 集合）由任务索引提供——少了它就只能拿
 *    workspace 路径当目录名去拼，拼出来的目录永远不存在，于是「读不到」被伪装成
 *    「没生成过」。
 * 2. **根目录**：写产物的是 Agent 运行时，它按 `LUAN_STORAGE_DIR` → 用户配置
 *    （`~/.luan/cli/config.json` 的 `storage.dir`）→ `~/.luan` 决定落点。
 *    Host 侧若写死 `~/.luan/cli/artifacts`，用户改过 `storage.dir` 就会静默读空——
 *    同样与「还没生成过」同形。所以根目录每次调用都按同一份配置重算
 *    （`resolveLuanStorageRoot`，与 subagents/skills 共用一个所有者），不做缓存。
 *
 * ⚠️ 仍未覆盖：Agent 侧 `createConfig` 还有 **workspace 级 config** 的 project 层也能改
 * `storage.dir`。复刻项目配置发现规则属于 CLI 侧知识，Host 这里不猜；
 * 真需要时用 `artifactsRootDir` 显式注入。（宁可少覆盖一种，也不多造一套解析。）
 */
export function createToolArtifactsService(
  options: CreateToolArtifactsServiceOptions = {},
): IToolArtifactsService {
  const maxEntriesPerSession = options.maxEntriesPerSession ?? DEFAULT_MAX_ENTRIES_PER_SESSION;

  async function listSessionArtifacts(
    rootDir: string,
    sessionId: string,
    remaining: number,
  ): Promise<ToolArtifactListItem[]> {
    const sessionDir = resolveToolArtifactSessionDir(rootDir, sessionId);
    let entries: string[];
    try {
      entries = await readdir(sessionDir);
    } catch {
      // 该会话还没产出过任何文件（或已被清理）：这是**正常**状态，不是错误。
      return [];
    }
    if (entries.length > maxEntriesPerSession) {
      entries = entries.slice(0, maxEntriesPerSession);
    }
    const artifacts: ToolArtifactListItem[] = [];
    for (const fileName of entries) {
      if (artifacts.length >= remaining) break;
      const id = parseToolArtifactFileName(fileName);
      if (!id) continue;
      const path = join(sessionDir, fileName);
      try {
        const fileStat = await stat(path);
        if (!fileStat.isFile()) continue;
        artifacts.push({
          bytes: fileStat.size,
          contentType: contentTypeForFileName(fileName),
          id,
          mtimeMs: fileStat.mtimeMs,
          sessionId,
          uri: buildToolArtifactUri(sessionId, id),
        });
      } catch {
        // 单个文件读不到不该让整份清单失败（目录可能在并发清理）。
        continue;
      }
    }
    return artifacts;
  }

  return {
    async list({ limit, workspaceIdentity, workspacePath }) {
      const taskScope = options.taskScope;
      if (!taskScope) return [];
      const requested = limit ?? TOOL_ARTIFACT_LIST_MAX;
      const effectiveLimit = Math.max(1, Math.min(Math.floor(requested), TOOL_ARTIFACT_LIST_MAX));

      // 每次调用重算根目录：用户改 `storage.dir` 后不该等重启才生效（本服务不缓存任何东西）。
      const rootDir = options.artifactsRootDir ?? (await resolveDefaultArtifactsRootDir());

      let tasks: readonly { taskId: string }[];
      try {
        tasks = await taskScope.listTasks({ workspaceIdentity, workspacePath });
      } catch {
        // 任务索引读不到时返回空清单：让调用方按"读不到"处理，不要在这里编造会话。
        return [];
      }

      // 同一次 list 里每个会话只扫一次；去重兜住索引里可能出现的重复 taskId。
      // 这里保留**原始** taskId：它要进 uri 与返回值，只有拼目录名时才做白名单化
      //（两者一旦混用，ID 里出现特殊字符时读回来的 uri 就对不上写出去的）。
      const sessionIds = [
        ...new Set(
          tasks.map((task) => task.taskId?.trim()).filter((id): id is string => Boolean(id)),
        ),
      ];

      const perSession = await Promise.all(
        sessionIds.map((sessionId) => listSessionArtifacts(rootDir, sessionId, effectiveLimit)),
      );
      const artifacts = perSession.flat();
      // 新→旧；同刻用 (会话, id) 兜底，保证同一目录两次列出顺序一致。
      artifacts.sort(
        (a, b) =>
          b.mtimeMs - a.mtimeMs ||
          a.sessionId.localeCompare(b.sessionId) ||
          a.id.localeCompare(b.id),
      );
      return artifacts.slice(0, effectiveLimit);
    },

    async read({ item }) {
      // 根目录与 list 同一套解析（不缓存）：用户改 storage.dir 后读的仍是现役目录。
      const rootDir = options.artifactsRootDir ?? (await resolveDefaultArtifactsRootDir());
      const sessionDir = resolveToolArtifactSessionDir(rootDir, item.sessionId);
      let entries: string[];
      try {
        entries = await readdir(sessionDir);
      } catch {
        return null;
      }
      // 文件名前半是 toolCallId（清单条目里没有），只能按 artifactId 反查匹配的那个文件。
      const fileName = entries.find((entry) => parseToolArtifactFileName(entry) === item.id);
      if (fileName === undefined) return null;
      try {
        return new Uint8Array(await readFile(join(sessionDir, fileName)));
      } catch {
        return null;
      }
    },
  };
}

/**
 * 默认产物根：跟随 **Agent 写入时用的那个 storage.dir**。
 *
 * `LUAN_STORAGE_DIR` 优先（运行时把它映射成 `storage.dir` 且在 `resolveWorkspaceStorageDir`
 * 里给 env 最高优先级），其次用户配置（`~/.luan/cli/config.json`，由 `resolveLuanStorageRoot`
 * 统一解析 `~/`、绝对与相对路径），最后 `~/.luan`。三条与写入方同源，不重复实现。
 *
 * 这里**刻意不用** `getLuanDataRootDir()`：它跟的是窗口 Host 自己的 `LUAN_DATA_BASE_DIR`，
 * 而 Agent 只在凭据 / 设备 id / provider runtime 三处读那个变量，**不拿它当 storage.dir**。
 * 便携安装下两者会分叉，用 host 的口径就会去读一个 Agent 从不写入的目录——又是静默空清单。
 */
async function resolveDefaultArtifactsRootDir(): Promise<string> {
  const envStorageDir = process.env.LUAN_STORAGE_DIR?.trim();
  const storageRoot = envStorageDir
    ? resolveConfigPath(envStorageDir)
    : await resolveLuanStorageRoot();
  return join(storageRoot, "cli", "artifacts");
}

/** 扩展名 → MIME。只认写方会产出的那几种；认不出就是二进制流。 */
function contentTypeForFileName(fileName: string): string {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".txt")) return "text/plain";
  if (lower.endsWith(".md")) return "text/markdown";
  if (lower.endsWith(".json")) return "application/json";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".pdf")) return "application/pdf";
  return "application/octet-stream";
}
