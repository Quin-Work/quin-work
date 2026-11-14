import { describe, expect, it } from "vitest";
import type { WorkflowRunSaveSlotsHost } from "@/project-workflow/contract.js";
import { exampleWorkflowRunSaveHost } from "@/project-workflow/contract.example.js";
import {
  WorkflowRunSaveSlotsBoundary,
  useWorkflowRunSaveSlots,
} from "@/components/workflow-timeline/WorkflowRunSaveControls.js";

/**
 * 契约测试：本模块只登记既有入口。
 * 断言「公开入口仍可解析」以及「示例不加工宿主描述」；
 * 槽位本身的行为由原有的 workflowSaveControls 用例覆盖。
 */
describe("project-workflow 契约", () => {
  it("既有控制器与边界组件仍由公开入口导出", () => {
    expect(typeof useWorkflowRunSaveSlots).toBe("function");
    expect(typeof WorkflowRunSaveSlotsBoundary).toBe("function");
  });

  it("示例原样返回宿主描述，不缓存也不改写", () => {
    const host: WorkflowRunSaveSlotsHost = { workspacePath: "/work/a", runId: "run-1" };

    expect(exampleWorkflowRunSaveHost(host)).toBe(host);
  });
});
