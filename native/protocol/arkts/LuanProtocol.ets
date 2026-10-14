// 由 scripts/build-native-protocol.mts 生成，勿手改（改协议请改 packages/shared 的 zod schema）。
// 未知字段：**忽略**（与另外两端一致；见 native/README.md）。ArkTS 没有反射式反序列化，
// 所以这里给的是手写校验器：失败时带 path，便于与另外两端对齐"拒绝在同一个字段上"。

export type LuanParseResult<T> = { ok: true; value: T } | { ok: false; path: string };

export interface ConversationRowTarget {
  rowId: number;
  entityId: string;
}

export type StreamablePath = "text" | "inputText" | "output.text" | "summaryText";

export interface HostCapabilities {
  nativeDialogs: boolean;
  localTerminal: boolean;
  binaryFrames: boolean;
  compression: "none" | "permessage-deflate";
  workspaceHookReview?: boolean;
  independentPlanState?: boolean;
  workflowRunDeltas?: boolean;
}

export interface AttachmentRef {
  ref: string;
  fileName: string;
  mime: string;
  bytes: number;
  previewRef?: string;
}

export function parseConversationRowTarget(value: unknown): LuanParseResult<ConversationRowTarget> {
  const fail = (path: string): LuanParseResult<ConversationRowTarget> => { return { ok: false, path } };
  if (typeof value !== "object" || value === null || Array.isArray(value)) return fail("");
  const record = value as Record<string, unknown>;
  if (typeof record["rowId"] !== "number") return fail("rowId");
  if (!Number.isInteger(record["rowId"])) return fail("rowId");
  if (typeof record["entityId"] !== "string") return fail("entityId");
  return { ok: true, value: value as ConversationRowTarget };
}

export function parseStreamablePath(value: unknown): LuanParseResult<StreamablePath> {
  if (typeof value !== "string" || !["text", "inputText", "output.text", "summaryText"].includes(value)) return { ok: false, path: "" };
  return { ok: true, value: value as StreamablePath };
}

export function parseHostCapabilities(value: unknown): LuanParseResult<HostCapabilities> {
  const fail = (path: string): LuanParseResult<HostCapabilities> => { return { ok: false, path } };
  if (typeof value !== "object" || value === null || Array.isArray(value)) return fail("");
  const record = value as Record<string, unknown>;
  if (typeof record["nativeDialogs"] !== "boolean") return fail("nativeDialogs");
  if (typeof record["localTerminal"] !== "boolean") return fail("localTerminal");
  if (typeof record["binaryFrames"] !== "boolean") return fail("binaryFrames");
  if (typeof record["compression"] !== "string" || !["none", "permessage-deflate"].includes(record["compression"])) return fail("compression");
  if (record["workspaceHookReview"] !== undefined && record["workspaceHookReview"] !== null) {
    if (typeof record["workspaceHookReview"] !== "boolean") return fail("workspaceHookReview");
  }
  if (record["independentPlanState"] !== undefined && record["independentPlanState"] !== null) {
    if (typeof record["independentPlanState"] !== "boolean") return fail("independentPlanState");
  }
  if (record["workflowRunDeltas"] !== undefined && record["workflowRunDeltas"] !== null) {
    if (typeof record["workflowRunDeltas"] !== "boolean") return fail("workflowRunDeltas");
  }
  return { ok: true, value: value as HostCapabilities };
}

export function parseAttachmentRef(value: unknown): LuanParseResult<AttachmentRef> {
  const fail = (path: string): LuanParseResult<AttachmentRef> => { return { ok: false, path } };
  if (typeof value !== "object" || value === null || Array.isArray(value)) return fail("");
  const record = value as Record<string, unknown>;
  if (typeof record["ref"] !== "string") return fail("ref");
  if (typeof record["fileName"] !== "string") return fail("fileName");
  if (typeof record["mime"] !== "string") return fail("mime");
  if (typeof record["bytes"] !== "number") return fail("bytes");
  if (record["previewRef"] !== undefined && record["previewRef"] !== null) {
    if (typeof record["previewRef"] !== "string") return fail("previewRef");
  }
  return { ok: true, value: value as AttachmentRef };
}
