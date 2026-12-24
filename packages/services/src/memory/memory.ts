import type { Memory, MemoryConfig } from "@quin/shared";
import { ServiceChannels } from "@quin/shared";
import { createServiceDescriptor } from "../descriptors.js";

export const PROJECT_MEMORY_PREVIEW_LIMIT_EXCEEDED_ERROR_CODE =
  "PROJECT_MEMORY_PREVIEW_LIMIT_EXCEEDED";
export const PROJECT_MEMORY_FILE_CHANGED_ERROR_CODE = "PROJECT_MEMORY_FILE_CHANGED";
/** 索引文件 `MEMORY.md` 只由抽取流程维护，不从 UI 改写。 */
export const PROJECT_MEMORY_INDEX_PROTECTED_ERROR_CODE = "PROJECT_MEMORY_INDEX_PROTECTED";
/** 用户取消或版本冲突之外的写失败（权限、磁盘、并发消失）统一带上它。 */
export const PROJECT_MEMORY_WRITE_FAILED_ERROR_CODE = "PROJECT_MEMORY_WRITE_FAILED";
/** 导入记忆时目标文件已存在：独占创建（`wx`）失败，原文件保持不变。 */
export const PROJECT_MEMORY_FILE_EXISTS_ERROR_CODE = "PROJECT_MEMORY_FILE_EXISTS";

/** 记忆条目类型，与 core 侧 `MEMORY_RECALL_TYPES` 同集合（跨进程边界用字符串约束）。 */
export const PROJECT_MEMORY_TYPES = ["user", "feedback", "project", "reference"] as const;

export type ProjectMemoryType = (typeof PROJECT_MEMORY_TYPES)[number];

/**
 * 记忆条目的 frontmatter 元数据（PRD-Quin-Work.md FR-18.M4）。
 *
 * `pinned` / `ignored` 是用户对检索结果的**人工修正**手段：
 * - `pinned`：固定，**每轮都注入**，不参与打分竞争（用户知道这条重要，不该被关键词漏掉）；
 * - `ignored`：忽略，**不进入检索**，但文件仍在——比删除可逆，用于"这条是错的但我想留着证据"。
 */
export interface ProjectMemoryMetadata {
  /** frontmatter `metadata.type`（兼容顶层 `type`）。 */
  type?: ProjectMemoryType;
  /** frontmatter `description`。 */
  description?: string;
  pinned: boolean;
  ignored: boolean;
  /** frontmatter `metadata.originSessionId`：这条记忆由哪次会话产生，可跳回原会话。 */
  originSessionId?: string;
  /**
   * frontmatter `metadata.confidence`（0–1）：抽取时对"这条记忆以后还有用"的把握（FR-18.M3）。
   * 缺省表示没评过，不等于 0——**不评分的条目不该被当成低置信度淘汰**。
   */
  confidence?: number;
  /** frontmatter `metadata.expiresAt`（ISO 时间）：到点即视为过期，可从候选中淘汰。 */
  expiresAtMs?: number;
  /** frontmatter `metadata.invalidated: true`：已被新事实推翻，保留文件但不再注入。 */
  invalidated?: boolean;
}

export interface ProjectMemoryFileSummary extends ProjectMemoryMetadata {
  name: string;
  /** 已由 MemoryService 校验并限制在本地 Project Memory 根目录内的实际路径。 */
  path: string;
  kind: "index" | "item";
  size: number;
  updatedAt: number;
}

export interface ProjectMemoryWorkspaceSummary {
  id: string;
  label: string;
  updatedAt: number;
  files: ProjectMemoryFileSummary[];
}

export interface IMemoryService {
  /**
   * 加载指定 agent 的 memory 文件
   * @param workspacePath workspace 路径
   * @param agentId agent ID (如 'claude', 'gemini' 等)
   */
  loadMemory(params: {
    workspacePath: string;
    agentId: string;
  }): Promise<{ memory: Memory | null }>;

  /**
   * 保存 memory 配置
   */
  saveMemory(params: {
    workspacePath: string;
    agentId: string;
    config: MemoryConfig;
  }): Promise<void>;

  /**
   * 清除 memory 内容
   */
  clearMemory(params: {
    workspacePath: string;
    agentId: string;
  }): Promise<void>;

  /**
   * 获取用户级 memory 目录路径，并确保目录存在
   */
  getUserMemoryDirectory(): Promise<{ path: string }>;

  /** 列出当前本地 profile 中可查看的 Project Memory。 */
  listProjectMemories(): Promise<ProjectMemoryWorkspaceSummary[]>;

