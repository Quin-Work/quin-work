import type { WorkflowRunSaveSlotsHost } from "@/project-workflow/contract.js";

/**
 * 装配方传入宿主描述，由既有控制器（`useWorkflowRunSaveSlots`）产出两个槽位。
 * 契约本身不持有查询、不缓存候选、不发起保存。
 */
export function exampleWorkflowRunSaveHost(host: WorkflowRunSaveSlotsHost): WorkflowRunSaveSlotsHost {
  return host;
}
