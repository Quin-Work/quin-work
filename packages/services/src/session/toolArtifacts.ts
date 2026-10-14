import { ServiceChannels, type ToolArtifactListItem } from "@quin/shared";
import { createServiceDescriptor } from "../descriptors.js";

/**
 * 工具产物的**清单面**（PRD-Quin-Work.md FR-20：画布要"这个工作区有哪些图"）。
 *
 * 边界值得写清：写产物的是 Agent 运行时（CLI）进程，读清单的是窗口 Host，
 * 两者**不是同一个进程**——所以这里不做任何"缓存一份到内存"的设计，
 * 每次调用都按 `@quin/shared/tool-artifacts` 那一份共享布局去读目录：
 * 缓存会让"刚生成的图"看不见，而那正是这个面存在的理由。
 *
 * 作用域是 **workspace**，不是单个会话：磁盘上目录名是 `sess_<uuid>`，
 * 会话集合由任务索引给出（`taskId` 与 Agent `sessionId` 同值），
 * 再把每个会话目录里的产物聚合起来。调用方传路径当会话名是**错的**——
 * 那样拼出来的目录永远不存在，清单永远为空，而空清单看起来就像"还没生成过"。
 *
 * 只有一个动词：`list`。产物内容的读取走既有的附件读链路（`quin-artifact://…`），
 * 不在这里开第二扇门。
 */
export interface IToolArtifactsService {
  /** 列出某工作区**全部会话**的工具产物（新→旧）。没有产物时返回空数组，不报错。 */
  list(params: {
    workspacePath: string;
    workspaceIdentity?: string;
    limit?: number;
  }): Promise<readonly ToolArtifactListItem[]>;
  /**
   * 读取一个产物的内容（FR-16.6 出站半边：Bot 把产物回传给聊天要用）。
   * 产物已被清理时返回 null——调用方按"读不到"处理，不要重试。
   */
  read(params: { item: ToolArtifactListItem }): Promise<Uint8Array | null>;
}

export const IToolArtifactsService = createServiceDescriptor<IToolArtifactsService>(
  ServiceChannels.ToolArtifacts,
);
