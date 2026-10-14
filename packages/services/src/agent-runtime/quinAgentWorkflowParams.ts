import type {
  QuinSavedWorkflowMeta,
  QuinSavedWorkflowScope,
  QuinWorkflowsForRunCandidate,
} from "@quin/shared";
import type { QuinAgentWorkspaceTarget } from "./quinAgentPluginParams.js";

// 已保存工作流的 GUI 中枢：五个 workspace 级、无会话的方法。
// 与 Skill catalog 同一条路径（workspace agent client），不走独立插件管理进程——文件在
// workspace 里，远程 workspace 时就在远端 agent 进程里扫远端目录。
//
// 全局工作流：`scope: "global"` 时文件落在 agent 机器的
// `~/.quin/workflows/`。调用方可以省略 workspace——此时 services 层自选**载体运行时**
// （活跃的本地 runtime → 管理面 workspace），协议处理器对全局档不读 workspace 的路径。
// 项目组内的动作仍带自己的 workspace（既是运行目标又是载体），因此下面用一个 union：
// 要么带 workspace（scope 可选，缺省 project），要么只给 `scope: "global"`（workspace 可省）。
export type QuinAgentSavedWorkflowTarget =
  | (QuinAgentWorkspaceTarget & { scope?: QuinSavedWorkflowScope })
  | ({ scope: "global" } & Partial<QuinAgentWorkspaceTarget>);

export type QuinAgentListSavedWorkflowsParams = QuinAgentSavedWorkflowTarget;

export type QuinAgentGetSavedWorkflowParams = QuinAgentSavedWorkflowTarget & {
  name: string;
};

export type QuinAgentUpdateSavedWorkflowMetaParams = QuinAgentSavedWorkflowTarget & {
  name: string;
  meta: QuinSavedWorkflowMeta;
};

export type QuinAgentDeleteSavedWorkflowParams = QuinAgentSavedWorkflowTarget & {
  name: string;
};

export type QuinAgentListSavedWorkflowRunsParams = QuinAgentSavedWorkflowTarget & {
  /** 只要这个工作流名下的 run；缺省即（该 scope 下）全部。 */
  name?: string;
  /** [1, 50]；服务端钳制。 */
  limit: number;
};

// workflows/move：把全局档搬回项目档，
// **只此一向**。`workspace`
// 必填，既是载体也是「移到项目…」选中的目标项目；同机同用户，不覆盖已存在的目标。
export type QuinAgentMoveSavedWorkflowParams = QuinAgentWorkspaceTarget & {
  name: string;
};

// 完成卡的「直接保存」与「已保存」判定（docs/dynamic-workflow/transcript-and-notifications.md
// 「Saving the run, and running it again」）。两者都**必带 workspace**，全局档也不例外：要存的
// 脚本在那个 agent 的 journal 里，载体不能由 services 另选一个本机运行时。
export type QuinAgentSaveSavedWorkflowFromRunParams = QuinAgentWorkspaceTarget & {
  /** 要保存的那次 run；脚本取它实际执行的那一份。 */
  runId: string;
  name: string;
  meta: QuinSavedWorkflowMeta;
  /** 缺省 `project`。 */
  scope?: QuinSavedWorkflowScope;
  /** 只有在已经把覆盖警告摆给用户看过之后才传 true。 */
  overwrite?: boolean;
};

export type QuinAgentFindSavedWorkflowForRunParams = QuinAgentWorkspaceTarget & {
  runId: string;
  /** 转写自对话的候选（模型存过并认领了这次 run）；最多 8 个，由 agent 再解析一遍。 */
  candidates?: readonly QuinWorkflowsForRunCandidate[];
};
