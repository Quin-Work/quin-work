import { AppUsagePanel } from "@/settings/usage-stats/AppUsagePanel.js";
import { SelfHostedEntitlementCard } from "@/settings/SelfHostedEntitlementCard.js";
import {
  CodingPlanUsagePanel,
  type CodingPlanUsageSource,
} from "@/settings/usage-stats/CodingPlanUsagePanel.js";

export type UsageStatsSectionTab = "app" | "codingPlan" | `codingPlan:${string}`;

export function UsageStatsSection({
  activeTab,
  providerSourcesLoading,
  workspaceIdentity,
  workspacePath,
  selectedCodingPlanSource,
}: {
  activeTab: UsageStatsSectionTab;
  providerSourcesLoading: boolean;
  workspaceIdentity?: string;
  workspacePath?: string;
  selectedCodingPlanSource?: CodingPlanUsageSource | null;
}) {
  // 权益与额度卡片（FR-4.15 的数据源替换）：两个 tab 都先显示它——
  // 用户看额度的位置一直是"用量页顶部"，换的是数据源，不是位置。
  const entitlement = <SelfHostedEntitlementCard />;

  if (activeTab === "app") {
    return (
      <>
        {entitlement}
        <AppUsagePanel />
      </>
    );
  }

  return (
    <>
      {entitlement}
      <CodingPlanUsagePanel
        loadingSources={providerSourcesLoading}
        workspaceIdentity={workspaceIdentity}
        workspacePath={workspacePath}
        selectedSource={selectedCodingPlanSource}
      />
    </>
  );
}
