// 会话工具设计 0.8：旧 ReadSessionContext 的公共契约已随工具一起删除（上游 2026-11-03）。
// 本文件只为 Quin 仍保留的两个话题遗留实现（topic-archive.ts / topic-resource.ts）提供
// 最小类型形状：不导出到 @quin/contracts，不参与 provider schema，也不再有新的调用方。

export type LegacyReadSessionContextStrategy = "relevant" | "handoff" | "topic";

export interface LegacyReadSessionContextAttachment {
  inputId?: string;
  messageId: string;
  index?: number;
}

export interface LegacyReadSessionContextInput {
  sessionId: string;
  query: string;
  strategy: LegacyReadSessionContextStrategy;
  cursor?: number;
  attachment?: LegacyReadSessionContextAttachment;
  maxTokens?: number;
}

export interface LegacyReadSessionContextReference {
  messageId: string;
  partId?: string;
  index?: number;
  role?: "user" | "assistant";
  reason?: string;
}

export interface LegacyReadSessionContextOutput {
  status: "success" | "not_found" | "failed";
  sessionId: string;
  title?: string;
  directory?: string;
  path?: string;
  strategy: LegacyReadSessionContextStrategy;
  query: string;
  source: "lite" | "local" | "fallback" | "none";
  content: string;
  messageCount: number;
  selectedMessageCount?: number;
  truncated: boolean;
  error?: string;
  nextCursor?: number;
  references?: LegacyReadSessionContextReference[];
}
