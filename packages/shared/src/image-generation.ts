import { z } from "zod";

import { parseBase64DataEntries } from "./generation-payload.js";
import { mediaGenerationRoutingSchema, mediaUsageSchema } from "./media-usage.js";

/**
 * `generate_image` 工具的接口契约（PRD-Quin-Work.md FR-15.5）。
 *
 * 契约先行的理由很实际：这一层有三个互不相同的消费方——**模型**（看 description 与 inputSchema
 * 决定怎么调）、**工具执行器**（按 inputSchema 校验、按 maxOutputBytes 截断）、
 * **权限系统**（按 riskLevel / sideEffectScope / needsApproval 决定要不要问用户）。
 * 把契约留在工具实现里，三个消费方就只能各自从实现里"读"出约定；写成一份声明，
 * 它们读的是同一份。
 *
 * 这里只声明**形状与边界**，不碰实现：网络调用在 `imageGenerationService`，
 * 产物落盘与工具注册在 CLI 侧（那里才有 artifact store 与工具表）。
 *
 * 文件后半段是**provider 载荷的纯映射**（请求体、响应解析、端点拼接）。放这里而不是各调用方
 * 各写一份：同一套 OpenAI 兼容形状有两个消费方（桌面/服务端的 `imageGenerationService`、
 * CLI 宿主侧的图像生成端口），两边各写一次解析，漂移形态就是"桌面能出图、CLI 说 provider
 * 没返回图像"，而两边的代码看起来都对。
 */

/** OpenAI 兼容的图像端点路径；两边共用同一份，避免一个改 `/images/generations` 另一个没改。 */
export const IMAGES_GENERATIONS_PATH = "/images/generations";

/** 只认 base64 回包：URL 回包会再引一次下载（另一次出网与另一套鉴权），不在这里做。 */
export const IMAGES_GENERATIONS_RESPONSE_FORMAT = "b64_json";

/** base64 载荷默认声明的媒体类型；provider 不回媒体类型时的唯一答案。 */
export const IMAGES_GENERATIONS_MIME_TYPE = "image/png";

/** 端点拼接：去掉 baseUrl 尾斜杠，避免 `//images/generations`。 */
export function buildImagesGenerationsUrl(baseUrl: string): string {
  return `${baseUrl.replace(/\/+$/u, "")}${IMAGES_GENERATIONS_PATH}`;
}

export interface ImagesGenerationsBodyInput {
  count: number;
  /** 该 provider 用来出图的模型 id；缺省表示由 provider 自己决定。 */
  modelId?: string | undefined;
  prompt: string;
  size?: string | undefined;
}

/** 请求体：`n` / `prompt` / `response_format` 是必填语义，`model` 与 `size` 有才带。 */
export function buildImagesGenerationsBody(
  input: ImagesGenerationsBodyInput,
): Record<string, unknown> {
  return {
    n: input.count,
    prompt: input.prompt,
    response_format: IMAGES_GENERATIONS_RESPONSE_FORMAT,
    ...(input.modelId ? { model: input.modelId } : {}),
    ...(input.size ? { size: input.size } : {}),
  };
}

export interface GeneratedImagePayload {
  /** 不含 `data:` 前缀的 base64。 */
  base64: string;
  mimeType: string;
}

/** 没有可用图像时的统一文案；两个调用方共用，便于用户按同一句话搜索。 */
export const IMAGES_GENERATIONS_EMPTY_MESSAGE =
  "provider 返回里没有可用的图像数据（期望 data[].b64_json）。";

/**
 * 解析 `{ data: [{ b64_json }] }`。
 *
 * 形状判断本身在 `generation-payload.ts`（与视频共用）：这里只补上"图像默认媒体类型"这一条
 * 图像独有的知识，避免两套生成任务各写一份解析。
 */
export function parseImagesGenerationsPayload(payload: unknown): GeneratedImagePayload[] {
  return parseBase64DataEntries(payload, IMAGES_GENERATIONS_MIME_TYPE);
}

export const GENERATE_IMAGE_TOOL_NAME = "generate_image" as const;

/** 给模型看的说明：写清"这个工具能做什么、结果长什么样、什么时候不要用"。 */
export const GENERATE_IMAGE_TOOL_DESCRIPTION = [
  "Generate one or more images from a text prompt using the configured image provider.",
  "Returns the generated images as artifacts that appear in the conversation;",
  "use read tools on the returned artifact ids to inspect them.",
  "Pass init_image (and optionally mask_image) to edit an existing image instead of drawing a new one;",
  "that path needs a provider which supports editing (local ComfyUI) — otherwise the call fails explicitly",
  "rather than silently returning an unrelated new image.",
  "Prefer this over shelling out to external services.",
].join(" ");

