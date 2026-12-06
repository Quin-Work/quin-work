// @vitest-environment jsdom
import { act, renderHook, waitFor } from "@testing-library/react";
import { Emitter } from "@quin/rpc";
import type { IModelSelectionService, ModelSelectionView } from "@quin/services";
import { describe, expect, it, vi } from "vitest";
import {
  resolveModelSelectionReadinessStatus,
  useDraftModelReadinessGate,
} from "@/v4/composer/useDraftModelReadinessGate.js";

function selectionView(revision: number, withModel: boolean): ModelSelectionView {
  return {
    revision,
    providers: withModel
      ? [
          {
            providerId: "provider-a",
            config: { kind: "api" },
            models: [{ modelId: "model-a", config: {} }],
          },
        ]
      : [],
  };
}

function selectionService(params: {
  getView: () => Promise<ModelSelectionView>;
  emitter?: Emitter<ModelSelectionView>;
}): Pick<IModelSelectionService, "getView" | "onDidChange"> {
  const emitter = params.emitter ?? new Emitter<ModelSelectionView>();
  return {
    getView: params.getView,
    onDidChange: emitter.event,
  };
}

describe("draft model readiness gate", () => {
  it("uses published Model Selection candidates as the only readiness fact", () => {
    expect(resolveModelSelectionReadinessStatus(selectionView(1, false))).toBe("missing");
    expect(resolveModelSelectionReadinessStatus(selectionView(2, true))).toBe("ready");
  });

  it("blocks a new draft when the Selection View confirms there are no models", async () => {
    const service = selectionService({ getView: vi.fn(async () => selectionView(1, false)) });
    const { result } = renderHook(() =>
      useDraftModelReadinessGate({
        workspacePath: "/workspace/app",
        sessionId: null,
        modelSelectionService: service,
      }),
    );

    await waitFor(() => expect(result.current.error).not.toBeNull());
    expect(result.current.agentStartupAllowed).toBe(false);
    await expect(result.current.ensureReadyForSend()).resolves.toBe(false);
  });

  it("does not let a stale initial read overwrite a newer Selection event", async () => {
    const emitter = new Emitter<ModelSelectionView>();
    let resolveInitial!: (view: ModelSelectionView) => void;
    const initial = new Promise<ModelSelectionView>((resolve) => {
      resolveInitial = resolve;
    });
    const service = selectionService({ getView: vi.fn(() => initial), emitter });
    const { result } = renderHook(() =>
      useDraftModelReadinessGate({
        workspacePath: "/workspace/app",
        sessionId: null,
        modelSelectionService: service,
      }),
    );

    act(() => emitter.fire(selectionView(2, true)));
    await waitFor(() => expect(result.current.agentStartupAllowed).toBe(true));
    await act(async () => resolveInitial(selectionView(1, false)));
    expect(result.current.agentStartupAllowed).toBe(true);
    expect(result.current.error).toBeNull();
  });

  // 同 workspace 从「已建会话」切回「草稿」时 gateKey 不变、只有 enabled 变化。
  // 旧实现只看 gateKey，会把已建会话阶段写进去的 ready 当成草稿已就绪，prewarm 首帧就建出
  // 会话 #1，紧接着又转 checking 把它退役（会话冗余 + 附件预传挂在待删会话上的根因）。
  it("rechecks readiness when the same workspace reopens as a draft after a session", async () => {
    let resolveView: ((value: ModelSelectionView) => void) | undefined;
    const service = selectionService({
      getView: () =>
        new Promise<ModelSelectionView>((resolve) => {
          resolveView = resolve;
        }),
    });
    const { result, rerender } = renderHook(
      ({ sessionId }: { sessionId: string | null }) =>
        useDraftModelReadinessGate({
          modelSelectionService: service,
          sessionId,
          workspacePath: "/workspace/app",
        }),
      { initialProps: { sessionId: "session-1" as string | null } },
    );

    // 已建会话阶段：门禁不生效，允许启动。
    expect(result.current.agentStartupAllowed).toBe(true);

    rerender({ sessionId: null });
    // 切回草稿后必须重新确认，不能沿用上一阶段的 ready。
    expect(result.current.agentStartupAllowed).toBe(false);

    await act(async () => {
      resolveView?.(selectionView(1, true));
    });
    await waitFor(() => expect(result.current.agentStartupAllowed).toBe(true));
  });

  it("leaves the Host admission gate in charge when Selection View reading fails", async () => {
    const service = selectionService({
      getView: vi.fn(async () => {
        throw new Error("registry unavailable");
      }),
    });
    const { result } = renderHook(() =>
      useDraftModelReadinessGate({
        workspacePath: "/workspace/app",
        sessionId: null,
        modelSelectionService: service,
      }),
    );

    await waitFor(() => expect(result.current.agentStartupAllowed).toBe(true));
    expect(result.current.error).toBeNull();
  });
});
