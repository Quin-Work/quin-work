import type { RemoteWorkspaceProjection } from "./remoteWorkspaceProjection.js";

export type RemoteWorkspaceReconnectOptions = {
  activateWorkspaceAfterReconnect?: boolean;
  showErrorToast?: boolean;
  throwOnFailure?: boolean;
};

/**
 * 远端工作区的意图面。
 *
 * 全部 UI 反映色/侧栏入口都只发意图，由 dispatch 分派到具体 handler——这样「点重新连接」
 * 与「横幅重试」走同一条路径，不会出现两套并发保护与错误处理。
 */
export type RemoteWorkspaceIntent =
  | { type: "connect-device"; profileId: string; effect: "select-project" | "device-management" }
  | { type: "disconnect-device"; sourceServerId: string }
  | {
      type: "open-conversation";
      sourceServerId: string;
      remoteSessionId?: string;
      profileId?: string;
    }
  | {
      type: "open-project";
      draftProjectId?: string | null;
      preparedWorkspaceIdentity?: string;
      isCurrent?: () => boolean | Promise<boolean>;
      sourceServerId: string;
      path: string;
      profileId?: string;
      localWorkspacePath?: string;
      remoteSessionId?: string;
    }
  | {
      type: "reconnect-workspace";
      workspaceKey: string;
      options?: RemoteWorkspaceReconnectOptions;
    }
  | { type: "close-workspace"; workspaceKey: string; origin: "user-close" };

export interface RemoteWorkspaceControllerHandlers {
  connectDevice: (
    profileId: string,
    effect: "select-project" | "device-management",
  ) => Promise<void>;
  disconnectDevice: (sourceServerId: string) => Promise<void>;
  openConversation: (input: {
    sourceServerId: string;
    remoteSessionId?: string;
    profileId?: string;
  }) => Promise<void>;
  openProject: (input: {
    draftProjectId?: string | null;
    preparedWorkspaceIdentity?: string;
    isCurrent?: () => boolean | Promise<boolean>;
    sourceServerId: string;
    path: string;
    profileId?: string;
    localWorkspacePath?: string;
    remoteSessionId?: string;
  }) => Promise<void>;
  reconnectWorkspace: (
    workspaceKey: string,
    options?: RemoteWorkspaceReconnectOptions,
  ) => Promise<void>;
  closeWorkspace: (workspaceKey: string) => Promise<void>;
}

export interface RemoteWorkspaceController {
  readonly projection?: RemoteWorkspaceProjection;
  dispatch(intent: RemoteWorkspaceIntent): Promise<void>;
}

export function createRemoteWorkspaceController(
  handlers: RemoteWorkspaceControllerHandlers,
  projection?: RemoteWorkspaceProjection,
): RemoteWorkspaceController {
  return {
    projection,
    async dispatch(intent) {
      switch (intent.type) {
        case "connect-device":
          await handlers.connectDevice(intent.profileId, intent.effect);
          return;
        case "disconnect-device":
          await handlers.disconnectDevice(intent.sourceServerId);
          return;
        case "open-conversation":
          // 上游把「直接打开会话」降级成死路：会话必须现建项目 workspace 才能进入。
          // 这里逐字保留同一条拒绝，且拒绝前不产生连接或目录副作用；
          // handler 侧仍接好 openConversation，供后续产品决定重新开放时直接复用。
          throw new Error("project.remote-project-required");
        case "open-project":
          await handlers.openProject(intent);
          return;
        case "reconnect-workspace":
          if (intent.options) {
            await handlers.reconnectWorkspace(intent.workspaceKey, intent.options);
          } else {
            await handlers.reconnectWorkspace(intent.workspaceKey);
          }
          return;
        case "close-workspace":
          if (intent.origin !== "user-close")
            throw new Error("workspace close requires user-close origin");
          await handlers.closeWorkspace(intent.workspaceKey);
          return;
      }
    },
  };
}
