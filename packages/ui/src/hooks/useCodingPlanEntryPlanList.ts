import { useCallback, useEffect, useState } from "react";
import { useProviderSettingsView } from "@/hooks/useProviderSettingsView.js";
import { useLuanStore } from "@/store/StoreProvider.js";
import { useCodingPlanEntitlements } from "@/settings/model-provider-section/useCodingPlanEntitlements.js";
import { BUILTIN_MODEL_PROVIDER_IDS } from "@luan/shared";
import { buildOwnedEntryPlanList } from "@/lib/codingPlanOwnedEntryPlans.js";
import { resolveAccountProviderInspectionAccess } from "@/lib/accountProviderAccess.js";
import { logger } from "@/logger.js";

export interface CodingPlanEntryInventory {
  entryPlanList: string;
  status: "loading" | "error" | "ready";
  retry: () => void;
}

/**
 * 购买入口的"已购套餐清单"（服务端定价 + 本地权益快照合成一个可上报的字符串）。
 *
 * 团队订阅原先按 authenticated pricing 调 `codingPlanSubscriptionService.getEnterprisePricing`，
 * 服务已随官方商业集成删除（PRD FR-4.14 / D3）：**自托管实例不提供商品目录/收款，接口位保留**
 * ——hook、`CodingPlanEntryInventory` 类型与 `retry` 语义都不动，团队商品来源收敛成空列表，
 * 清单只剩权益快照那一半（`buildOwnedEntryPlanList` 本就只把 `subscribed === true` 的团队商品
 * 计入，空列表等价于"没有已订阅团队项目"）。
 *
 * 一处刻意的口径变化：团队定价**不可用**不再算作 `status: "error"`。原来实时定价拉失败会置 error，
 * 用户还能点重试等它恢复；现在这个面在本部署根本不存在，重试永远失败，把它报成 error 等于给一个
 * 点不完的重试按钮。因此 `error` 只留"本次权益刷新失败"一种含义。
 */
export function useCodingPlanEntryPlanList(): CodingPlanEntryInventory {
  const { state, reload } = useProviderSettingsView();
  const providerSettingsView = state.status === "ready" ? state.view : null;
  const loading = state.status === "loading";
  const user = useLuanStore((state) => state.user);
  // 不传当前选中的团队上下文，四种 Start/个人连接分别使用已有权益缓存。
  const { entitlements, refresh } = useCodingPlanEntitlements({
    providerSettingsView,
    suppressProviderFingerprintAutoRefresh: true,
  });
  const [generation, setGeneration] = useState(0);
  const retry = useCallback(() => {
    if (state.status === "error") reload();
    setGeneration((value) => value + 1);
  }, [state.status, reload]);
  // 重试后必须等权益刷新落地再判定 ready，否则会拿上一轮快照冒充新结果。
  const [refreshed, setRefreshed] = useState<{
    user: typeof user;
    view: typeof providerSettingsView;
    generation: number;
  } | null>(null);
  useEffect(() => {
    if (!providerSettingsView) return;
    let cancelled = false;
    void refresh({ force: true, silent: true }).then(() => {
      if (!cancelled) {
        setRefreshed({ user, view: providerSettingsView, generation });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [user, providerSettingsView, generation, loading, refresh]);
  const current =
    refreshed?.user === user &&
    refreshed.view === providerSettingsView &&
    refreshed.generation === generation;
  const planIds: readonly string[] = [
    BUILTIN_MODEL_PROVIDER_IDS.bigmodelIndividualCodingPlan,
    BUILTIN_MODEL_PROVIDER_IDS.zaiIndividualCodingPlan,
    BUILTIN_MODEL_PROVIDER_IDS.bigmodelStartPlan,
    BUILTIN_MODEL_PROVIDER_IDS.zaiStartPlan,
  ];
  // 账号模型没有 Personal API Key；沿用权益 hook 的只读 Access 判定，不能过滤未选中/禁用套餐。
  const required = planIds
    .filter((providerId) =>
      resolveAccountProviderInspectionAccess(providerSettingsView, providerId),
    )
    .map((providerId) => entitlements[providerId]);
  // 错误描述的是本次刷新，不能否定仍可用的历史快照（含成功确认未开通）。
  const missing = required.filter((item) => {
    const snapshot = item?.snapshot;
    return (
      !snapshot ||
      (snapshot.unavailableReason !== "no_plan" &&
        (!snapshot.authenticated || snapshot.unavailableReason))
    );
  });
  const pending = loading || !current || missing.some((item) => item?.loading);
  const status =
    state.status === "error"
      ? "error"
      : pending
        ? "loading"
        : missing.length > 0
          ? "error"
          : "ready";
  useEffect(() => {
    logger.debug("[purchaseTelemetry] 套餐入口查询状态", {
      status,
      configuredSources: required.length,
      generation,
    });
  }, [status, required.length, generation]);
  return {
    status,
    retry,
    entryPlanList:
      status === "ready"
        ? buildOwnedEntryPlanList({
            snapshots: required.map((item) => item?.snapshot),
            teamProducts: [],
          })
        : "",
  };
}
