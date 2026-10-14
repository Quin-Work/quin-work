import { z } from "zod";

import { GENERATE_IMAGE_MAX_COUNT } from "../image-generation.js";

/**
 * 「生成图像」命令（PRD-Luan-Work.md FR-15 的 **GUI 侧入口**）。
 *
 * 与 `generate_image` **工具**的区别是方向：工具是模型决定"给你出张图"，
 * 这条命令是**用户**在界面上点一下"我现在就要一张图"。两者最终走同一个
 * `ImageGenerationPort`（同一套能力路由、成本计算与产物落盘），只是发起者不同。
 *
 * 三个由此而来的设计决定：
 * 1. **不内联字节**：图比音频大得多（工具契约里单图上限就是 8 MiB），回包只给 artifact 引用
 *    与元数据；字节由既有的产物读取链路按需取——与工具路径落在同一个 store，所以画布/预览都能直接打开。
 * 2. **拒绝只有一个 reason**：端口侧的失败只有一句话（"还没配图像能力的 provider"、"上游拒绝"都由它带来），
 *    凭空造词表会让界面按 reasonCode 分流到根本不存在的分支。
 * 3. **张数上限复用工具契约的常量**：同一条端口、同一份计费口径，两处各写一个数迟早漂移。
 */

export const IMAGE_GENERATION_REJECTED_FAULT_PREFIX = "fault.command.imageGenerationRejected.";

export const IMAGE_GENERATION_REJECTION_REASONS = ["generate_failed"] as const;
export type ImageGenerationRejectionReason = (typeof IMAGE_GENERATION_REJECTION_REASONS)[number];

/** 提示词上限：比工具的输入上限宽松一点，但要有界（界面不该把一整篇文档塞进来）。 */
export const GENERATE_IMAGE_COMMAND_MAX_PROMPT_CHARS = 2_000;
export const GENERATE_IMAGE_COMMAND_MAX_COUNT = GENERATE_IMAGE_MAX_COUNT;

export const v4GenerateImagePayloadSchema = z
  .object({
    prompt: z.string().trim().min(1).max(GENERATE_IMAGE_COMMAND_MAX_PROMPT_CHARS),
    /** 形如 `1024x1024`；缺省由端口按 provider 默认值决定。 */
    size: z.string().trim().min(3).max(32).optional(),
    /** 张数；缺省 1。上限与工具契约同一个常量。 */
    count: z.number().int().min(1).max(GENERATE_IMAGE_COMMAND_MAX_COUNT).optional(),
    /** 指定 provider；缺省走能力路由的默认图像 provider。 */
    providerId: z.string().trim().min(1).optional(),
  })
  .strict();
export type V4GenerateImagePayload = z.infer<typeof v4GenerateImagePayloadSchema>;

const generatedImageRefSchema = z
  .object({
    artifactId: z.string().trim().min(1),
    byteSize: z.number().int().nonnegative(),
    mimeType: z.string().trim().min(1),
    providerId: z.string().trim().min(1),
    modelId: z.string().trim().min(1).optional(),
  })
  .strict();

export const v4GenerateImageResultSchema = z
  .object({
    type: z.literal("generateImage"),
    images: z.array(generatedImageRefSchema).min(1).max(GENERATE_IMAGE_COMMAND_MAX_COUNT),
    /** 成本要么算得出来，要么明确未知——不允许悄悄写 0（FR-3.16 / FR-10.12 的口径）。 */
    cost: z.union([
      z.object({ amount: z.number().finite().nonnegative() }).strict(),
      z.object({ unknown: z.literal(true) }).strict(),
    ]),
    /**
     * 实际出图的 provider 与降级事实（PRD-Luan-Work.md FR-10.8：「UI 标注降级」）。
     *
     * optional：旧 host 的 payload 里没有它，界面按"没有降级信息"处理即可，
     * 不必因此拒绝整条结果。`downgraded: true` 表示**前一个 provider 失败后换了这个**，
     * 界面必须说出来——用户有权知道这次不是走他排在前面的那家。
     */
    routing: z
      .object({
        providerId: z.string().trim().min(1),
        downgraded: z.boolean(),
        attempted: z.array(z.string().trim().min(1)),
      })
      .strict()
      .optional(),
  })
  .strict();
export type V4GenerateImageResult = z.infer<typeof v4GenerateImageResultSchema>;
