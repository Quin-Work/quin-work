import { createContext, useContext, type ReactNode } from "react";
import type { RemoteWorkspaceController } from "@/remote/remoteWorkspaceController.js";

/**
 * 远端工作区控制器上下文。
 *
 * dispatch 层见 `remoteWorkspaceController.ts`：横幅重连与侧栏入口共用同一份意图分派，
 * 未挂载 provider 时 `useRemoteWorkspaceController` 直接抛错（不是静默无操作）。
 */
const RemoteWorkspaceControllerContext = createContext<RemoteWorkspaceController | null>(null);

export function RemoteWorkspaceControllerProvider({
  controller,
  children,
}: {
  controller: RemoteWorkspaceController;
  children: ReactNode;
}) {
  return (
    <RemoteWorkspaceControllerContext.Provider value={controller}>
      {children}
    </RemoteWorkspaceControllerContext.Provider>
  );
}

export function useRemoteWorkspaceController(): RemoteWorkspaceController {
  const controller = useContext(RemoteWorkspaceControllerContext);
  if (!controller) {
    throw new Error("RemoteWorkspaceControllerProvider 未挂载");
  }
  return controller;
}

export function useOptionalRemoteWorkspaceController(): RemoteWorkspaceController | null {
  return useContext(RemoteWorkspaceControllerContext);
}
