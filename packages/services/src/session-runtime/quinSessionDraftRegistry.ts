import type { QuinSessionStateSnapshot } from "@quin/shared";
import type {
  QuinSessionWorkspaceTarget,
  QuinTaskTarget,
} from "#src/session-runtime/quinSession.js";

function getWorkspaceKey(target: QuinSessionWorkspaceTarget): string {
  return target.workspaceIdentity?.trim() || target.workspacePath;
}

function getSessionScopedKey(target: QuinTaskTarget): string {
  return `${getWorkspaceKey(target)}\0${target.sessionId}`;
}

export function createQuinDeferredDraftRegistry() {
  const sessionKeys = new Set<string>();

  return {
    remember(params: QuinSessionWorkspaceTarget, snapshot: QuinSessionStateSnapshot): void {
      sessionKeys.add(
        getSessionScopedKey({
          workspacePath: snapshot.session.workspace.workspacePath,
          workspaceIdentity:
            snapshot.session.workspace.workspaceIdentity ?? params.workspaceIdentity,
          sessionId: snapshot.session.sessionId,
        }),
      );
    },

    has(target: QuinTaskTarget): boolean {
      return sessionKeys.has(getSessionScopedKey(target));
    },

    forget(target: QuinTaskTarget): void {
      sessionKeys.delete(getSessionScopedKey(target));
    },
  };
}
