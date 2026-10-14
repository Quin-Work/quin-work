/**
 * 本地生成内容的安全过滤（PRD-Quin-Work.md FR-15.10）。
 *
 * PRD 的要求很克制：「云端 provider 自带策略；**本地侧提供可选的** NSFW 过滤开关」。
 * 本地出图不经过任何上游审核，所以这个开关是"本机兜底"，默认关闭。
 *
 * 三条口径，都是为了让这个开关**不撒谎**：
 *
 * 1. **我们自己不判定**：这里不内置任何"色情关键词表"或图像分类器。那种实现会给人"已经过滤了"
 *    的错觉，而绕过它只需要换个说法。真正的判定交给用户配置的分类器（本地模型服务、企业审核
 *    网关都行）——我们只负责"什么时候叫它、叫不动怎么办、判为不允许之后做什么"。
 * 2. **开了却没配分类器 = 拒绝出图**（fail-closed），而不是"悄悄放行"。
 *    后者等于把开关变成一个装饰：用户以为开了保护，实际什么都没发生。
 * 3. **整批一起判定、整批一起放弃**：只要一张被拦，**一个 artifact 都不写**。
 *    部分写入会让调用方拿到"一半结果"并据此继续，而它并不知道漏掉的是哪一张、为什么。
 */

export interface ImageSafetyVerdict {
  /** 是否应当拦截。 */
  readonly blocked: boolean;
  /** 分类器给出的原因（进日志与用户可见的话术）。 */
  readonly reason?: string | undefined;
  /** 可选分数：不同分类器的量纲不同，因此**只用于展示与排障**，不在这里做阈值判定。 */
  readonly score?: number | undefined;
}

export type ImageSafetyClassification =
  | { readonly ok: true; readonly verdict: ImageSafetyVerdict }
  | { readonly message: string; readonly ok: false };

export interface ImageSafetyClassifier {
  /** 对**单张**图片给出判定。实现方负责超时、重试与阈值。 */
  classify(input: {
    readonly bytes: Uint8Array;
    readonly mimeType: string;
    readonly signal?: AbortSignal | undefined;
  }): Promise<ImageSafetyClassification>;
}

export type ImageSafetyDecision =
  /** 开关没开：什么都不做（默认路径）。 */
  | { readonly kind: "skipped" }
  | { readonly kind: "allowed" }
  | { readonly kind: "blocked"; readonly message: string }
  /** 开了但判不了（没配分类器 / 分类器报错）：**不出图**，并说清楚为什么。 */
  | { readonly kind: "unavailable"; readonly message: string };

export interface ApplyLocalImageSafetyInput {
  readonly classify?: ImageSafetyClassifier | undefined;
  readonly enabled: boolean;
  readonly images: readonly { readonly base64: string; readonly mimeType: string }[];
  readonly signal?: AbortSignal | undefined;
}

/** 开关打开但没配分类器时的文案：必须同时说清"为什么"与"怎么做"。 */
export const IMAGE_SAFETY_CLASSIFIER_MISSING_MESSAGE =
  "已开启本地生成内容过滤，但没有配置分类器：请在设置里指向一个本地审核服务，或关掉该开关。" +
  "（过滤开启时不会在未经检查的情况下出图。）";

export async function applyLocalImageSafety(input: ApplyLocalImageSafetyInput): Promise<ImageSafetyDecision> {
  if (!input.enabled) return { kind: "skipped" };
  const classifier = input.classify;
  if (!classifier) return { kind: "unavailable", message: IMAGE_SAFETY_CLASSIFIER_MISSING_MESSAGE };
  if (input.images.length === 0) return { kind: "allowed" };

  const blocked: string[] = [];
  for (const [index, image] of input.images.entries()) {
    const bytes = new Uint8Array(Buffer.from(image.base64, "base64"));
    const classification = await classifier.classify({
      bytes,
      mimeType: image.mimeType,
      ...(input.signal === undefined ? {} : { signal: input.signal }),
    });
    if (!classification.ok) {
      // 分类器不可用 → 不出图（fail-closed）：我们**无法**确认这批图是干净的，
      // 而"判不了就先放过去"会让这个开关在最需要它的时候失效。
      return {
        kind: "unavailable",
        message: `内容过滤分类器不可用，未生成任何图片：${classification.message}`,
      };
    }
    if (classification.verdict.blocked) {
      const reason = classification.verdict.reason?.trim();
      blocked.push(`第 ${index + 1} 张${reason ? `（${reason}）` : ""}`);
    }
  }

  if (blocked.length > 0) {
    return {
      kind: "blocked",
      message: `内容过滤拦截了本次生成（${blocked.join("、")}）；未保存任何图片。`,
    };
  }
  return { kind: "allowed" };
}
