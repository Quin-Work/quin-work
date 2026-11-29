import { describe, expect, it, vi } from "vitest";
import type { RemoteTarget } from "@quin/shared";
import { openRemoteConversationWorkspace } from "@/root/useRemoteWorkspaceHistory.js";
import {
  createRemoteWorkspaceController,
  type RemoteWorkspaceIntent,
} from "@/remote/remoteWorkspaceController.js";
import type { RemoteWorkspaceSession } from "@/store/remoteWorkspaceSessionStore.js";

/**
 * 远端 conversation 打开链路与意图分派层。
 *
 * 上游把「直接打开会话」降级成死路（controller 的 `open-conversation` 抛
 * `project.remote-project-required`），Quin 按产品要求补齐链路，但**保留同一条拒绝**：
 * 会话必须先现建项目 workspace。这里守两件事：
 *   ① 打开顺序固定为「（必要时新建连接）→ 等 session 就绪 → 取会话目录 → 以 conversation 落 tab」；
 *   ② dispatch 的拒绝发生在任何副作用之前，且其余分支真的调到 handler。
 */

const target: RemoteTarget = { kind: "docker", container: "demo" };

function createCallLog() {
  const calls: string[] = [];
  return { calls, push: (name: string) => calls.push(name) };
}

describe("openRemoteConversationWorkspace", () => {
  it("未绑定的 session 直接取会话目录，并以 conversation purpose 选中", async () => {
    const log = createCallLog();
    const selectRemoteWorkspace = vi.fn(async () => {
      log.push("select");
    });

    await openRemoteConversationWorkspace({
      sessionId: "session-fresh",
      sourceServerId: "source-1",
      getRemoteWorkspaceSession: () => ({
        sessionId: "session-fresh",
        sourceServerId: "source-1",
        target,
        services: {} as never,
      }),
      getSettings: vi.fn(async () => ({})),
      loadCredential: vi.fn(async () => null),
      connectRemoteWorkspaceTarget: vi.fn(async () => {
        log.push("connect");
        return "session-new";
      }),
      waitForRemoteWorkspaceSessionReady: vi.fn(async () => {
        log.push("ready");
      }),
      ensureConversationWorkspace: vi.fn(async () => {
        log.push("ensure");
        return { path: "/home/dev/.quin/conversations/source-1" };
      }),
      selectRemoteWorkspace,
      disposeRemoteWorkspaceSession: vi.fn(async () => undefined),
    });

    // 未绑定的 session 复用原连接（不重连），顺序是「取目录 → 选中」。
    expect(log.calls).toEqual(["ensure", "select"]);
    expect(selectRemoteWorkspace).toHaveBeenCalledWith(
      "session-fresh",
      "/home/dev/.quin/conversations/source-1",
    );
  });

  it("已绑定 workspace 的 session 不改造，先按 profile 新建连接再选中", async () => {
    const log = createCallLog();
    const connectRemoteWorkspaceTarget = vi.fn(async () => {
      log.push("connect");
      return "session-new";
    });

    await openRemoteConversationWorkspace({
      sessionId: "session-bound",
      getRemoteWorkspaceSession: (sessionId: string): RemoteWorkspaceSession | null => ({
        sessionId,
        sourceServerId: "source-1",
        workspaceIdentity: "remote:docker:demo:/workspace/old",
        target,
        services: {} as never,
      }),
      getSettings: vi.fn(async () => ({
        sourceServerWorkspaceHistory: [
          {
            workspacePath: "/workspace/old",
            workspaceIdentity: "remote:docker:demo:/workspace/old",
            profileId: "profile-1",
            lastConnectionStatus: "connected",
            lastOpenedAt: 1,
          },
        ],
        connectionProfiles: [
          {
            profileId: "profile-1",
            sourceServerId: "source-1",
            name: "demo",
            target,
          },
        ],
      })),
      loadCredential: vi.fn(async () => null),
      connectRemoteWorkspaceTarget,
      waitForRemoteWorkspaceSessionReady: vi.fn(async () => {
        log.push("ready");
      }),
      ensureConversationWorkspace: vi.fn(async () => {
        log.push("ensure");
        return { path: "/home/dev/.quin/conversations/source-1" };
      }),
      selectRemoteWorkspace: vi.fn(async () => {
        log.push("select");
      }),
      disposeRemoteWorkspaceSession: vi.fn(async () => undefined),
    });

    expect(log.calls).toEqual(["connect", "ready", "ensure", "select"]);
    expect(connectRemoteWorkspaceTarget).toHaveBeenCalledTimes(1);
  });

  it("取目录失败时回收本次新建的 session 并抛回原因", async () => {
    const disposeRemoteWorkspaceSession = vi.fn(async () => undefined);

    await expect(
      openRemoteConversationWorkspace({
        sessionId: "session-bound",
        getRemoteWorkspaceSession: (sessionId: string): RemoteWorkspaceSession | null => ({
          sessionId,
          sourceServerId: "source-1",
          workspaceIdentity: "remote:docker:demo:/workspace/old",
          target,
          services: {} as never,
        }),
        getSettings: vi.fn(async () => ({
          sourceServerWorkspaceHistory: [
            {
              workspacePath: "/workspace/old",
              workspaceIdentity: "remote:docker:demo:/workspace/old",
              profileId: "profile-1",
              lastConnectionStatus: "connected",
              lastOpenedAt: 1,
            },
          ],
          connectionProfiles: [
            { profileId: "profile-1", sourceServerId: "source-1", name: "demo", target },
          ],
        })),
        loadCredential: vi.fn(async () => null),
        connectRemoteWorkspaceTarget: vi.fn(async () => "session-new"),
        waitForRemoteWorkspaceSessionReady: vi.fn(async () => undefined),
        ensureConversationWorkspace: vi.fn(async () => {
          throw new Error("disk full");
        }),
        selectRemoteWorkspace: vi.fn(async () => undefined),
        disposeRemoteWorkspaceSession,
      }),
    ).rejects.toThrow(/disk full/u);

    // 只有本函数自己新建的连接允许被回收。
    expect(disposeRemoteWorkspaceSession).toHaveBeenCalledWith("session-new");
  });
});

