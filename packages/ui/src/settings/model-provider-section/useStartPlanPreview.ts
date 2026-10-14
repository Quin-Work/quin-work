import type { StartPlanPreviewConfig } from "@quin/shared";
import { useCallback, useMemo } from "react";
import {
  codingPlanSurfaceUnavailable,
  type CodingPlanSurfaceStatus,
} from "@/lib/codingPlanPurchaseUnavailable.js";

interface StartPlanPreviewState {
  preview: StartPlanPreviewConfig | null;
  loading: boolean;
  error: string | null;
  /** 数据源状态：`unavailable` = 这个部署没有预览面（见 codingPlanPurchaseUnavailable）。 */
  status: CodingPlanSurfaceStatus;
}

/**
 * Start Plan 预览（免费体验档的名称与权益列表）。
 *
 * 原实现经 `codingPlanSubscriptionService.getStartPlanPreview()` 读官方 client/configs，
 * 并自带一天 TTL 缓存与进行中请求合并（未登录设置页反复挂载时避免重复打远端）。
 * 该服务已随官方商业集成删除（PRD FR-4.14 / D3）：
 * **自托管实例不提供商品目录/收款，接口位保留**——hook 与入参（`enabled`）都不动，
 * 返回值收敛成不可用结果：`preview: null` + `status: "unavailable"`，且不是 loading、不是 error。
 *
 * 缓存与进行中请求合并随之删除：它们只服务于那个远端端点，保留会成为没有任何读写的死状态。
 * 卡片原本就按 `!loading && preview` 判断是否渲染，因此直接落到"没有 Start Plan 可展示"的空态。
 */
export function useStartPlanPreview(options?: { enabled?: boolean }): StartPlanPreviewState & {
  refresh: () => Promise<void>;
} {
  // 入参是保留的接口位：接上自托管计费接口后，"这个位置要不要展示预览"仍需由调用方决定。
  void options;
  // 无数据源可拉取；保留 refresh 让"手动刷新"的调用点不必分支。
  const refresh = useCallback(async () => undefined, []);
  return useMemo(
    () => ({
      ...codingPlanSurfaceUnavailable(),
      preview: null,
      refresh,
    }),
    [refresh],
  );
}
