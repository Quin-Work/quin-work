import { describe, expect, it, vi } from "vitest";
import { SessionEventType, type SessionEvent } from "@quin/contracts";
import type { AgentRuntimeInternal } from "../src/runtime/internal.js";
import { grantPermissionMode } from "../src/runtime/permission-full-access.js";

/**
 * 草稿态完全访问授权（C6）的单元验收。
 *
 * 关键约束：草稿（`sessionPersisted === false`）没有 session 父行，授权只应用在内存里，
 * 不能调 `commitPermissionFullAccess` 提前登记任务；首发时会按当时的配置统一保存。
 */
function fixture(options: { persisted: boolean }) {
  const commitPermissionFullAccess = vi.fn(async () => undefined);
  let seq = 0;
  const appendEvent = vi.fn(async (event: SessionEvent) => event);
  const notifyEventSinks = vi.fn(async () => undefined);
  const events: SessionEvent[] = [];
  const runtime = {
    sessionId: "session",
    sessionPersisted: options.persisted,
    permissionFullAccessPending: false,
    pendingInputReservations: new Set<string>(),
    pendingInputDrains: undefined as unknown,
    lastPermissionGrantId: undefined as string | undefined,
    rootTraceContext: { traceId: "trace" },
    config: { mode: "build", planEnabled: true },
    activeTurn: { pendingInputs: [] },
    sessionStore: { commitPermissionFullAccess },
    eventStore: {
      getEvents: vi.fn(async () => events),
    },
    rebuildProjection: vi.fn(async () => ({ pendingSteerInputs: [] })),
    createEvent: vi.fn((type: string, payload: unknown) => {
      seq += 1;
      return {
        id: `event-${seq}`,
        sessionId: "session",
        type,
        payload,
      } as unknown as SessionEvent;
    }),
    notifyEventSinks,
    appendEvent,
  };
  return {
    runtime: runtime as unknown as AgentRuntimeInternal,
    commitPermissionFullAccess,
    appendEvent,
    notifyEventSinks,
    seq: () => seq,
  };
}

describe("草稿态完全访问授权", () => {
  it("草稿不写库：授权只应用在内存", async () => {
    const { runtime, commitPermissionFullAccess } = fixture({ persisted: false });

    await grantPermissionMode.call(runtime, "interaction-1", "yolo");

    expect(commitPermissionFullAccess).not.toHaveBeenCalled();
    expect(runtime.config.mode).toBe("yolo");
    expect(runtime.lastPermissionGrantId).toBe("interaction-1");
  });

  it("正式会话仍然原子提交 execution + receipt", async () => {
    const { runtime, commitPermissionFullAccess } = fixture({ persisted: true });

    await grantPermissionMode.call(runtime, "interaction-1", "yolo");

    expect(commitPermissionFullAccess).toHaveBeenCalledTimes(1);
    const [payload] = commitPermissionFullAccess.mock.calls[0] as unknown as [
      { execution: unknown; receipt: { data: { interactionId: string } } },
    ];
    expect(payload.receipt.data.interactionId).toBe("interaction-1");
    expect(payload.execution).toBeTruthy();
  });

  it("重复授权复用首次事件：不再覆盖用户后来改过的模式", async () => {
    const { runtime, appendEvent } = fixture({ persisted: false });

    await grantPermissionMode.call(runtime, "interaction-1", "yolo");
    expect(runtime.config.mode).toBe("yolo");

    // 用户随后手动切回 build；同一个 interactionId 的重复授权不应把它改回 yolo。
    runtime.config.mode = "build";
    await grantPermissionMode.call(runtime, "interaction-1", "yolo");

    expect(runtime.config.mode).toBe("build");
    // 两次都发布了事件（幂等由 applied 集合保证只应用一次）。
    expect(appendEvent).toHaveBeenCalledTimes(2);
  });

  it("事件类型是 SessionModeChanged 且带 permissionGrant", async () => {
    const { runtime, appendEvent } = fixture({ persisted: false });

    await grantPermissionMode.call(runtime, "interaction-1", "yolo");

    const [event] = appendEvent.mock.calls[0] as unknown as [SessionEvent];
    expect(event.type).toBe(SessionEventType.SessionModeChanged);
    expect((event.payload as { permissionGrant?: unknown }).permissionGrant).toBeTruthy();
  });
});
