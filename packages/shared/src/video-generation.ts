import { z } from "zod";

import { parseBase64DataEntries } from "./generation-payload.js";
import { mediaGenerationRoutingSchema, mediaUsageSchema } from "./media-usage.js";

/**
 * `generate_video` 的契约与 provider 载荷映射（PRD-Quin-Work.md FR-15.3 / FR-15.6）。
 *
 * 与图像同构，但多一件事：**视频天生是长任务**。provider 有两类回法，这里两类都认——
 * ① 直接同步回片（小片段常见）；② 先回任务 id，再轮询到终态（更常见）。
 * 所以本文件除了同步形状，还声明"任务 id 怎么读、状态怎么判"这两条映射。
 *
 * 状态判定刻意**以产物为准**：只要回包里出现了 `data[].b64_json` 就算完成，
 * 不依赖 provider 自报的 `status` 字符串。原因是各家状态词表不一致（`succeeded` / `completed` /
 * `finished` / `done`…），把成功建立在"认全所有词"上，漏一个词就会把成功的任务当成还在跑，
 * 一直轮询到超时——用户看到的却是"生成失败"，而片其实早就好了。
 */

/** OpenAI 兼容的视频端点路径；轮询用的是它的子路径（见 {@link buildVideoGenerationStatusUrl}）。 */
export const VIDEO_GENERATIONS_PATH = "/video/generations";

/** 只认 base64 回包：URL 回包会再引一次下载（另一次出网、另一套鉴权与过期时间），不在这里做。 */
export const VIDEO_GENERATIONS_RESPONSE_FORMAT = "b64_json";

/** 默认媒体类型；provider 不回媒体类型时的唯一答案。 */
export const VIDEO_GENERATIONS_MIME_TYPE = "video/mp4";

/** 没有可用视频时的统一文案。 */
export const VIDEO_GENERATIONS_EMPTY_MESSAGE =
  "provider 返回里没有可用的视频数据（期望 data[].b64_json，或任务终态里带上它）。";

/** 端点拼接：去掉 baseUrl 尾斜杠，避免 `//video/generations`。 */
export function buildVideoGenerationsUrl(baseUrl: string): string {
  return `${baseUrl.replace(/\/+$/u, "")}${VIDEO_GENERATIONS_PATH}`;
}

/** 轮询地址：任务 id 必须转义——它来自 provider，不该有机会改写路径结构。 */
export function buildVideoGenerationStatusUrl(baseUrl: string, jobId: string): string {
  return `${buildVideoGenerationsUrl(baseUrl)}/${encodeURIComponent(jobId)}`;
}

export interface VideoGenerationsBodyInput {
  /** 该 provider 用来出片的模型 id；缺省表示由 provider 自己决定。 */
  modelId?: string | undefined;
  prompt: string;
  /** 目标时长（秒）；缺省交给 provider 的默认值。 */
  seconds?: number | undefined;
  size?: string | undefined;
}

/** 请求体：`prompt` / `response_format` 必带，其余有才带。 */
export function buildVideoGenerationsBody(
  input: VideoGenerationsBodyInput,
): Record<string, unknown> {
  return {
    prompt: input.prompt,
    response_format: VIDEO_GENERATIONS_RESPONSE_FORMAT,
    ...(input.modelId ? { model: input.modelId } : {}),
    ...(input.seconds ? { seconds: input.seconds } : {}),
    ...(input.size ? { size: input.size } : {}),
  };
}

export function parseVideoGenerationsPayload(payload: unknown) {
  return parseBase64DataEntries(payload, VIDEO_GENERATIONS_MIME_TYPE);
}

/** 任务 id 的三种常见字段名；都不在时返回 undefined（说明这是一次同步回包）。 */
const JOB_ID_FIELDS = ["id", "task_id", "request_id"] as const;

