// 归档会话的永久删除：预览（三段明细）与执行（幂等）。
//
// 流程与不变量：
// 1. 预览不写任何东西：合并「数据库快照」与「磁盘文件清单」，算出将删除多少文件、哪些产物要保留；
//    预览的 revision 是数据库 revision 与文件清单的二次哈希——文件变了也要重新预检。
// 2. 执行先落删除凭据（deleting），此后同名会话不能再被创建或写入（0026 的触发器守）；
//    然后卸载运行时、清磁盘、最后删数据库行并把凭据标成 deleted。
// 3. 中途失败保留 deleting：重试时 `incomplete=true`，不会重复建凭据。
import { createHash } from "node:crypto";
import type { SessionId, SessionStorePort } from "@quin/contracts";
import type { SessionDataFilesPort } from "@quin/adapters/storage";
import {
  v4SessionDeletionExecuteParamsSchema,
  v4SessionDeletionParamsSchema,
  type V4SessionDeletionExecuteParams,
  type V4SessionDeletionParams,
  type V4SessionDeletionPreview,
  type V4SessionDeletionResult,
} from "@quin/shared/quin-protocol-v4";
import type { SessionDeletionHost } from "./contract.js";
import { createSessionResidentPoolHost, deactivateSessionRecord } from "../session-residency.js";
import { parseParams, type QuinProtocolAgentServerContext } from "../server-types.js";

export type { SessionDeletionHost } from "./contract.js";

async function inspect(host: SessionDeletionHost, params: V4SessionDeletionParams) {
  const snapshot = await host.store.inspectSessionDeletion(params.sessionId as SessionId);
  if (
    snapshot.workspacePath &&
    (snapshot.workspacePath !== params.workspace.workspacePath ||
      (snapshot.workspaceIdentity ?? "") !== (params.workspace.workspaceIdentity ?? ""))
  )
    throw new Error("session-data.identity-mismatch");
  if (!host.files.listSessionFiles) throw new Error("session-data.unavailable");
  const files: Array<
    Awaited<ReturnType<NonNullable<SessionDataFilesPort["listSessionFiles"]>>>[number] & {
      sessionId: string;
    }
  > = [];
  for (const sessionId of snapshot.sessionIds)
    for (const file of await host.files.listSessionFiles(sessionId))
      files.push({ ...file, sessionId });
  // 被树外引用的产物：按 artifactId 在文件名里定位，找不到具体文件时仍按 id 记录（删除时按 id 保留）。
  const retainedArtifacts = snapshot.references.flatMap((ref) => {
    const matched = files.filter(
      (file) =>
        file.sessionId === ref.sessionId &&
        file.kind === "artifact" &&
        file.name.includes(ref.artifactId),
    );
    return matched.length
      ? matched.map((file) => ({ ...ref, fileName: file.name }))
      : [{ ...ref, fileName: ref.artifactId }];
  });
  const blockedReason =
    snapshot.foreignRuntime || snapshot.localRuntimeIds.some((id) => host.loaded?.(id) === false)
      ? ("in-use" as const)
      : snapshot.pendingWork || snapshot.sessionIds.some((id) => host.busy(id))
        ? ("running" as const)
        : !snapshot.sessionIds.length
          ? ("not-found" as const)
          : undefined;
  const preview: V4SessionDeletionPreview = {
    sessionId: params.sessionId,
    revision: createHash("sha256")
      .update(
        JSON.stringify([
          snapshot.revision,
          files.map((file) => [file.relativePath, file.bytes]),
          blockedReason,
        ]),
      )
      .digest("hex"),
    sessionIds: snapshot.sessionIds,
    forks: snapshot.forks,
    retainedArtifacts,
    deletedFiles: files.filter(
      (file) =>
        !retainedArtifacts.some(
          (ref) =>
            ref.sessionId === file.sessionId &&
            ref.fileName === file.name &&
            file.kind === "artifact",
        ),
    ).length,
    blockedReason,
    incomplete: snapshot.deleting,
    completed: snapshot.completed,
  };
  return { snapshot, preview };
}

