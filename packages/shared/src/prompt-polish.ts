// 智能优化提示词（Prompt Polish）的 HTTP 契约层：路径、请求 schema、SSE 事件与错误码表。
// 浏览器端产生请求、服务端校验——两端共用同一份 schema，避免各写一份迟早分叉
// （同 web-push.ts 的理由）。
import { z } from "zod";

export const PROMPT_POLISH_PATH = "/api/prompt-polish";

/** 润色角色白名单：决定服务端 roleHints 追加哪一套执行要点。 */
export const promptPolishRoleIdSchema = z.enum([
  "general",
  "task_planner",
  "debate_facilitator",
  "researcher",
  "presentation_designer",
  "data_analyst",
  "visualization_designer",
  "document_writer",
  "spreadsheet_analyst",
  "financial_analyst",
  "video_producer",
]);
export type PromptPolishRoleId = z.infer<typeof promptPolishRoleIdSchema>;

export const promptPolishRequestSchema = z
  .object({
    /** 待润色的用户正文（不含前导结构化前缀），trim 后 1~12000 字符。 */
    prompt: z.string().trim().min(1).max(12000),
    roleId: promptPolishRoleIdSchema,
    threadId: z.string().min(1).max(500).optional(),
    agentId: z.string().min(1).max(200).optional(),
  })
  .strict();
export type PromptPolishRequest = z.infer<typeof promptPolishRequestSchema>;

/** 可优化性判定的禁用原因语义键（UI 层映射 i18n 文案）。 */
export type PromptPolishDisabledReason = "empty" | "template" | "structured";

export interface PromptPolishTiming {
  promptBuildMs: number;
  modelResolveMs: number;
  responseHeadersMs: number;
  firstDeltaMs: number;
  deltaCount: number;
  providerMs: number;
  totalMs: number;
}

export interface PromptPolishErrorPayload {
  code: string;
  message: string;
  requestId: string;
  error_code: string;
  error_msg: string;
  error_reason: string;
  error_suggestion: string;
}

export type PromptPolishSseEvent =
  | { type: "start"; roleId: string }
  | { type: "delta"; text: string }
  | {
      type: "complete";
      polishedPrompt: string;
      roleId: string;
      model: { protocol: string; model: string };
      usage: { inputTokens: number; outputTokens: number };
      timing: PromptPolishTiming;
    }
  | { type: "error"; error: PromptPolishErrorPayload };

export interface PromptPolishResponse {
  polishedPrompt: string;
}

export interface PromptPolishErrorDetail {
  /** OA 平台错误码（OA.xxxxxxxx）。 */
  errorCode: string;
  httpStatus: number;
  message: string;
  reason: string;
  suggestion: string;
}

/**
 * 错误码表（code → OA 码 / HTTP 状态 / 文案）。仅在本功能边界内使用，
 * 不影响 Quin 其他端点的 `{ error }` 约定。
 */
export const PROMPT_POLISH_ERRORS: Record<string, PromptPolishErrorDetail> = {
  INVALID_PROMPT: {
    errorCode: "OA.04001001",
    httpStatus: 400,
    message: "Prompt 输入无效",
    reason: "Prompt 内容为空、过长或包含非法字段",
    suggestion: "检查 Prompt 内容后重试",
  },
  INVALID_POLISH_ROLE: {
    errorCode: "OA.04001002",
    httpStatus: 400,
    message: "润色角色不在此服务支持范围",
    reason: "roleId 不在服务白名单内",
    suggestion: "联系管理员配置所需角色",
  },
  INVALID_POLISH_CONTEXT: {
    errorCode: "OA.04001003",
    httpStatus: 403,
    message: "润色所需的任务上下文不可用或用户无访问权限",
    reason: "任务不存在或当前用户无权访问",
    suggestion: "请确认当前任务存在且用户有权限访问",
  },
  EMPTY_POLISH_RESULT: {
    errorCode: "OA.04001004",
    httpStatus: 502,
    message: "模型返回空结果（输出为空）",
    reason: "上游模型未产出任何文本",
    suggestion: "调整 Prompt 内容后重试，或稍后再次调用",
  },
  POLISH_MODEL_NOT_CONFIGURED: {
    errorCode: "OA.04000010",
    httpStatus: 409,
    message: "默认模型未配置或模型绑定不可用",
    reason: "未找到可用的默认模型选择",
    suggestion: "前往模型配置页面完成默认模型设置",
  },
  POLISH_MODEL_UNSUPPORTED: {
    errorCode: "OA.04000010",
    httpStatus: 409,
    message: "当前模型的协议不被润色服务支持",
    reason: "润色服务仅支持 OpenAI Chat Completions 协议的模型",
    suggestion: "前往模型配置页面完成默认模型设置",
  },
  POLISH_CREDENTIAL_UNAVAILABLE: {
    errorCode: "OA.04002001",
    httpStatus: 503,
    message: "模型凭证（BaseUrl/ApiKey）不可用或不完整",
    reason: "provider 配置缺少访问凭证",
    suggestion: "前往模型配置页面补全凭证信息",
  },
  POLISH_AUTH_FAILED: {
    errorCode: "OA.04002001",
    httpStatus: 401,
    message: "模型凭证（BaseUrl/ApiKey）不可用或不完整",
    reason: "上游模型服务拒绝了当前凭证（401/403）",
    suggestion: "前往模型配置页面补全凭证信息",
  },
  PROMPT_POLISH_TIMEOUT: {
    errorCode: "OA.04000030",
    httpStatus: 504,
    message: "润色服务调用超时（默认 65 秒）",
    reason: "上游模型响应超时或被中止",
    suggestion: "稍后重试或简化 Prompt 内容",
  },
  PROMPT_POLISH_FAILED: {
    errorCode: "OA.04000040",
    httpStatus: 502,
    message: "润色调用发生非限流、非超时错误",
    reason: "上游模型服务返回了未分类的错误",
    suggestion: "稍后重试，或检查模型配置是否正常",
  },
  PROMPT_POLISH_RATE_LIMITED: {
    errorCode: "OA.04003001",
    httpStatus: 429,
    message: "润色服务触发限流（HTTP 429）",
    reason: "上游模型服务限流",
    suggestion: "稍后重试或在非高峰期调用",
  },
  UNAUTHENTICATED: {
    errorCode: "OA.05012001",
    httpStatus: 401,
    message: "Authentication required",
    reason: "缺少有效的共享令牌",
    suggestion: "重新建立与服务端的连接",
  },
  INVALID_REQUEST: {
    errorCode: "OA.04001001",
    httpStatus: 400,
    message: "Invalid request",
    reason: "请求体不符合 schema",
    suggestion: "检查请求体后重试",
  },
};

/** 查错误码详情；未知 code 回落 PROMPT_POLISH_FAILED，保证 error 事件四元组永远完整。 */
export function promptPolishErrorDetail(code: string): PromptPolishErrorDetail {
  // 非空断言安全：回落行来自上方同文件的静态字面量表（13 行齐备），
  // 仅为满足 base tsconfig 的 noUncheckedIndexedAccess 收窄。
  return PROMPT_POLISH_ERRORS[code] ?? PROMPT_POLISH_ERRORS.PROMPT_POLISH_FAILED!;
}