  /** 原样读取一个 Project Memory Markdown 文件。 */
  readProjectMemoryFile(params: {
    workspaceId: string;
    fileName: string;
  }): Promise<{ content: string; updatedAt: number; metadata: ProjectMemoryMetadata }>;

  /**
   * 覆盖写入一个记忆条目（FR-18.M4「编辑」）。
   *
   * `expectedUpdatedAt` 是乐观并发：调用方带着它读到的时间戳回来，
   * 与磁盘不一致时拒绝写入——否则 UI 里打开的旧内容会无声覆盖抽取子代理刚写的新内容。
   */
  writeProjectMemoryFile(params: {
    workspaceId: string;
    fileName: string;
    content: string;
    expectedUpdatedAt?: number;
  }): Promise<{ updatedAt: number }>;

  /**
   * 导入一条外部记忆：**独占新建**项目记忆条目文件（数据导入页用）。
   *
   * 与 {@link writeProjectMemoryFile} 的差别只在「能不能新建」：编辑入口要求文件已经存在，
   * 而外部导入经常是该工作区的第一条记忆。这里允许自动创建 `<projects>/<workspaceId>/memory`
   * 目录，但文件本身用 `wx` 独占创建——同名已存在时抛 {@link PROJECT_MEMORY_FILE_EXISTS_ERROR_CODE}，
   * 绝不覆盖既有内容。`content` 原样落盘（调用方负责带上合法 frontmatter 与正文）。
   */
  importProjectMemoryFile(params: {
    workspaceId: string;
    fileName: string;
    content: string;
  }): Promise<{ created: true; updatedAt: number }>;

  /** 删除一个记忆条目（FR-18.M4「删除」）。索引 `MEMORY.md` 不在可删范围。 */
  deleteProjectMemoryFile(params: { workspaceId: string; fileName: string }): Promise<void>;

  /** 设置固定 / 忽略（FR-18.M4「固定」「忽略」），只改 frontmatter，正文原样保留。 */
  /**
   * 写生命周期字段（FR-18.M3）：置信度、过期时间、失效标记。
   * `null` 表示清掉该字段（例如把已失效的条目标回可用）。
   */
  setProjectMemoryLifecycle(params: {
    workspaceId: string;
    fileName: string;
    confidence?: number | null;
    expiresAt?: string | null;
    invalidated?: boolean;
  }): Promise<{ updatedAt: number }>;
  setProjectMemoryFlags(params: {
    workspaceId: string;
    fileName: string;
    pinned?: boolean;
    ignored?: boolean;
  }): Promise<{ updatedAt: number }>;

  /**
   * 一键导出某个工作区的全部记忆（FR-18 验收：「一键导出/清空可用」）。
   *
   * 导的是**条目正文**，不是内部存储结构：用户拿到的应该是一份能读、能带走、能贴进别处的
   * Markdown，而不是一堆带 frontmatter 的文件名。索引 `MEMORY.md` 不进导出——它是抽取器
   * 生成的派生视图，条目才是记忆本身。
   */
  exportProjectMemories(params: {
    workspaceId: string;
  }): Promise<{ fileName: string; content: string; entryCount: number }>;

  /**
   * 一键清空某个工作区的记忆条目（FR-18 验收）。
   *
   * **不动索引 `MEMORY.md`**：它是抽取器维护的派生视图，删条目后下次抽取会重算；
   * 而查看器本来就容忍"索引里列的文件已不在"（会提示刷新）。反过来若在这里重写索引，
   * 就变成第二个写者，两边迟早打架。
   *
   * 返回真实删掉的条数，调用方据此给出明确回执——"清空完了"与"本来就没有"要能分开。
   */
  clearProjectMemories(params: { workspaceId: string }): Promise<{ deletedCount: number }>;

  /**
   * 把一条记忆并入另一条（FR-18.M4 的「合并」）。
   *
   * 语义按 `packages/services/src/memory/SPEC.md`：**目标保留身份**（name/description/标记不变），
   * 来源正文追加到目标正文之后并带来源标注，然后删除来源。
   *
   * 先写后删：目标写成功才删来源——反序会让一次写失败变成单向的数据丢失。
   */
  mergeProjectMemories(params: {
    workspaceId: string;
    targetFileName: string;
    sourceFileName: string;
    /** 目标正文的乐观并发凭据；与 `writeProjectMemoryFile` 同一条路径。 */
    expectedTargetUpdatedAt?: number;
  }): Promise<{ updatedAt: number; mergedChars: number }>;
}

export const IMemoryService = createServiceDescriptor<IMemoryService>(
  ServiceChannels.Memory,
);
