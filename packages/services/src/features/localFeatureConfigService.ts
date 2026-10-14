/**
 * 官方灰度开关下线后，闲时任务与动态工作流的本机/自托管替代口径。
 *
 * 为什么缺省是**关闭**：这两个开关原来的失败路径就是 fail-closed（远端读不到 = 关）。
 * 换成环境变量之后保持同一缺省才叫"只换数据源"；若改默认打开，未配置的部署会在升级后
 * 突然出现一个它们没有能力承载的功能（闲时任务要能连上闲时网关，动态工作流要能跑工作流），
 * 那是比不改更糟的行为变更。要开必须显式配置，且是每个部署自己的决定。
 */
import {
  DEFAULT_DYNAMIC_WORKFLOW_MODE,
  QUIN_DYNAMIC_WORKFLOW_MODE_ENV,
  createDynamicWorkflowClientConfig,
  normalizeDynamicWorkflowMode,
  type DynamicWorkflowClientConfig,
} from "@quin/shared";
import type { ModelSelectionView } from "@quin/provider";
import { createServiceLogger } from "../logger/serviceLogger.js";
import { readBoolean } from "../oauth/runtimeEnv.js";
import type { ILocalFeatureConfigService, OffPeakClientConfig } from "./localFeatureConfig.js";

/**
 * 闲时任务曝光开关的环境变量。取值容差与 `readBoolean` 一致（`0`/`false`/空白为假，
 * 其余非空为真），未设 = 关闭。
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

  return {
    // forceRefresh 留在接口签名里（入口打开时补拉），这里刻意不接收：本地口径读的是
    // 进程环境与注入端口，没有 1h 快照那类缓存可绕过，补拉与首次读取结果必然相同。
    async getOffPeakClientConfig(): Promise<OffPeakClientConfig> {
      const modelSelectionView = await resolveModelSelectionView();
      // 与旧口径同一道闸门：曝光开关为真 **且** 白名单非空才算可用——
      // 空白名单放行只会得到一个建不出任务的入口。
      const enabled =
        readBoolean(options.env, QUIN_OFF_PEAK_TASKS_ENV, false) &&
        modelSelectionView.providers.some((provider) => provider.models.length > 0);
      return { enabled, modelSelectionView };
    },

    getDynamicWorkflowClientConfig(): Promise<DynamicWorkflowClientConfig> {
      // 判据（normalize）与快照构造都留在 shared，这里不复述取值域：合法值 → override，
      // 未设或非法 → 缺省值 default（都不当异常处理）。
      const mode = normalizeDynamicWorkflowMode(options.env[QUIN_DYNAMIC_WORKFLOW_MODE_ENV]);
      return Promise.resolve(
        mode
          ? createDynamicWorkflowClientConfig(mode, "override")
          : createDynamicWorkflowClientConfig(DEFAULT_DYNAMIC_WORKFLOW_MODE, "default"),
      );
    },
  };
}
