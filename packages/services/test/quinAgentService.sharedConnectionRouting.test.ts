// 共享物理连接承载多 workspace 时的归属路由测试（上游 zcodeAgentService 的
// clientWorkspaces / clientSessions / routeClientMessage 机制）。
//
// 覆盖点：
// 1. 只带 sessionId 的反向请求按「session → workspace」登记事实路由，而不是首次连接目录；
// 2. 同一消息同时给出与 session 归属矛盾的 workspace 时按不可信丢弃（-32602）；
// 3. 共享连接里解析不出归属的 sessionId 不得借用唯一/首个目录；
// 4. worktree 会话的 ref 以 `workspaceKey` 为唯一身份（workspacePath 是会话 cwd）；
// 5. 下行帧同理：解析不出归属就丢弃，不能落到首次连接目录。
import { afterEach, describe, expect, it, vi } from "vitest";
import { quinProtocolMethods, type SubagentRuntimeConfig } from "@quin/shared";
import { V4_NOTIFICATIONS } from "@quin/shared/quin-protocol-v4";
import { offPeakSelectionView } from "./fixtures/offPeakSelection.js";

afterEach(() => {
  vi.doUnmock("../src/agent-runtime/quinAgentProcessManager.js");
  vi.resetModules();
});

const configuration: SubagentRuntimeConfig = { kind: "built-in-fallback" };

type ReverseRequest = { id: string; method: string; params?: unknown };
type Notification = { method: string; params?: unknown };

describe("agent service shared-connection workspace routing", () => {
  it("routes by registered session ownership and never borrows the first connection directory", async () => {
    const requestHandlers: Array<(request: ReverseRequest) => void> = [];
    const notificationHandlers: Array<(message: Notification) => void> = [];
    const respond = vi.fn(async () => {});
    const respondError = vi.fn(async () => {});
    // 同一个物理 client 实例服务多个 workspace：这正是远端共享连接的真实形状。
    const sharedClient = {
      request: async () => ({}),
      respond,
      respondError,
      transportKind: "stdio",
      isDisposed: false,
      onNotification: (handler: (message: Notification) => void) => {
        notificationHandlers.push(handler);
        return { dispose() {} };
      },
      onClose: () => ({ dispose() {} }),
      onRequest: (handler: (request: ReverseRequest) => void) => {
        requestHandlers.push(handler);
        return { dispose() {} };
      },
    };
    vi.doMock("../src/agent-runtime/quinAgentProcessManager.js", () => ({
      QuinAgentProcessManager: class {
        onRuntimeLifecycle() {
          return { dispose() {} };
        }
        onRuntimeRestarted() {
          return { dispose() {} };
        }
        markReady() {}
        disposeAll() {}
        async getClient() {
          return sharedClient;
        }
      },
    }));
    const read = vi.fn(async () => configuration);
    const { createQuinAgentService } = await import("../src/agent-runtime/quinAgentService.js");
    const service = createQuinAgentService({
      readSubagentRuntimeConfig: read,
      modelSelectionReadinessSource: { getView: async () => offPeakSelectionView() },
    });
    const workspaceA = { workspacePath: "/workspace/a", workspaceIdentity: "test:a" };
    const workspaceB = { workspacePath: "/workspace/b", workspaceIdentity: "test:b" };
    const reverseRequest = (id: string, params: unknown) =>
      requestHandlers.forEach((handler) =>
        handler({ id, method: quinProtocolMethods.subagentsReadRuntimeConfig, params }),
      );
    const conversationFrame = (params: Record<string, unknown>) =>
      notificationHandlers.forEach((handler) =>
        handler({ method: V4_NOTIFICATIONS.conversationFrame, params }),
      );
    const readWorkspaces = () => read.mock.calls.map((call) => call[0]);
    const framesA: unknown[] = [];
    const framesB: unknown[] = [];
    try {
      await service.initialize(workspaceA);
      // 单 workspace 阶段先把 session-a 的归属登记到 A（旧 CLI 兼容分支）。
      reverseRequest("prime", { sessionId: "session-a" });
      await vi.waitFor(() => expect(read).toHaveBeenCalledTimes(1));
      expect(readWorkspaces()[0]).toEqual(expect.objectContaining(workspaceA));
      expect(respond).toHaveBeenCalledWith("prime", configuration);

      // 同一物理连接再挂上 B：进入共享连接语义，首次连接目录不再代表调用者。
      await service.initialize(workspaceB);
      service.onDynamicConversationFrame(workspaceA)((frame) => framesA.push(frame));
      service.onDynamicConversationFrame(workspaceB)((frame) => framesB.push(frame));

      // worktree 会话的 ref 里 workspacePath 是 worktree cwd，`workspaceKey` 才是项目归属；
      // 按 identity || path 重算会落到 worktree 目录，把项目自己的帧误判成外来消息。
      conversationFrame({
        wireVersion: 3,
        kind: "complete",
        logicalFrameId: "logical-b",
        logicalFrameOrdinal: 1,
        topic: "conversation/session-b",
        subscriptionId: "sub-b",
        workspace: {
          workspaceKey: "test:b",
          workspacePath: "/workspace/b/.quin/worktrees/wt-1",
        },
      });
      expect(framesB).toHaveLength(1);
      expect(framesA).toHaveLength(0);

      // 下行帧同样会登记 session 归属；随后只带 sessionId 的反向请求即可路由到 B。
      conversationFrame({
        wireVersion: 3,
        kind: "complete",
        logicalFrameId: "logical-b2",
        logicalFrameOrdinal: 2,
        topic: "conversation/session-b",
        subscriptionId: "sub-b",
        sessionId: "session-b",
        workspace: { workspaceKey: "test:b" },
      });
      expect(framesB).toHaveLength(2);

      reverseRequest("by-session-b", { sessionId: "session-b" });
      await vi.waitFor(() => expect(read).toHaveBeenCalledTimes(2));
      expect(readWorkspaces()[1]).toEqual(expect.objectContaining(workspaceB));

      reverseRequest("by-session-a", { sessionId: "session-a" });
      await vi.waitFor(() => expect(read).toHaveBeenCalledTimes(3));
      expect(readWorkspaces()[2]).toEqual(expect.objectContaining(workspaceA));

      // session 属于 A，消息却声明 B：不猜哪一边对，直接按不可信拒绝。
      reverseRequest("contradiction", {
        sessionId: "session-a",
        workspace: { workspacePath: workspaceB.workspacePath },
      });
      await vi.waitFor(() =>
        expect(respondError).toHaveBeenCalledWith(
          "contradiction",
          expect.objectContaining({ code: -32602 }),
        ),
      );
      expect(read).toHaveBeenCalledTimes(3);

      // 共享连接里未登记的 sessionId 不允许回落到首个目录。
      reverseRequest("unknown-session", { sessionId: "session-unknown" });
      await vi.waitFor(() =>
        expect(respondError).toHaveBeenCalledWith(
          "unknown-session",
          expect.objectContaining({ code: -32602 }),
        ),
      );
      expect(read).toHaveBeenCalledTimes(3);

      // 解析不出归属的下行帧直接丢弃，绝不能落进首次连接目录。
      conversationFrame({
        wireVersion: 3,
        kind: "complete",
        logicalFrameId: "logical-unknown",
        logicalFrameOrdinal: 3,
        topic: "conversation/session-unknown",
        subscriptionId: "sub-unknown",
        workspace: { workspaceKey: "test:unknown" },
      });
      expect(framesA).toHaveLength(0);
      expect(framesB).toHaveLength(2);
    } finally {
      service.disposeAll();
    }
  });
});
