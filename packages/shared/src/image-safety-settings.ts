import { z } from "zod";

/**
 * 本地生成内容过滤的设置（PRD-Quin-Work.md FR-15.10）。
 *
 * 这个开关**默认关闭**，且必须与"分类器地址"一起呈现：只给一个开关而没地方填地址，用户开了之后
 * 只会得到"已开启但没有配置分类器"的拒绝（`local-image-safety.ts` 的 fail-closed），
 * 那是正确但令人困惑的体验。
 *
 * `threshold` 放在我们这边而不是分类器那边：多数本地审核服务只回一个分数，判定阈值属于**使用者**的策略
 * （同一台机器上的不同团队可以设不同阈值），所以由我们比较。
 */
export const imageSafetySettingsSchema = z
  .object({
    /** 是否在保存产物之前做内容过滤。默认关闭（结构体缺席即关闭）。 */
    enabled: z.boolean(),
    /**
     * 本地审核服务地址。协议见 `@quin/shared` 的 `IMAGE_SAFETY_CLASSIFIER_*`：
     * `POST <url>` 收 `{ imageBase64, mimeType }`，回 `{ blocked, reason?, score? }`。
     * 故意只支持这一种**我们自己定义的**形状：与其猜某个厂商的端点格式，
     * 不如让任何本地服务用 20 行适配。
     */
    classifierUrl: z.string().trim().min(1).optional(),
    /** 判定阈值（0–1）：`score >= threshold` 视为拦截。缺省 `0.5`。 */
    threshold: z.number().min(0).max(1).optional(),
  })
  .strict();
export type ImageSafetySettings = z.infer<typeof imageSafetySettingsSchema>;

/** 阈值缺省值：0.5。两端（0 与 1）都是"几乎总拦/几乎不拦"，作为默认值都不合适。 */
export const IMAGE_SAFETY_DEFAULT_THRESHOLD = 0.5;

/**
 * 本地审核服务的请求/响应形状（写在这里 = 它是**公开契约**，文档与实现同源）。
 *
 * 之所以不采用"OpenAI moderation 兼容"作为唯一形状：本地服务五花八门，
 * 挑一个厂商的形状当标准，等于让其他实现去模仿错的对象。
 */
export interface ImageSafetyClassifierRequest {
  readonly imageBase64: string;
  readonly mimeType: string;
}

export interface ImageSafetyClassifierResponse {
  readonly blocked: boolean;
  readonly reason?: string;
  readonly score?: number;
}
