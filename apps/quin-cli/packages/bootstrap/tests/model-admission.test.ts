import { describe, expect, it } from "vitest";
import {
  isModelSelectionAvailable,
  resolveModelUnavailableMessage,
  resolveTurnModelAdmissionMessage,
} from "../src/quin-protocol-v4/commands/prompt-turn.js";

/**
 * 模型准入是「会话常驻选择已不可解析」的唯一判定入口：
 * V4 sendText、V4 goal/compact、旧协议 session/send 与 session/compact 共用。
 * 判定源是 Worker 自己的 Provider Registry（`app.listModels()`），不读 Host 快照。
 */
function recordWithModels(
  models: readonly { providerId: string; modelId: string }[] | undefined,
): never {
  return {
    app: {
      listModels:
        models === undefined
          ? undefined
          : () => models.map((ref) => ({ ref, label: `${ref.providerId}/${ref.modelId}` })),
    },
  } as never;
}

describe("模型准入", () => {
  it("宿主不提供模型目录时无法判定，放行给 Core", () => {
    const record = recordWithModels(undefined);
    expect(resolveModelUnavailableMessage(record, { providerId: "p", modelId: "m" })).toBe(
      undefined,
    );
    expect(
      resolveTurnModelAdmissionMessage(record, {
        selection: { providerId: "p", modelId: "m" },
      }),
    ).toBe(undefined);
  });

  it("目录里没有当前选择时拒绝，并在文案里指出 provider/model", () => {
    const record = recordWithModels([{ providerId: "p", modelId: "other" }]);
    const message = resolveModelUnavailableMessage(record, { providerId: "p", modelId: "gone" });
    expect(message).toContain("p/gone");
    expect(
      resolveTurnModelAdmissionMessage(record, {
        selection: { providerId: "p", modelId: "gone" },
      }),
    ).toBe(message);
  });

  it("目录里存在当前选择时放行", () => {
    const record = recordWithModels([{ providerId: "p", modelId: "m" }]);
    expect(resolveModelUnavailableMessage(record, { providerId: "p", modelId: "m" })).toBe(
      undefined,
    );
  });

  it("没有选择时不判定（交给 Core 的默认解析）", () => {
    const record = recordWithModels([]);
    expect(resolveModelUnavailableMessage(record, undefined)).toBe(undefined);
  });

  it("execution 作用域且声明同 Provider 退回时，延迟给 Core 校验", () => {
    const record = recordWithModels([{ providerId: "accelerated", modelId: "fallback-model" }]);
    expect(
      resolveTurnModelAdmissionMessage(record, {
        selection: { providerId: "accelerated", modelId: "missing-fast" },
        modelExecution: {
          selectionScope: "execution",
          selectionFallback: {
            providerId: "accelerated",
            target: { providerId: "accelerated", modelId: "fallback-model" },
          },
        },
      }),
    ).toBe(undefined);
  });

  it("执行模型与退回目标都缺失时拒绝", () => {
    const record = recordWithModels([{ providerId: "other", modelId: "unrelated" }]);
    const message = resolveTurnModelAdmissionMessage(record, {
      selection: { providerId: "accelerated", modelId: "missing-fast" },
      modelExecution: {
        selectionScope: "execution",
        selectionFallback: {
          providerId: "accelerated",
          target: { providerId: "accelerated", modelId: "missing-fallback" },
        },
      },
    });
    expect(message).toContain("missing-fast");
    expect(message).toContain("missing-fallback");
  });

  it("排队输入不享受 execution 退回延迟，按普通 Selection 判定", () => {
    const record = recordWithModels([{ providerId: "accelerated", modelId: "fallback-model" }]);
    expect(
      resolveTurnModelAdmissionMessage(record, {
        selection: { providerId: "accelerated", modelId: "missing-fast" },
        modelExecution: {
          selectionScope: "execution",
          selectionFallback: {
            providerId: "accelerated",
            target: { providerId: "accelerated", modelId: "fallback-model" },
          },
        },
        requireQueue: true,
      }),
    ).toContain("accelerated/missing-fast");
  });

  it("isModelSelectionAvailable 对 undefined 一律判为不可用", () => {
    expect(isModelSelectionAvailable(undefined, [{ providerId: "p", modelId: "m" }])).toBe(false);
    expect(isModelSelectionAvailable({ providerId: "p", modelId: "m" }, [])).toBe(false);
    expect(
      isModelSelectionAvailable({ providerId: "p", modelId: "m" }, [
        { providerId: "p", modelId: "m" },
      ]),
    ).toBe(true);
  });
});
