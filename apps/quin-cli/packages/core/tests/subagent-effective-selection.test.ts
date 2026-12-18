import { describe, expect, it, vi } from "vitest";
import { resolveSubagentSelection } from "../src/runtime/helpers/subagent-selection.js";
import { projectExecutionErrorPayload } from "../src/errors/error-payload.js";
import { createErrorResult } from "../src/tool/executor/errors.js";
import type { EffectiveModelSelectionResult } from "@quin/shared/model-selection";
import { modelContentForToolResult } from "../src/runtime/helpers/tool-result.js";

describe("显式 Subagent 选择使用注入的公共解析", () => {
  const original = Object.freeze({
    providerId: "account:bigmodel-individual-coding-plan",
    modelId: "GLM-5.3",
    options: Object.freeze({ reasoningLevel: "high" }),
  });
  const effective = { ...original, providerId: "account:bigmodel-team-coding-plan" };

  it.each([
    "selection-missing",
    "account-connection-unavailable",
    "provider-not-found",
    "model-not-found",
    "reasoning-level-missing",
    "reasoning-level-not-supported",
  ] as const)("真实错误投影与工具结果保留原因 %s", (reason) => {
    let caught: Error | undefined;
    try {
      resolveSubagentSelection({
        profileSelection: original,
        resolveSelection: () => ({ effectiveSelection: effective, selectionIssue: reason }),
      });
    } catch (error) {
      caught = error as Error;
    }
    expect(caught).toBeDefined();
    const projected = projectExecutionErrorPayload(caught);
    expect(projected.attribution).toMatchObject({
      reason,
      providerId: effective.providerId,
      modelId: effective.modelId,
    });
    expect(projected.detail).toContain(`reason=${reason}`);
    expect(projected.message).toContain(reason);
    expect(projected.message).toContain(original.providerId);
    expect(projected.message).toMatch(/[\u4e00-\u9fff]/);
    const result = createErrorResult(
      { id: "tool-selection", name: "Agent", input: {} } as Parameters<typeof createErrorResult>[0],
      caught!,
    );
    expect(result.error?.message).toBe(projected.message);
    expect(result.error?.detail).toContain(reason);
    expect(modelContentForToolResult(result)).toContain(reason);
    expect(result.success).toBe(false);
  });

  it("没有有效身份时只描述原选择，不冒充已重映射执行身份", () => {
    let caught: unknown;
    try {
      resolveSubagentSelection({
        profileSelection: original,
        resolveSelection: (): EffectiveModelSelectionResult => ({
          effectiveSelection: null,
          selectionIssue: "account-connection-unavailable",
        }),
      });
    } catch (error) {
      caught = error;
    }
    const projected = projectExecutionErrorPayload(caught);
    expect(projected.message).toContain(original.providerId);
    expect(projected.attribution).not.toHaveProperty("providerId");
    expect(projected.message).not.toContain("apiKey");
  });

  it("只解析本次显式意图，保留原 profile", () => {
    const resolveSelection = vi.fn(() => ({ effectiveSelection: effective }));
    expect(resolveSubagentSelection({ profileSelection: original, resolveSelection })).toEqual({
      selection: effective,
      hasConcreteModel: true,
    });
    expect(resolveSelection).toHaveBeenCalledWith(original);
    expect(original.providerId).toBe("account:bigmodel-individual-coding-plan");
  });

  it("无有效同模型时阻断，不能回退父模型", () => {
    expect(() =>
      resolveSubagentSelection({
        profileSelection: original,
        parentSelection: effective,
        resolveSelection: () => ({ effectiveSelection: null, selectionIssue: "model-not-found" }),
      }),
    ).toThrow();
  });

  it("继承和已明确的内部 override 不重解析", () => {
    const resolveSelection = vi.fn(() => ({ effectiveSelection: null }));
    expect(
      resolveSubagentSelection({ parentSelection: original, resolveSelection }).selection,
    ).toEqual(original);
    expect(
      resolveSubagentSelection({
        profileSelection: original,
        overrideSelection: effective,
        resolveSelection,
      }).selection,
    ).toEqual(effective);
    expect(resolveSelection).not.toHaveBeenCalled();
  });

  it("未注入服务的独立 CLI 保持原行为", () => {
    expect(resolveSubagentSelection({ profileSelection: original }).selection).toEqual(original);
  });

  it("公共解析返回缺档位的部分结果时保留原因并阻断执行", () => {
    expect(() =>
      resolveSubagentSelection({
        profileSelection: original,
        resolveSelection: () => ({
          effectiveSelection: { providerId: effective.providerId, modelId: effective.modelId },
          selectionIssue: "reasoning-level-not-supported",
        }),
      }),
    ).toThrow(
      expect.objectContaining({
        context: expect.objectContaining({ selectionIssue: "reasoning-level-not-supported" }),
      }),
    );
  });
});