export async function previewSessionDeletionWith(
  host: SessionDeletionHost,
  params: V4SessionDeletionParams,
): Promise<V4SessionDeletionPreview> {
  return (await inspect(host, params)).preview;
}

export async function executeSessionDeletionWith(
  host: SessionDeletionHost,
  params: V4SessionDeletionExecuteParams,
): Promise<V4SessionDeletionResult> {
  const { snapshot, preview } = await inspect(host, params);
  const result = {
    sessionId: params.sessionId,
    sessionIds: preview.sessionIds,
    retainedArtifacts: preview.retainedArtifacts.length,
  };
  if (snapshot.completed) return { ...result, status: "deleted" };
  if (preview.blockedReason) return { ...result, status: "blocked", reason: preview.blockedReason };
  if (!snapshot.deleting && preview.revision !== params.revision)
    return { ...result, status: "blocked", reason: "changed" };
  // 文件检查跨 await；准入前同步再次检查 runtime，持久屏障提交后所有新命令都会被拒绝。
  if (snapshot.sessionIds.some((id) => host.busy(id)))
    return { ...result, status: "blocked", reason: "running" };
  let admitted = snapshot.deleting;
  try {
    await host.store.beginSessionDeletion(
      params.sessionId as SessionId,
      snapshot.revision,
      params.operationId,
      preview.retainedArtifacts.map((ref) => ({
        sessionId: ref.sessionId as SessionId,
        artifactId: ref.artifactId,
      })),
    );
    admitted = true;
    for (const id of snapshot.sessionIds) await host.release(id);
    for (const id of snapshot.sessionIds)
      await host.files.removeSession(
        id,
        preview.retainedArtifacts
          .filter((ref) => ref.sessionId === id)
          .map((ref) => ref.artifactId),
      );
    await host.store.completeSessionDeletion(params.sessionId as SessionId);
    for (const id of snapshot.sessionIds) host.forget(id);
    return { ...result, status: "deleted" };
  } catch (error) {
    const reason =
      error && typeof error === "object" && "code" in error && typeof error.code === "string"
        ? error.code
        : "unavailable";
    return { ...result, status: admitted ? "incomplete" : "blocked", reason };
  }
}

function hostFromContext(context: QuinProtocolAgentServerContext): SessionDeletionHost {
  const store = context.deps.sessionStore;
  const files = context.deps.sessionDataFiles;
  if (
    !store?.inspectSessionDeletion ||
    !store.beginSessionDeletion ||
    !store.completeSessionDeletion ||
    !files
  )
    throw new Error("session-data.unavailable");
  const pool = createSessionResidentPoolHost(context);
  return {
    store: {
      inspectSessionDeletion: store.inspectSessionDeletion.bind(store),
      beginSessionDeletion: store.beginSessionDeletion.bind(store),
      completeSessionDeletion: store.completeSessionDeletion.bind(store),
    },
    files,
    loaded: (id) => context.sessions.has(id),
    busy(id) {
      if (context.sessionCreationIds?.has(id)) return true;
      const facts = pool.readResidencyFacts(id);
      return Boolean(
        facts &&
        (facts.hasResidencyBlockingWork || facts.hasPendingInteractions || facts.hasQueuedCommands),
      );
    },
    release: (id) => deactivateSessionRecord(context, id),
    forget: (id) => context.v4Gateway?.forgetIndexedSession(id),
  };
}

export async function previewSessionDeletion(
  context: QuinProtocolAgentServerContext,
  raw: unknown,
): Promise<V4SessionDeletionPreview> {
  return previewSessionDeletionWith(
    hostFromContext(context),
    parseParams(v4SessionDeletionParamsSchema, raw),
  );
}

export async function executeSessionDeletion(
  context: QuinProtocolAgentServerContext,
  raw: unknown,
): Promise<V4SessionDeletionResult> {
  const result = await executeSessionDeletionWith(
    hostFromContext(context),
    parseParams(v4SessionDeletionExecuteParamsSchema, raw),
  );
  context.logger?.info("Session permanent deletion", {
    event: "session.permanent_delete",
    status: result.status === "deleted" ? "completed" : "failed",
    deletionStatus: result.status,
    retainedArtifacts: result.retainedArtifacts,
  });
  return result;
}
