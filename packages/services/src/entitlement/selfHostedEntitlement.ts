import { ServiceChannels } from "@quin/shared";
import { z } from "zod";
import { createServiceDescriptor } from "../descriptors.js";

/**
 * 自托管权益与额度（PRD FR-4.15 的"接口位"）。
 *
 * 为什么先有"接口位"再动官方集成：商业 UI（套餐、额度/重置看板）必须**保留原位置**，
 * 只换数据源。直接删官方服务而新数据源不存在，结果就是"UI 还在、数据没了"——
 * 那比不改更糟。所以这里先把"数据从哪来、没有配置时显示什么"定下来：
 *
 * - **未配置 = 空态**（`configured: false`）：界面据此显示"还没有接自托管服务"与配置引导，
 *   而不是显示 0 或上次的缓存值（那会让人以为"我的额度是 0"）；
 * - **配置了但读不到 = 有原因的错误**（`error`）：不说"额度为 0"，如实说"读不到，原因是 X"；
 * - **金额用微单位整数**（`microUnits`）而不是浮点：钱不该有浮点误差（与成本账本同一口径）。
 */

/** 金额的微单位（1 美元 = 1_000_000）。与成本账本一致，避免浮点误差。 */
export const ENTITLEMENT_MICRO_UNITS_PER_USD = 1_000_000;

export const selfHostedEntitlementSnapshotSchema = z
  .object({
    configured: z.boolean(),
    /** 读不到时的原因（已配置才有意义）；界面要如实展示，而不是显示 0。 */
    error: z.string().optional(),
    plan: z
      .object({
        id: z.string().min(1),
        name: z.string().min(1),
        /** 到期时间（Unix ms）；缺失表示不限期。 */
        expiresAtMs: z.number().optional(),
      })
      .nullable(),
    quota: z
      .object({
        limitMicroUnits: z.number(),
        usedMicroUnits: z.number(),
        /** 下次重置（Unix ms）；缺失表示不重置。 */
        resetAtMs: z.number().optional(),
      })
      .nullable(),
  })
  .strict();

export type SelfHostedEntitlementSnapshot = z.infer<typeof selfHostedEntitlementSnapshotSchema>;

export interface ISelfHostedEntitlementService {
  /** 读当前快照；**永不抛错**——读不到就返回带 `error` 的快照（界面据此显示原因）。 */
  read(): Promise<SelfHostedEntitlementSnapshot>;
  /** 重新读取（界面上的"刷新"按钮；绕过任何短期缓存）。 */
  refresh(): Promise<SelfHostedEntitlementSnapshot>;
}

export const ISelfHostedEntitlementService = createServiceDescriptor<ISelfHostedEntitlementService>(
  ServiceChannels.SelfHostedEntitlement,
);

/** 未配置时的空态（界面据此给配置引导）。 */
export function unconfiguredEntitlementSnapshot(): SelfHostedEntitlementSnapshot {
  return { configured: false, plan: null, quota: null };
}