describe("内置子智能体默认模型规则（同 Provider 的 Flash）", () => {
  const parent = (modelId: string, providerId = "account:zai-individual-coding-plan") => ({
    providerId,
    modelId,
    options: { reasoningLevel: "high" },
  });

  it.each([
    ["GLM-5.4", "account:zai-individual-coding-plan"],
    ["GLM-5.3", "account:bigmodel-team-coding-plan"],
    ["glm-5.4", "zai-api"],
  ])("父模型 %s 时改用同一 Provider 的 GLM-5.3-Flash", (modelId, providerId) => {
    const calls: Array<{ options?: unknown }> = [];
    const { selection, hasConcreteModel } = resolveSubagentSelection({
      parentSelection: parent(modelId, providerId),
      applyDefaultModelRule: true,
      resolveSelection: (candidate, options) => {
        calls.push({ options });
        return { effectiveSelection: { ...candidate, options: { reasoningLevel: "max" } } };
      },
    });
    expect(hasConcreteModel).toBe(true);
    expect(selection).toEqual({
      providerId,
      modelId: "GLM-5.3-Flash",
      options: { reasoningLevel: "max" },
    });
    // 系统替用户选的模型要请解析器补档位，否则生产解析器一律报缺档位。
    expect(calls).toEqual([{ options: { completeMissingReasoningLevel: true } }]);
  });

  it("非 Flash 系父模型或未声明默认规则时回到继承父模型", () => {
    expect(
      resolveSubagentSelection({
        parentSelection: parent("gpt-6.1-sol", "openai"),
        applyDefaultModelRule: true,
        resolveSelection: () => ({ effectiveSelection: null }),
      }),
    ).toEqual({
      hasConcreteModel: false,
      selection: { providerId: "openai", modelId: "gpt-6.1-sol", options: { reasoningLevel: "high" } },
    });
    // 用户显式选了「跟随主模型」：不套用默认规则。
    expect(
      resolveSubagentSelection({
        parentSelection: parent("GLM-5.4"),
        applyDefaultModelRule: false,
        resolveSelection: () => ({ effectiveSelection: null }),
      }).selection,
    ).toEqual(parent("GLM-5.4"));
  });

  it("Flash 解析失败时退回继承，不让子任务起不来", () => {
    const { hasConcreteModel, selection } = resolveSubagentSelection({
      parentSelection: parent("GLM-5.4"),
      applyDefaultModelRule: true,
      resolveSelection: () => ({
        effectiveSelection: { providerId: "account:zai-individual-coding-plan", modelId: "GLM-5.3-Flash" },
        selectionIssue: "model-not-found",
      }),
    });
    expect(hasConcreteModel).toBe(false);
    expect(selection).toEqual(parent("GLM-5.4"));
  });

  it("用户显式设置的子代理模型优先于默认规则", () => {
    const explicit = { providerId: "openai", modelId: "gpt-6.1-sol" };
    const { selection } = resolveSubagentSelection({
      profileSelection: explicit,
      parentSelection: parent("GLM-5.4"),
      applyDefaultModelRule: true,
      resolveSelection: (candidate) => ({ effectiveSelection: candidate }),
    });
    expect(selection).toEqual(explicit);
  });
});