/** 常见方图/宽屏比例；具体 provider 可能只支持其中一部分，由 provider 自己拒绝。 */
export const GENERATE_IMAGE_SIZES = [
  "512x512",
  "768x768",
  "1024x1024",
  "1024x1536",
  "1536x1024",
] as const;

/** 一次上限：张数、单张字节、总字节。都按"工具输出不能把上下文打爆"来定。 */
export const GENERATE_IMAGE_MAX_COUNT = 4;
export const GENERATE_IMAGE_MAX_BYTES_PER_IMAGE = 8 * 1024 * 1024;
export const GENERATE_IMAGE_MAX_TOTAL_BYTES = 24 * 1024 * 1024;

export const generateImageInputSchema = z
  .object({
    /** 一次生成几张，默认 1。 */
    count: z.number().int().min(1).max(GENERATE_IMAGE_MAX_COUNT).optional(),
    /** 显式指定 provider（用户在界面上选的那一个）；缺省按图像能力路由的默认项。 */
    provider_id: z.string().trim().min(1).optional(),
    prompt: z.string().trim().min(1),
    /**
     * 待编辑的底图路径（FR-15.8 图生图 / 局部重绘）。工作区相对路径或绝对路径——
     * 与其它文件类工具一致，由工具层用 FileSystemPort 读字节，端口不碰文件系统。
     */
    init_image: z.string().trim().min(1).optional(),
    /** 蒙版路径（局部重绘）。只给蒙版没有意义，因此必须与 `init_image` 一起给。 */
    mask_image: z.string().trim().min(1).optional(),
    /** 例如 `1024x1024`；缺省交给 provider 的默认值。 */
    size: z.enum(GENERATE_IMAGE_SIZES).optional(),
  })
  .strict()
  .refine((value) => value.mask_image === undefined || value.init_image !== undefined, {
    message: "mask_image 必须与 init_image 一起给出（只有蒙版的重绘没有底图可改）",
    path: ["mask_image"],
  });
export type GenerateImageInput = z.infer<typeof generateImageInputSchema>;

/**
 * 输出里**不带图像字节**：字节进 artifact，模型看到的是引用与元数据。
 * 这与 FR-15.7「产物进既有管线」是同一条要求——把 MB 级 base64 回灌进上下文，
 * 一次生成就能吃掉整个窗口。
 */
export const generatedImageArtifactSchema = z
  .object({
    artifact_id: z.string().trim().min(1),
    byte_size: z.number().int().nonnegative(),
    mime_type: z.string().trim().min(1),
    model_id: z.string().trim().min(1).optional(),
    provider_id: z.string().trim().min(1),
  })
  .strict();

export const generateImageOutputSchema = z
  .object({
    /**
     * 成本：`amount` 是数字，`unknown: true` 表示**没配价格**。
     * 两者是不同的东西——用 0 表达"没算过"会让用户以为免费（FR-3.16 的口径）。
     */
    cost: z.union([
      z.object({ amount: z.number().finite().nonnegative() }).strict(),
      z.object({ unknown: z.literal(true) }).strict(),
    ]),
    images: z.array(generatedImageArtifactSchema).min(1),
    /** 用量（FR-10.12）：图像按实际写出的张数。缺席表示未知。 */
    usage: mediaUsageSchema.optional(),
    /** 降级标注（FR-10.8）：只在真降级时出现。 */
    routing: mediaGenerationRoutingSchema.optional(),
  })
  .strict();
export type GenerateImageOutput = z.infer<typeof generateImageOutputSchema>;

/** 工具声明里用到的边界值；执行器与权限系统读同一份，避免两边各写一个数。 */
export const GENERATE_IMAGE_TOOL_LIMITS = {
  maxCount: GENERATE_IMAGE_MAX_COUNT,
  maxOutputBytes: GENERATE_IMAGE_MAX_TOTAL_BYTES,
  maxPerImageBytes: GENERATE_IMAGE_MAX_BYTES_PER_IMAGE,
  /** 图像生成是"要花钱的外部调用"，值得一次审批；但同一轮内不该反复问。 */
  needsApproval: true,
  riskLevel: "medium" as const,
  sideEffectScope: "network" as const,
  /** 单次生成的等待上限：云端出图通常几秒到几十秒。 */
  timeoutMs: 120_000,
};
