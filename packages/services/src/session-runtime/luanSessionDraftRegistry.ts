import type { LuanSessionStateSnapshot } from "@luan/shared";
import type {
  LuanSessionWorkspaceTarget,
  LuanTaskTarget,
} from "#src/session-runtime/luanSession.js";

function getWorkspaceKey(target: LuanSessionWorkspaceTarget): string {
  return target.workspaceIdentity?.trim() || target.workspacePath;
}

function getSessionScopedKey(target: LuanTaskTarget): string {
  return `${getWorkspaceKey(target)}\0${target.sessionId}`;
}

export function createLuanDeferredDraftRegistry() {
  const sessionKeys = new Set<string>();

  return {
    remember(params: LuanSessionWorkspaceTarget, snapshot: LuanSessionStateSnapshot): void {
      sessionKeys.add(
        getSessionScopedKey({
          workspacePath: snapshot.session.workspace.workspacePath,
          workspaceIdentity:
            snapshot.session.workspace.workspaceIdentity ?? params.workspaceIdentity,
          sessionId: snapshot.session.sessionId,
        }),
      );
    },

    has(target: LuanTaskTarget): boolean {
      return sessionKeys.has(getSessionScopedKey(target));
    },

    forget(target: LuanTaskTarget): void {
      sessionKeys.delete(getSessionScopedKey(target));
    },
  };
}