describe("createRemoteWorkspaceController.dispatch", () => {
  function handlers() {
    return {
      connectDevice: vi.fn(async () => undefined),
      disconnectDevice: vi.fn(async () => undefined),
      openConversation: vi.fn(async () => undefined),
      openProject: vi.fn(async () => undefined),
      reconnectWorkspace: vi.fn(async () => undefined),
      closeWorkspace: vi.fn(async () => undefined),
    };
  }

  it("open-conversation 保留上游的显式拒绝，且拒绝前不产生任何副作用", async () => {
    const spy = handlers();
    const controller = createRemoteWorkspaceController(spy);

    await expect(
      controller.dispatch({
        type: "open-conversation",
        sourceServerId: "source-1",
        remoteSessionId: "session-1",
      }),
    ).rejects.toThrow("project.remote-project-required");
    expect(spy.openConversation).not.toHaveBeenCalled();
    expect(spy.openProject).not.toHaveBeenCalled();
    expect(spy.connectDevice).not.toHaveBeenCalled();
  });

  it("open-project / reconnect-workspace / close-workspace 真正分派到 handler", async () => {
    const spy = handlers();
    const controller = createRemoteWorkspaceController(spy);
    const intents: RemoteWorkspaceIntent[] = [
      {
        type: "open-project",
        sourceServerId: "source-1",
        remoteSessionId: "session-1",
        path: "/workspace/demo",
      },
      { type: "reconnect-workspace", workspaceKey: "remote:docker:demo:/workspace/demo" },
      {
        type: "reconnect-workspace",
        workspaceKey: "remote:docker:demo:/workspace/demo",
        options: { throwOnFailure: true },
      },
      { type: "close-workspace", workspaceKey: "remote:docker:demo:/workspace/demo", origin: "user-close" },
    ];
    for (const intent of intents) await controller.dispatch(intent);

    expect(spy.openProject).toHaveBeenCalledWith(
      expect.objectContaining({ path: "/workspace/demo", remoteSessionId: "session-1" }),
    );
    expect(spy.reconnectWorkspace).toHaveBeenNthCalledWith(
      1,
      "remote:docker:demo:/workspace/demo",
    );
    expect(spy.reconnectWorkspace).toHaveBeenNthCalledWith(
      2,
      "remote:docker:demo:/workspace/demo",
      { throwOnFailure: true },
    );
    expect(spy.closeWorkspace).toHaveBeenCalledWith("remote:docker:demo:/workspace/demo");
  });

  it("close-workspace 只接受用户主动关闭", async () => {
    const spy = handlers();
    const controller = createRemoteWorkspaceController(spy);

    await expect(
      controller.dispatch({
        type: "close-workspace",
        workspaceKey: "remote:docker:demo:/workspace/demo",
        origin: "auto" as never,
      }),
    ).rejects.toThrow(/user-close/u);
    expect(spy.closeWorkspace).not.toHaveBeenCalled();
  });
});
