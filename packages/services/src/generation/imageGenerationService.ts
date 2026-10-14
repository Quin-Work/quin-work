import type { ApiClient } from "@luan/shared";
import {
  buildImagesGenerationsBody,
  buildImagesGenerationsUrl,
  IMAGES_GENERATIONS_EMPTY_MESSAGE,
  parseImagesGenerationsPayload,
} from "@luan/shared/image-generation";
import type { CapabilityPricing } from "@luan/shared/model-pricing";
import { computeCapabilityCost } from "@luan/provider";
import type { ProviderId } from "@luan/provider";
import { readApiJson } from "#src/providers/api/apiJson.js";
import type { CapabilityRouting } from "@luan/provider";

/**
 * 图像生成（PRD-Luan-Work.md FR-15.1，以及 FR-15.9 的成本归集）。
 *
 * 这一层只做三件事：**选 provider**（按 FR-3.15 的能力路由）、**调用 OpenAI 兼容的
 * `/images/generations`**、**把成本算出来**。产物落盘、工具注册、进度与取消属于上层
 * （FR-15.5/15.6/15.7），不在这里造第二套。
 *
 * 为什么选 provider 不用"调用方传 baseUrl"：调用方（工具层）不该知道端点长什么样——
 * 它只知道"我要一张图"。端点、能力、价格都属于 provider 配置。
 */

export interface ImageGenerationRequest {
  /** 生成张数，缺省 1。 */
  count?: number;
  /** 显式指定 provider（用户在界面上选的那一个）；缺省走能力路由的默认项。 */
  providerId?: ProviderId | undefined;
  prompt: string;
  signal?: AbortSignal;
  /** 例如 `1024x1024`；缺省交给 provider 的默认值。 */
  size?: string;
}

export interface GeneratedImage {
  /** provider 返回的 base64 载荷（不含 `data:` 前缀）。 */
  base64: string;
  mimeType: string;
  /** 命中的模型 id（provider 回显时用回显值）。 */
  modelId?: string;
}

export type ImageGenerationResult =
  | {
      cost: ReturnType<typeof computeCapabilityCost>;
      images: readonly GeneratedImage[];
      ok: true;
      providerId: ProviderId;
    }
  | {
      message: string;
      /** `no-provider` 是可执行的引导；`provider-error` 是上游返回；`unsupported` 是 provider 未声明图像能力。 */
      reason: "no-provider" | "provider-error" | "unsupported";
      ok: false;
    };

export interface ImageGenerationServiceDeps {
  apiClient: ApiClient;
  /** 某个 provider 的价格表；缺省表示未配置价格（成本未知，不是 0）。 */
  pricingFor?: (providerId: ProviderId) => CapabilityPricing | undefined;
  /** 读取某个 provider 的连接配置（端点与模型）。 */
  resolveProvider: (providerId: ProviderId) =>
    | {
        baseUrl: string;
        declaresImage: boolean;
        headers?: Record<string, string>;
        modelId?: string;
      }
    | undefined;
  routing: CapabilityRouting;
}

export function createImageGenerationService(deps: ImageGenerationServiceDeps) {
  const resolveTarget = (
    requested: ProviderId | undefined,
  ): { providerId: ProviderId } | { message: string; reason: "no-provider" | "unsupported" } => {
    if (requested !== undefined) {
      const config = deps.resolveProvider(requested);
      if (!config) return { message: `provider 不存在：${requested}`, reason: "no-provider" };
      if (!config.declaresImage) {
        return {
          message: `provider「${requested}」没有声明图像能力（设置里勾选「图像生成」后才会被图像任务使用）。`,
          reason: "unsupported",
        };
      }
      return { providerId: requested };
    }
    const availability = deps.routing.availability("image");
    return availability.available
      ? { providerId: availability.defaultProviderId }
      : { message: availability.reason, reason: "no-provider" };
  };

  return {
    async generateImage(request: ImageGenerationRequest): Promise<ImageGenerationResult> {
      const target = resolveTarget(request.providerId);
      if ("reason" in target) return { message: target.message, ok: false, reason: target.reason };

      const config = deps.resolveProvider(target.providerId);
      if (!config) {
        return {
          message: `provider 不存在：${target.providerId}`,
          ok: false,
          reason: "no-provider",
        };
      }

      const count = request.count ?? 1;
      const body = buildImagesGenerationsBody({
        count,
        modelId: config.modelId,
        prompt: request.prompt,
        size: request.size,
      });

      let payload: unknown;
      try {
        payload = await readApiJson<unknown>(
          deps.apiClient,
          buildImagesGenerationsUrl(config.baseUrl),
          {
            body: JSON.stringify(body),
            headers: { "content-type": "application/json", ...config.headers },
            method: "POST",
            ...(request.signal ? { signal: request.signal } : {}),
          },
        );
      } catch (error) {
        return {
          message: error instanceof Error ? error.message : String(error),
          ok: false,
          reason: "provider-error",
        };
      }

      const images = parseImagesGenerationsPayload(payload);
      if (images.length === 0) {
        return {
          message: IMAGES_GENERATIONS_EMPTY_MESSAGE,
          ok: false,
          reason: "provider-error",
        };
      }

      return {
        cost: computeCapabilityCost({
          capability: "image",
          pricing: deps.pricingFor?.(target.providerId),
          // 成本按**实际返回的张数**算：provider 少给一张时不该按请求张数收费。
          usage: { images: images.length },
        }),
        images,
        ok: true,
        providerId: target.providerId,
      };
    },
  };
}

export type ImageGenerationService = ReturnType<typeof createImageGenerationService>;
