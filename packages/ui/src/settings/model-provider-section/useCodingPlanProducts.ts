import type { CodingPlanBatchPreviewResponse } from "@luan/shared";
import { useCallback } from "react";
import {
  codingPlanSurfaceUnavailable,
  type CodingPlanSurfaceStatus,
} from "@/lib/codingPlanPurchaseUnavailable.js";
import type { CodingPlanProductDisplay } from "@/settings/model-provider-section/codingPlanProductPresentation.js";
import type { CodingPlanProviderId } from "@/settings/model-provider-section/constants.js";

interface CodingPlanProductsSnapshot extends Omit<CodingPlanBatchPreviewResponse, "productList"> {
  productList: CodingPlanProductDisplay[];
}

interface CodingPlanProductsState {
  snapshot: CodingPlanProductsSnapshot | null;
  loading: boolean;
  error: string | null;
  /** 数据源状态：`unavailable` = 这个部署没有商品目录面（见 codingPlanPurchaseUnavailable）。 */
  status: CodingPlanSurfaceStatus;
}

/**
 * 空商品目录：稳定引用，避免调用方的 `useMemo` 依赖每帧变化。
 * `isAuthenticated: null` 表示"未知"而不是"未登录"——没有查询过就不该断言登录态。
 */
const EMPTY_CODING_PLAN_PRODUCTS_SNAPSHOT: CodingPlanProductsSnapshot = {
  productList: [],
  isSubscribed: false,
  isAuthenticated: null,
};

/**
 * Coding Plan 商品清单（含实时试算）。
 *
 * 原实现经 `codingPlanSubscriptionService` 打官方 client/configs 与 batch-preview
 * （静态目录一天缓存、试算 30 秒缓存、进行中请求合并、系统繁忙/OAuth 报错归一化）。
 * 该服务已随官方商业集成删除（PRD FR-4.14 / D3）：
 * **自托管实例不提供商品目录/收款，接口位保留**——hook 与签名都不动
 * （`providerId` 选目录、`remotePreviewEnabled` 控试算开关，是将来接自托管计费接口仍要用的入参），
 * 返回值收敛成不可用结果：空商品目录 + `status: "unavailable"`。
 * 调用方据此渲染空态，既不会卡在 loading，也不会拿到 `undefined` 或异常。
 */
export function useCodingPlanProducts(
  providerId: CodingPlanProviderId,
  options?: { remotePreviewEnabled?: boolean },
): CodingPlanProductsState & { refresh: () => Promise<void> } {
  // 入参是保留的接口位：接上自托管计费接口后，"哪个 provider 的目录 + 是否要实时试算"
  // 仍然是取数条件。当前没有数据源，显式标出未使用，而不是拿假消费糊过去。
  void providerId;
  void options;
  // 无数据源可拉取，也没有缓存要失效；保留 refresh 让"刷新/购买完成后重拉"的调用点不必分支。
  const refresh = useCallback(async () => undefined, []);

  return {
    ...codingPlanSurfaceUnavailable(),
    snapshot: EMPTY_CODING_PLAN_PRODUCTS_SNAPSHOT,
    refresh,
  };
}
