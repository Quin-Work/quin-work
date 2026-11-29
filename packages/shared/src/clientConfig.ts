import { z } from "zod";
import { parsePluginStoreOrder, type PluginStoreOrder } from "./pluginStoreOrder.js";

/** 只允许显式接入的公开字段进入服务快照，不透传账户或 Provider 配置。 */
export interface ClientConfigSnapshot {
  pluginStoreOrder: PluginStoreOrder | null;
  zsrcUrl: string | null;
  /**
   * 服务端下发的 UI 插件推荐位（插件 id → 展示面 id）。
   * wire 未下发该字段时整键省略：`undefined` 表示「未知」，空数组表示「确认无推荐」。
   */
  uiPluginRecommendations?: { pluginId: string; surfaceId: string }[];
}

const uiPluginRecommendationsSchema = z.array(
  z.object({
    pluginId: z.string().trim().min(1),
    surfaceId: z.string().trim().min(1),
  }),
);

const zsrcSchema = z.object({
  url: z
    .string()
    .trim()
    .url()
    .refine((value) => /^https?:\/\//i.test(value)),
});

export const clientConfigReadOptionsSchema = z.object({
  forceRefresh: z.boolean().optional(),
});
export type ClientConfigReadOptions = z.infer<typeof clientConfigReadOptionsSchema>;

const envelopeSchema = z.object({
  code: z.literal(0),
  data: z
    .object({
      configs: z
        .object({
          pluginStoreOrder: z.unknown().optional(),
          uiPluginRecommendations: z.unknown().optional(),
          zsrc: z.unknown().optional(),
        })
        .nullish(),
    })
    .nullish(),
});

/**
 * 只有 wire 真的下发了该字段才投影出来（坏的模式字段按「未下发」处理）。
 * 保留「缺键 ≠ 空数组」的差异，避免把未知状态说成「确认无推荐」。
 */
function readUiPluginRecommendations(
  value: unknown,
): ClientConfigSnapshot["uiPluginRecommendations"] {
  if (value === undefined) return undefined;
  return uiPluginRecommendationsSchema.safeParse(value).data;
}

export function parseClientConfigSnapshot(payload: unknown): ClientConfigSnapshot {
  const parsed = envelopeSchema.safeParse(payload);
  if (!parsed.success) throw new Error("Invalid public client config response");
  const configs = parsed.data.data?.configs;
  const uiPluginRecommendations = readUiPluginRecommendations(configs?.uiPluginRecommendations);
  return {
    pluginStoreOrder: parsePluginStoreOrder(configs?.pluginStoreOrder),
    ...(uiPluginRecommendations === undefined ? {} : { uiPluginRecommendations }),
    zsrcUrl: zsrcSchema.safeParse(configs?.zsrc).data?.url ?? null,
  };
}
