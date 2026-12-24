/**
 * 「数据导入 → 从应用导入」的会话来源适配器。
 *
 * 各来源只负责回答两件事：
 * 1. 哪些文件是会话（`listSessionFiles`）——检测计数与扫描都用它，避免"检测到 N 条"和
 *    "实际能导入 M 条"对不上；
 * 2. 怎么把一条会话解析成统一中间格式（`parse`）——落盘/索引/去重由 Quin 侧统一负责。
 *
 * 解析不出可见对话的来源**不要**在这里硬凑：返回 null 并让注册表把该源标成不支持，
 * 比给用户一个导入了却打不开的会话诚实得多。
 */
import type {
  ExternalImportedSession,
  ExternalImportedSessionCandidate,
  ExternalImportedSessionMessage,
  ExternalImportSourceId,
} from "@quin/shared";
import { deriveSessionTitle } from "@quin/services/node";

export interface ExternalSessionSourceAdapter {
  readonly sourceId: ExternalImportSourceId;
  /** 该来源真正会被导入的会话文件，一条会话一个路径。 */
  listSessionFiles(): Promise<string[]>;
  /** 扫描可导入会话：元信息 + 真实可见消息条数。 */
  scan(): Promise<ExternalImportedSessionCandidate[]>;
  /**
   * 解析完整正文。
   *
   * `targetWorkspacePath` 是调用方（UI）已经解析好的归属：先按来源原路径匹配 Quin 已有
   * 工作区，匹配不到时用用户指定的目标工作区。解析器**必须**采信它，不能自己再猜一次——
   * 否则 taskId（含 workspacePath 的哈希）会在扫描与导入之间漂移。
   */
  parse(
    candidate: ExternalImportedSessionCandidate,
    targetWorkspacePath: string,
  ): Promise<ExternalImportedSession>;
}

/**
 * 候选标题：来源自己没有标题时，用首条可见用户消息生成。
 * 与落库后的任务标题共用 services 的同一份截断口径，避免列表和详情两处不一致。
 */
export function deriveCandidateTitle(
  messages: readonly ExternalImportedSessionMessage[],
): string | undefined {
  const firstUserMessage = messages.find(
    (message) => message.role === "user" && message.content.trim().length > 0,
  );
  if (!firstUserMessage) {
    return undefined;
  }
  const title = deriveSessionTitle(firstUserMessage.content, []);
  return title.length > 0 ? title : undefined;
}

export function buildCandidate(params: {
  sourceId: ExternalImportSourceId;
  sessionId: string;
  sourcePath: string;
  workspacePath?: string;
  workspaceName?: string;
  title?: string;
  createdAt?: number;
  updatedAt?: number;
  messageCount: number;
}): ExternalImportedSessionCandidate {
  const updatedAt = params.updatedAt ?? params.createdAt ?? Date.now();
  return {
    sourceId: params.sourceId,
    sessionId: params.sessionId,
    sourcePath: params.sourcePath,
    ...(params.workspacePath ? { workspacePath: params.workspacePath } : {}),
    ...(params.workspaceName ? { workspaceName: params.workspaceName } : {}),
    ...(params.title ? { title: params.title } : {}),
    createdAt: params.createdAt ?? updatedAt,
    updatedAt,
    messageCount: params.messageCount,
  };
}

/**
 * 扫描会话文件：逐条解析，解析不出可见对话的（空壳会话、纯注入会话）直接不出现。
 * 这样 UI 上"能勾选的"就是"真的导得进来的"。
 */
export async function scanSessionFiles(params: {
  sourceId: ExternalImportSourceId;
  files: readonly string[];
  readCandidate: (filePath: string) => Promise<ExternalImportedSessionCandidate | null>;
}): Promise<ExternalImportedSessionCandidate[]> {
  const candidates: ExternalImportedSessionCandidate[] = [];
  for (const filePath of params.files) {
    try {
      const candidate = await params.readCandidate(filePath);
      if (candidate) {
        candidates.push(candidate);
      }
    } catch {
      // 单条会话解析失败按"这条导不动"处理：不让一条坏文件吞掉整次扫描。
    }
  }
  candidates.sort((left, right) => right.updatedAt - left.updatedAt);
  return candidates;
}
