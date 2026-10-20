/**
 * 动态工作流的本机/自托管口径；闲时任务已下线。
 *
 * 动态工作流分两层：
 * - **提供（offer）**：环境变量覆盖或本机缺省决定。显式 `disabled` 是部署级关闭开关。
 * - **用户选择（userMode）**：落在 AppSettings 里，不能越过「不提供」——
 *   与上游 `applyDynamicWorkflowUserMode` 的不变量保持一致。
 *
 * 读设置失败一律回落（跟随 offer），不抛错、不阻断启动。
 */
import {
  DEFAULT_LOCAL_DYNAMIC_WORKFLOW_OFFER_MODE,
  QUIN_DYNAMIC_WORKFLOW_MODE_ENV,
  applyDynamicWorkflowUserMode,
  createDynamicWorkflowClientConfig,
  normalizeDynamicWorkflowMode,
  type DynamicWorkflowClientConfig,
  type DynamicWorkflowMode,
} from "@quin/shared";
import type { ModelSelectionView } from "@quin/provider";
import { createServiceLogger } from "../logger/serviceLogger.js";
import type { ILocalFeatureConfigService, OffPeakClientConfig } from "./localFeatureConfig.js";

/**
 * 已下线：闲时任务依赖 Coding Plan 官方账号与闲时网关，本仓库不再提供该能力。
 * 常量保留供部署脚本与旧测试引用，服务端不再读取。
 */
export const QUIN_OFF_PEAK_TASKS_ENV = "QUIN_OFF_PEAK_TASKS";

const EMPTY_MODEL_SELECTION_VIEW: ModelSelectionView = Object.freeze({
  revision: 0,
  providers: Object.freeze([]),
});

export interface LocalFeatureConfigServiceOptions {
  env: Record<string, string | undefined>;
  /** 本机 Registry 的闲时模型投影（与官方服务无关）；读失败按"没有可用模型"处理。 */
  resolveModelSelectionView: () => Promise<ModelSelectionView>;
  /** 本机设置里的动态工作流用户选择；未注入或读失败时跟随 offer。 */
  resolveUserDynamicWorkflowMode?: () => Promise<DynamicWorkflowMode | undefined>;
}

const log = createServiceLogger("local-feature-config");

export function createLocalFeatureConfigService(
  options: LocalFeatureConfigServiceOptions,
): ILocalFeatureConfigService {
  async function resolveModelSelectionView(): Promise<ModelSelectionView> {
    try {
      return await options.resolveModelSelectionView();
    } catch (error) {
      // 端口读失败（Registry 还没起来）不能把异常抛给调用方：这与旧口径"读远端失败"
      // 同一收敛结果——空白名单 → 入口关闭。渲染层与 agent 都不必再各自兜一次。
      log.warn(undefined, "闲时模型白名单读取失败，按空白名单处理", {
        errorMessage: error instanceof Error ? error.message : String(error),
      });
      return EMPTY_MODEL_SELECTION_VIEW;
    }
  }

  async function resolveUserDynamicWorkflowMode(): Promise<DynamicWorkflowMode | undefined> {
    const read = options.resolveUserDynamicWorkflowMode;
    if (!read) return undefined;
    try {
      return normalizeDynamicWorkflowMode(await read());
    } catch (error) {
      // 与 agent 侧同口径：读失败按"跟随 offer"处理，不把功能关掉。
      log.warn(undefined, "动态工作流用户选择读取失败，按跟随缺省处理", {
        errorMessage: error instanceof Error ? error.message : String(error),
      });
      return undefined;
    }
  }

  return {
    // forceRefresh 留在接口签名里（旧客户端兼容），这里刻意不接收：本地口径没有缓存可绕过。
    async getOffPeakClientConfig(): Promise<OffPeakClientConfig> {
      const modelSelectionView = await resolveModelSelectionView();
      // 闲时任务依赖 Coding Plan 官方账号与闲时网关，本仓库不提供该能力：功能已下线。
      // 入口恒不曝光；白名单照常返回，旧客户端/测试仍能安全解析这个形状。
      return { enabled: false, modelSelectionView };
    },

    async getDynamicWorkflowClientConfig(): Promise<DynamicWorkflowClientConfig> {
      // 判据（normalize）与快照构造都留在 shared，这里不复述取值域：合法值 → override，
      // 未设或非法 → 本机缺省 offer。随后应用用户选择，选择不能越过 offer。
      const override = normalizeDynamicWorkflowMode(options.env[QUIN_DYNAMIC_WORKFLOW_MODE_ENV]);
      const offer = override
        ? createDynamicWorkflowClientConfig(override, "override")
        : createDynamicWorkflowClientConfig(DEFAULT_LOCAL_DYNAMIC_WORKFLOW_OFFER_MODE, "default");
      return applyDynamicWorkflowUserMode(offer, await resolveUserDynamicWorkflowMode());
    },
  };
}
