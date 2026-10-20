import type { DynamicWorkflowClientConfig } from "@quin/shared";
import { ServiceChannels } from "@quin/shared";
import type { ModelSelectionView } from "@quin/provider";
import { createServiceDescriptor } from "../descriptors.js";

/**
 * 本机功能灰度面：官方灰度开关下线之后，闲时任务与动态工作流的取数口径。
 *
 * 这两个开关原来搭在官方服务的 `/api/v1/client/configs` 上，但它们**不是**那个服务的业务数据，
 * 只是"服务端说了算"的曝光开关。官方灰度面下线后，开关必须由本机/自托管部署自己决定，
 * 于是单列这一个不依赖网络的取数面：
 *
 * - **开关**来自进程环境变量（本机事实）；
 * - **模型白名单**（闲时任务）仍来自本机 Provider Registry，不引入第二份模型清单；
 * - 官方服务的删除不影响这两个功能的取数路径。
 */

export interface OffPeakClientConfig {
  readonly enabled: boolean;
  readonly modelSelectionView: ModelSelectionView;
  /** mock 演示强制通道：真实路径不下发，UI 使用 Host 的 Account support。 */
  readonly codingPlanActive?: boolean;
}

export interface ILocalFeatureConfigService {
  /**
   * 闲时任务曝光开关与模型白名单。**永不抛错**：读不到模型视图时按空白名单收敛。
   * `enabled` 只表示入口是否展示；创建仍由白名单与 Coding Plan 支持共同校验。
   * forceRefresh 保留在签名里（入口打开时的补拉语义），本地读环境变量没有可绕过的缓存。
   */
  getOffPeakClientConfig(options?: { forceRefresh?: boolean }): Promise<OffPeakClientConfig>;
  /** 动态工作流灰度快照；forceRefresh 同上：本地口径没有缓存可绕过。 */
  getDynamicWorkflowClientConfig(options?: {
    forceRefresh?: boolean;
  }): Promise<DynamicWorkflowClientConfig>;
}

export const ILocalFeatureConfigService = createServiceDescriptor<ILocalFeatureConfigService>(
  ServiceChannels.LocalFeatureConfig,
);
