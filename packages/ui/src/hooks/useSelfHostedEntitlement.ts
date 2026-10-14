import { useCallback, useEffect, useState } from "react";
import type { SelfHostedEntitlementSnapshot } from "@luan/services";
import { useServices } from "./useServices.js";
import { logger } from "@/logger.js";

/**
 * 自托管权益/额度快照（PRD FR-4.15）。
 *
 * 三条刻意的取舍：
 * - **面缺失（旧 host / 不提供的连接）与"未配置"是两件事**：前者 `available: false`，
 *   后者 `snapshot.configured === false`。界面要能分别说"这次连接不提供"与"还没接自托管服务"；
 * - **读失败不抛**：服务侧已经保证返回带 `error` 的快照，这里只负责把它交给界面；
 * - **不轮询**：额度不是秒级数据，打开时读一次 + 手动刷新就够（与审计查看面同策略）。
 */

export interface SelfHostedEntitlementState {
  /** 服务面是否存在（旧 host 可能没有这个频道）。 */
  readonly available: boolean;
  readonly loading: boolean;
  readonly snapshot: SelfHostedEntitlementSnapshot | null;
}

export function useSelfHostedEntitlement(): SelfHostedEntitlementState & {
  readonly refresh: () => Promise<void>;
} {
  const services = useServices();
  const service = services.selfHostedEntitlementService;
  const [loading, setLoading] = useState(service !== undefined);
  const [snapshot, setSnapshot] = useState<SelfHostedEntitlementSnapshot | null>(null);

  const refresh = useCallback(async () => {
    if (service === undefined) return;
    setLoading(true);
    try {
      setSnapshot(await service.refresh());
    } catch (error) {
      // 服务侧约定不抛；真抛了说明链路有问题，如实记一条并让界面停在"读不到"。
      logger.warn("[self-hosted-entitlement] 读取失败", {
        error: error instanceof Error ? error.message : String(error),
      });
    } finally {
      setLoading(false);
    }
  }, [service]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { available: service !== undefined, loading, refresh, snapshot };
}
