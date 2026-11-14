/**
 * project-workflow 的公开契约：登记**既有**的 run 保存/再次运行入口。
 *
 * Quin 的实现在上游拆出本模块之前就有（`components/workflow-timeline/WorkflowRunSaveControls.tsx`
 * 提供控制器与槽位，`app-shell/WorkflowRunPaneSaveSlots.tsx` 负责侧板宿主描述）。
 * 这里沿用上游 `composer-toolbar-layout` 的做法：只登记入口与类型，不改调用路径、不搬实现，
 * 避免为了「目录对齐」去动已经通过的 run 侧板接线。
 */
export type {
  WorkflowRunSaveSlots,
  WorkflowRunSaveSlotsHost,
} from "@/components/workflow-timeline/WorkflowRunSaveControls.js";

/** 保存/再次运行时选中的目标项目（与上游 `WorkflowRunSaveTarget` 同形）。 */
export interface WorkflowRunSaveTarget {
  projectId?: string | null;
  hostId?: string;
  workspacePath: string;
  workspaceIdentity?: string;
  remoteSessionId?: string;
}
