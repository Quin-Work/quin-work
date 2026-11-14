# project-workflow（run 保存 / 再次运行）

登记**既有**入口，不改调用路径，也不复制实现：

- 控制器与两个槽位：`packages/ui/src/components/workflow-timeline/WorkflowRunSaveControls.tsx`
  （`useWorkflowRunSaveSlots` / `WorkflowRunSaveSlotsBoundary`）；
- 侧板宿主描述：`packages/ui/src/app-shell/WorkflowRunPaneSaveSlots.tsx`；
- 公开类型：`contract.ts`（`WorkflowRunSaveSlotsHost` / `WorkflowRunSaveSlots` / `WorkflowRunSaveTarget`）。

语义边界：

- 两个槽位（leading 芯片 / trailing「保存」或「再次运行」）共用**同一个**控制器，所以同一个 run 在完成卡与侧板上说的是同一句话；
- 芯片是「文件事实」，不受保存门禁影响；`canSave` 关闭时整个 trailing 缺席；
- 远程项目不给全局档（`~` 在 agent 机器上），`scopeLocked` 由控制器给出；
- 契约不持有查询、不缓存候选、不发起保存；装配方只负责把宿主描述（run、行窗口、父会话发送函数）传进来。

上游把这份实现重组进了 `project-workflow/` 目录；Quin 的实现早于该重组，为了避免动已经通过的 run 侧板接线，这里按上游 `composer-toolbar-layout` 的先例做「登记既有入口」。
