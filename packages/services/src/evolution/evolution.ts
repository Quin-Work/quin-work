import { ServiceChannels } from "@luan/shared";
import type {
  EvolutionApplication,
  EvolutionCycleRun,
  EvolutionProposal,
  ReplayResult,
} from "@luan/shared/evolution";
import { createServiceDescriptor } from "../descriptors.js";

export const EVOLUTION_WORKSPACE_NOT_FOUND_ERROR_CODE = "EVOLUTION_WORKSPACE_NOT_FOUND";
export const EVOLUTION_PROPOSAL_NOT_FOUND_ERROR_CODE = "EVOLUTION_PROPOSAL_NOT_FOUND";
export const EVOLUTION_REPLAY_REJECTED_ERROR_CODE = "EVOLUTION_REPLAY_REJECTED";

/** 一个工作区的进化状态快照：审批界面要看的全部内容。 */
export interface EvolutionWorkspaceState {
  workspacePath: string;
  proposals: EvolutionProposal[];
  /** 每个提案的回放证据（按 proposalId 查；没有记录就是还没验证过）。 */
  replays: ReplayResult[];
  applications: EvolutionApplication[];
  runs: EvolutionCycleRun[];
  /**
   * 提案目标文件的**当前内容**（`targetPath` → 内容，文件不存在为 `null`）。
   * 审批界面要能把"现在是什么样 / 会变成什么样"并排放出来——没有它，用户只能盲批。
   * 只能读白名单路径：越界的提案在这里根本取不到内容（读取失败即为 null）。
   */
  currentContents: Record<string, string | null>;
}

export interface IEvolutionService {
  /** 读某个工作区 `<workspace>/.evolution/` 下的提案、回放证据、应用日志与周期记录。 */
  readWorkspaceState(params: { workspacePath: string }): Promise<EvolutionWorkspaceState>;

  /**
   * 应用一条提案。
   *
   * 与 CLI 同一条路径：**先要回放证据**（没有就现跑一次），`degraded`/`inconclusive` 拒绝，
   * 除非显式 `force`（会在 journal 里留痕）。
   */
  applyProposal(params: {
    workspacePath: string;
    proposalId: string;
    force?: boolean;
  }): Promise<{ application: EvolutionApplication; replay: ReplayResult }>;

  /** 回滚一次应用（目标文件在应用后被改过时拒绝，避免覆盖用户的修改）。 */
  revertApplication(params: {
    workspacePath: string;
    applicationId: string;
  }): Promise<EvolutionApplication>;
}

export const IEvolutionService = createServiceDescriptor<IEvolutionService>(
  ServiceChannels.Evolution,
);
