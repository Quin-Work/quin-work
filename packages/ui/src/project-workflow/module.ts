/**
 * project-workflow 模块清单（architecture-governance managed 模块）。
 * 层：ui。实现沿用既有入口（见 CONTRACT.md），本模块只登记与约束依赖方向。
 */
export const projectWorkflowModule = {
  id: "project-workflow",
  requires: ["services", "shared", "ui"],
  provides: ["project-workflow"],
  publicEntrypoints: [
    "packages/ui/src/project-workflow/contract.ts",
    "packages/ui/src/components/workflow-timeline/WorkflowRunSaveControls.tsx",
    "packages/ui/src/app-shell/WorkflowRunPaneSaveSlots.tsx",
  ],
} as const;