export function readVideoJobId(payload: unknown): string | undefined {
  const record = payload as Record<string, unknown> | null | undefined;
  for (const field of JOB_ID_FIELDS) {
    const value = record?.[field];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return undefined;
}

export type VideoJobState = "failed" | "running" | "succeeded";

const RUNNING_STATUSES = new Set([
  "created",
  "in_progress",
  "pending",
  "processing",
  "queued",
  "running",
  "submitted",
  "waiting",
]);
const SUCCEEDED_STATUSES = new Set([
  "completed",
  "done",
  "finished",
  "ready",
  "success",
  "succeeded",
]);
const FAILED_STATUSES = new Set([
  "cancelled",
  "canceled",
  "error",
  "expired",
  "failed",
  "rejected",
]);

/** 失败原因：优先 `error.message`，其次字符串形式的 `error`，最后 `message`。 */
export function readVideoJobFailureMessage(payload: unknown): string | undefined {
  const record = payload as Record<string, unknown> | null | undefined;
  const error = record?.error;
  if (typeof error === "string" && error.trim()) return error.trim();
  if (error && typeof error === "object") {
    const nested = (error as { message?: unknown }).message;
    if (typeof nested === "string" && nested.trim()) return nested.trim();
  }
  const message = record?.message;
  return typeof message === "string" && message.trim() ? message.trim() : undefined;
}

/**
 * 任务状态判定。**产物优先**：
 * 1. 有产物 → succeeded（无论 status 写的是哪个同义词）；
 * 2. 有 error 或命中失败词表 → failed；
 * 3. 命中运行词表 → running；
 * 4. 其余（含没见过的状态词）→ running：不认识就继续等，绝不把"看不懂"当成"成功"。
 */
export function readVideoJobState(payload: unknown): VideoJobState {
  if (parseVideoGenerationsPayload(payload).length > 0) return "succeeded";
  if (readVideoJobFailureMessage(payload) !== undefined) return "failed";
  const status = (payload as { status?: unknown } | null | undefined)?.status;
  if (typeof status === "string") {
    const normalized = status.trim().toLowerCase();
    if (FAILED_STATUSES.has(normalized)) return "failed";
    if (SUCCEEDED_STATUSES.has(normalized)) {
      // 自称成功却没有产物：这是 provider 的问题，不能当成拿到了片子。
      return "failed";
    }
    if (RUNNING_STATUSES.has(normalized)) return "running";
  }
  return "running";
}

export const GENERATE_VIDEO_TOOL_NAME = "generate_video" as const;

/**
 * 给模型看的说明：重点写"慢"与"别重复发起"。
 *
 * 措辞必须与 FR-15.6 的实现一致：视频生成在**后台任务**里跑，调用本身立即返回任务句柄
 * （旧文案写 "the call waits for the task to finish"，后台化之后就变成假描述了）。
 */
export const GENERATE_VIDEO_TOOL_DESCRIPTION = [
  "Generate a short video from a text prompt using the configured video provider.",
  "Video generation is slow (often minutes) and runs as a background task: the call returns",
  "a task id immediately, so do not start a second one for the same request;",
  "poll the task with TaskOutput to get progress and the final result.",
  "The video is saved as an artifact that appears in the conversation;",
  "use read tools on the returned artifact id to inspect it.",
].join(" ");

/** 常见横竖屏分辨率；provider 只支持其中一部分时由 provider 拒绝。 */
export const GENERATE_VIDEO_SIZES = ["1280x720", "720x1280"] as const;

/** 时长边界：太短没有意义，太长会把一次工具调用拖到超时。 */
export const GENERATE_VIDEO_MIN_SECONDS = 1;
export const GENERATE_VIDEO_MAX_SECONDS = 10;

/** 单次产物体积上限；视频比图像大一个量级。 */
export const GENERATE_VIDEO_MAX_BYTES = 64 * 1024 * 1024;

export const generateVideoInputSchema = z
  .object({
    prompt: z.string().trim().min(1),
    /** 显式指定 provider；缺省按「video」能力路由的默认项。 */
    provider_id: z.string().trim().min(1).optional(),
    seconds: z
      .number()
      .int()
      .min(GENERATE_VIDEO_MIN_SECONDS)
      .max(GENERATE_VIDEO_MAX_SECONDS)
      .optional(),
    size: z.enum(GENERATE_VIDEO_SIZES).optional(),
  })
  .strict();
export type GenerateVideoInput = z.infer<typeof generateVideoInputSchema>;

/**
 * 输出与图像同规：**不带字节**，只有 artifact 引用与元数据。
 * 一次生成一段片子是主流形态，所以这里的数组长度由 provider 决定，不设 `count` 入参。
 */
export const generatedVideoArtifactSchema = z
  .object({
    artifact_id: z.string().trim().min(1),
    byte_size: z.number().int().nonnegative(),
    mime_type: z.string().trim().min(1),
    model_id: z.string().trim().min(1).optional(),
    provider_id: z.string().trim().min(1),
    seconds: z.number().finite().positive().optional(),
  })
  .strict();

export const generateVideoOutputSchema = z
  .object({
    cost: z.union([
      z.object({ amount: z.number().finite().nonnegative() }).strict(),
      z.object({ unknown: z.literal(true) }).strict(),
    ]),
    videos: z.array(generatedVideoArtifactSchema).min(1),
    /** 用量（FR-10.12）：视频按秒。**时长未知时整项缺席**，不写 0。 */
    usage: mediaUsageSchema.optional(),
    /** 降级标注（FR-10.8）：只在真降级时出现。 */
    routing: mediaGenerationRoutingSchema.optional(),
  })
  .strict();
export type GenerateVideoOutput = z.infer<typeof generateVideoOutputSchema>;

/**
 * 后台形态（FR-15.6）：只交出任务句柄，出片在后台继续。
 * 工具**两种形态都会返回**，所以运行期输出 schema 必须是两者的联合。
 */
export const generateVideoBackgroundedOutputSchema = z
  .object({
    backgroundTaskId: z.string().trim().min(1),
    /** 给模型看的那段"别等、怎么查进度"的话。 */
    response: z.string().min(1),
    status: z.literal("backgrounded"),
  })
  .strict();

export const generateVideoRuntimeOutputSchema = z.union([
  generateVideoOutputSchema,
  generateVideoBackgroundedOutputSchema,
]);
export type GenerateVideoBackgroundedOutput = z.infer<
  typeof generateVideoBackgroundedOutputSchema
>;

/** 工具声明里用到的边界值；执行器与权限系统读同一份。 */
export const GENERATE_VIDEO_TOOL_LIMITS = {
  maxBytes: GENERATE_VIDEO_MAX_BYTES,
  /** 输出只有引用与元数据，给足几 KB 即可。 */
  maxOutputBytes: 16 * 1024,
  maxSeconds: GENERATE_VIDEO_MAX_SECONDS,
  minSeconds: GENERATE_VIDEO_MIN_SECONDS,
  /** 出片要花钱、要走网络、要等很久，值得一次审批。 */
  needsApproval: true,
  /** 任务轮询间隔。 */
  pollIntervalMs: 5_000,
  /**
   * 单次调用的等待上限（9 分钟）：比工具超时（10 分钟）早一步收口，
   * 这样超时是**我们**给出的"还在跑，稍后再说"，而不是执行器掐断时只有一句 timeout。
   */
  maxWaitMs: 540_000,
  riskLevel: "medium" as const,
  sideEffectScope: "network" as const,
  /** 工具超时：出片常要几分钟。 */
  timeoutMs: 600_000,
};
