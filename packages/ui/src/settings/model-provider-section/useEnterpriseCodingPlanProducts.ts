import { useCallback, useMemo } from "react";
import type { ProviderFamilyDomain } from "@luan/shared";
import {
  codingPlanSurfaceUnavailable,
  type CodingPlanSurfaceStatus,
} from "@/lib/codingPlanPurchaseUnavailable.js";
import type { EnterpriseCodingPlanProductDisplay } from "@/settings/model-provider-section/enterpriseCodingPlanProducts.js";

export interface EnterpriseCodingPlanProductsSnapshot {
  productList: EnterpriseCodingPlanProductDisplay[];
  /** 静态目录控制的购买横幅商品白名单；不可用时为空——不能用品类实时数据补造目录。 */
  staticProductIds: string[];
}

/** 空企业商品目录：稳定引用，避免调用方的 `useMemo` 依赖每帧变化。 */
const EMPTY_ENTERPRISE_PRODUCTS_SNAPSHOT: EnterpriseCodingPlanProductsSnapshot = {
  productList: [],
  staticProductIds: [],
};

/**
 * 团队（企业）Coding Plan 商品与实时定价。
 *
 * 原实现并行调用 `codingPlanSubscriptionService.getStaticTeamProducts()` 与
 * `getEnterprisePricing({ authenticated, family })`（按 family 路由到 bigmodel/zai provider），
 * 并维护"刷新失败保留上一轮同鉴权态快照"的清理规则。该服务已随官方商业集成删除
 * （PRD FR-4.14 / D3）：**自托管实例不提供商品目录/收款，接口位保留**——
 * hook 与入参类型都不动（`enabled` 是否查询、`authenticated` 鉴权态、`family` 归属族、
 * `staticOnly` 是否只读公开目录，都是接上自托管计费接口后仍要用的选择条件），
 * 返回值收敛成不可用结果：空目录 + `status: "unavailable"`。
 *
 * 入参以整体对象接收而不是逐个解构：当前没有数据源，解构出来只会得到一组"声明了却不用"的绑定；
 * 整体接收 + `void options` 反而把"这些选择条件暂时没有消费者"写得比假消费更清楚。
 *
 * 调用方原本就按 `snapshot?.productList ?? []` 读取，因此直接落到"没有已订阅团队项目"的空态。
 */
export function useEnterpriseCodingPlanProducts(options: {
  enabled: boolean;
  /** 未登录购买横幅只读取公开静态目录，不请求实时 pricing。 */
  staticOnly?: boolean;
  authenticated: boolean;
  family?: ProviderFamilyDomain;
}): {
  snapshot: EnterpriseCodingPlanProductsSnapshot;
  loading: false;
  error: null;
  status: CodingPlanSurfaceStatus;
  refresh: () => Promise<void>;
} {
  // 入参是保留的接口位（见上）；显式标出未使用，而不是拿假消费糊过去。
  void options;
  // 无数据源可拉取；保留 refresh 让"购买完成后重拉/手动刷新"的调用点不必分支。
  const refresh = useCallback(async () => undefined, []);
  return useMemo(
    () => ({
      ...codingPlanSurfaceUnavailable(),
      snapshot: EMPTY_ENTERPRISE_PRODUCTS_SNAPSHOT,
      refresh,
    }),
    [refresh],
  );
}
