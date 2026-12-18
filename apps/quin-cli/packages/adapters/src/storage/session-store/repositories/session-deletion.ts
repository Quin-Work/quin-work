// 会话永久删除：预检、进入删除、完成删除（迁移见 migrations/0026）。
//
// 三条不变量：
// 1. 只沿「附属会话」展开后代——fork 出来的子会话是用户可见的独立任务，绝不能连带删；
// 2. 产物引用要跨会话扫描：别的会话还在用的 `quin-artifact://` 必须保留并在预检里报出来；
// 3. 有别的进程仍在用、或者还有待处理输入时拒绝删除，不做超时猜测。
import { createHash } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import type { SessionDeletionSnapshot, SessionId, SessionTaskType } from "@quin/contracts";

/**
 * 只沿「附属会话」展开后代：subagent / workflow / 侧边问答的子会话随父会话存在。
 * fork 的 parent_id 也指向源会话，但它是用户可见的独立任务（可能已归入别的项目），
 * 删除源会话时绝不能连带删除；interactive / workflow_parent 同理不展开。
 */
const OWNED_CHILD_TASK_TYPES: readonly SessionTaskType[] = [
  "selection_side_chat",
  "workflow_child",
  "subagent_child",
  "nested_workflow_child",
];
const SQL_ID_CHUNK = 400;
const ARTIFACT_URI_SCHEME = "quin-artifact://";
const ARTIFACT_URI_SESSION = /quin-artifact:\/\/([^/"\\\s]+)\/([^"\\\s/?#]+)/g;

function chunked<T>(items: readonly T[]): T[][] {
  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += SQL_ID_CHUNK)
    chunks.push(items.slice(index, index + SQL_ID_CHUNK));
  return chunks;
}

/** 每个根会话 → 根自身与全部附属后代；根不存在时返回空数组。 */
export function listOwnedSessionTrees(
  db: DatabaseSync,
  sessionIDs: readonly SessionId[],
): Map<SessionId, SessionId[]> {
  const exists = db.prepare("select 1 from session where id = ?");
  const children = db.prepare(
    `select id from session where parent_id = ? and task_type in (${OWNED_CHILD_TASK_TYPES.map(() => "?").join(",")})
     union select child_session_id as id from session_task_link where parent_session_id = ?`,
  );
  const trees = new Map<SessionId, SessionId[]>();
  for (const root of sessionIDs) {
    if (!exists.get(root)) {
      trees.set(root, []);
      continue;
    }
    const seen = new Set<SessionId>([root]);
    const queue = [root];
    while (queue.length) {
      const current = queue.shift()!;
      for (const row of children.all(current, ...OWNED_CHILD_TASK_TYPES, current) as Array<{
        id: SessionId;
      }>) {
        if (seen.has(row.id)) continue;
        seen.add(row.id);
        queue.push(row.id);
      }
    }
    trees.set(root, [...seen]);
  }
  return trees;
}

/** 物理删除这些会话（含其附属后代）的正文与归属行；调用方负责先完成删除凭据。 */
export function purgeSessions(db: DatabaseSync, sessionIDs: readonly SessionId[]): void {
  const ids = [...new Set([...listOwnedSessionTrees(db, sessionIDs).values()].flat())];
  if (!ids.length) return;
  // foreign_keys 不能在事务内切换；启动时已打开，这里再保证一次级联生效。
  db.exec("pragma foreign_keys = on");
  db.exec("begin immediate");
  try {
    for (const chunk of chunked(ids)) {
      const marks = chunk.map(() => "?").join(",");
      db.prepare(`delete from input_history where session_id in (${marks})`).run(...chunk);
      db.prepare(`delete from dwf_run where parent_session_id in (${marks})`).run(...chunk);
      db.prepare(`delete from workflow_run where parent_session_id in (${marks})`).run(...chunk);
      db.prepare(`delete from session where id in (${marks})`).run(...chunk);
    }
    db.exec("commit");
  } catch (error) {
    db.exec("rollback");
    throw error;
  }
}

/** 单个根的删除预检目标。 */
export interface SessionDeletionInspectTarget {
  root: SessionId;
  /**
   * false 表示调用方已确认该根的 owned tree 没有任何 artifact 文件，可以跳过引用扫描；
   * 删除凭据里仍有保留附件时照样扫描。缺省为 true（保守扫描）。
   */
  scanArtifactReferences?: boolean;
}

/** 引用可能藏在旧分支、输入队列、工具结果或工作流元数据，不能只按 fork 谱系查。 */
function artifactReferenceQueries(): string[] {
  const sources = [
    ["part", "session_id", "data"],
    ["message", "session_id", "data"],
    ["session_input", "session_id", "payload"],
    ["session_entry", "session_id", "data"],
    ["session", "id", "revert"],
    ["input_history", "session_id", "attachments"],
  ] as const;
  const queries: string[] = sources.map(
    ([table, id, data]) =>
      `select t.${id} as session_id,t.${data} as body,s.title from ${table} t join session s on s.id=t.${id} where s.time_deleted is null and instr(t.${data}, '${ARTIFACT_URI_SCHEME}')>0`,
  );
  // 工作流 journal 里的产物不一定进入消息 part，必须沿 run 的会话归属检查。
  for (const [table, owner, columns] of [
    ["dwf_run", null, ["args_json", "result_json", "failure_json"]],
    ["workflow_run", null, ["args_json", "stats_json", "failure_json"]],
    ["dwf_node", "dwf_run", ["input_json", "result_json", "error_json"]],
    ["dwf_event", "dwf_run", ["payload_json"]],
    ["dwf_actor", "dwf_run", ["persona_json"]],
    ["workflow_activity", "workflow_run", ["prompt", "opts_json", "result_json", "error_json"]],
    ["workflow_event", "workflow_run", ["payload_json"]],
  ] as const) {
    const body = columns.map((column) => `coalesce(t.${column},'')`).join(" || ' ' || ");
    queries.push(
      `select s.id as session_id,${body} as body,s.title from ${table} t ${owner ? `join ${owner} r on r.id=t.run_id` : ""} join session s on s.id=${owner ? "r" : "t"}.parent_session_id where s.time_deleted is null and instr(${body},'${ARTIFACT_URI_SCHEME}')>0`,
    );
  }
  return queries;
}

/** 所有进程共享删除屏障。进程存在但状态不明时保守拒绝，不用超时猜它已经退出。 */
export function inspectSessionDeletion(
  db: DatabaseSync,
  root: SessionId,
  ownerId: string,
  options: { scanArtifactReferences?: boolean } = {},
): SessionDeletionSnapshot {
  return inspectSessionDeletions(db, [{ root, ...options }], ownerId)[0]!;
}

/**
 * 一批根的删除预检，结果按入参顺序，与逐个调用 inspectSessionDeletion 对同一数据完全一致。
 *
 * 修复原因：原实现逐个根各跑一遍 13 条 `instr(body,'quin-artifact://')` 全表扫描，
 * 外加 fork 与 runtime presence 全表读取；整批归档会话的预检要扫数千次全表，
 * 同步 SQLite 阻塞 Agent 事件循环，弹窗停在「正在检查 0/N」，其他会话也变卡。
 * 修法：fork、presence 与引用 SQL 对整批只跑一遍，命中按被引用会话归属到各自根；
 * 「树外」仍以单个根的视角判定（引用方不在该根 owned tree 内即外部引用，同批其他根也算）。
 * 没有产物文件的根不需要引用扫描，整批都不需要时 13 条 SQL 一条也不跑。
 */
export function inspectSessionDeletions(
  db: DatabaseSync,
  targets: readonly SessionDeletionInspectTarget[],
  ownerId: string,
): SessionDeletionSnapshot[] {
  const receiptQuery = db.prepare(
    "select session_id,retained_artifacts,state from session_purge where root_id=? order by session_id",
  );
  const roots = targets.map((target) => {
    const receipt = receiptQuery.all(target.root) as Array<{
      session_id: SessionId;
      retained_artifacts: string;
      state: string;
    }>;
    const ids = receipt.length
      ? receipt.map((row) => row.session_id)
      : (listOwnedSessionTrees(db, [target.root]).get(target.root) ?? []);
    // 删除凭据里仍有保留附件时无论如何都要扫描引用，调用方的「无产物」判定不能跳过它。
    const retainedInReceipt = receipt.some(
      (row) => (JSON.parse(row.retained_artifacts) as string[]).length > 0,
    );
    return {
      root: target.root,
      receipt,
      ids,
      inside: new Set<string>(ids),
      scan: target.scanArtifactReferences !== false || retainedInReceipt,
      forks: [] as SessionDeletionSnapshot["forks"],
      references: new Map<string, SessionDeletionSnapshot["references"][number]>(),
      foreignRuntime: false,
      localRuntimeIds: [] as SessionId[],
    };
  });
  type RootState = (typeof roots)[number];
  // 会话 → 包含它的根；同一会话可能同时属于批内多个根（例如重复目标）。
  const owners = new Map<string, RootState[]>();
  for (const state of roots)
    for (const id of state.ids) owners.set(id, [...(owners.get(id) ?? []), state]);

  if (owners.size)
    for (const row of db
      .prepare(
        "select id as sessionId,title,parent_id from session where time_deleted is null order by id",
      )
      .iterate() as Iterable<{ sessionId: SessionId; title: string; parent_id: string | null }>) {
      if (!row.parent_id) continue;
      for (const state of owners.get(row.parent_id) ?? [])
        if (!state.inside.has(row.sessionId))
          state.forks.push({ sessionId: row.sessionId, title: row.title });
    }

  // 只有需要扫描的根参与引用归属；整批都不需要时完全跳过引用 SQL。
  const scanOwners = new Map<string, RootState[]>();
  for (const [id, states] of owners) {
    const scanning = states.filter((state) => state.scan);
    if (scanning.length) scanOwners.set(id, scanning);
  }
  if (scanOwners.size)
    for (const query of artifactReferenceQueries()) {
      const rows = db.prepare(query).iterate() as Iterable<{
        session_id: SessionId;
        body: string;
        title: string;
      }>;
      for (const row of rows) {
        for (const match of row.body.matchAll(ARTIFACT_URI_SESSION)) {
          const sessionId = decodeURIComponent(match[1]!) as SessionId;
          const artifactId = decodeURIComponent(match[2] ?? "");
          if (!artifactId) continue;
          for (const state of scanOwners.get(sessionId) ?? []) {
            // 引用方在同一根的 owned tree 内会随根一起删除，不算外部引用。
            if (state.inside.has(row.session_id)) continue;
            const key = `${sessionId}/${artifactId}`;
            const entry = state.references.get(key) ?? { sessionId, artifactId, referrers: [] };
            if (!entry.referrers.some((ref) => ref.sessionId === row.session_id))
              entry.referrers.push({ sessionId: row.session_id, title: row.title });
            state.references.set(key, entry);
          }
        }
      }
    }
  for (const state of roots)
    for (const row of state.receipt)
      for (const artifactId of JSON.parse(row.retained_artifacts) as string[]) {
        const key = `${row.session_id}/${artifactId}`;
        if (!state.references.has(key))
          state.references.set(key, { sessionId: row.session_id, artifactId, referrers: [] });
      }

  if (owners.size)
    for (const row of db
      .prepare("select session_id,owner_id,process_id from session_runtime_presence")
      .all() as Array<{ session_id: string; owner_id: string; process_id: number }>) {
      const states = owners.get(row.session_id);
      if (!states) continue;
      if (row.owner_id === ownerId) {
        for (const state of states) state.localRuntimeIds.push(row.session_id as SessionId);
        continue;
      }
      let alive = true;
      try {
        process.kill(row.process_id, 0);
      } catch (error) {
        alive = (error as NodeJS.ErrnoException).code !== "ESRCH";
      }
      if (alive) for (const state of states) state.foreignRuntime = true;
      else
        db.prepare("delete from session_runtime_presence where session_id=? and owner_id=?").run(
          row.session_id,
          row.owner_id,
        );
    }

  const admittedInput = db.prepare(
    "select 1 from session_input where session_id=? and status='admitted' limit 1",
  );
  const activeTarget = db.prepare(
    "select 1 from session_target where session_id=? and status='active' limit 1",
  );
  const factQuery = db.prepare("select id,time_updated,time_deleted from session where id=?");
  const sessionWorkspace = db.prepare(
    "select directory as path,workspace_id as identity,owner_project_path as owner from session where id=?",
  );
  const purgeWorkspace = db.prepare(
    "select workspace_path as path,workspace_identity as identity,owner_project_path as owner from session_purge where session_id=?",
  );
  return roots.map((state) => {
    const { ids, receipt, forks } = state;
    const pendingWork =
      !receipt.length && ids.some((id) => Boolean(admittedInput.get(id) || activeTarget.get(id)));
    const orderedReferences = [...state.references.values()].sort((a, b) =>
      `${a.sessionId}/${a.artifactId}`.localeCompare(`${b.sessionId}/${b.artifactId}`),
    );
    for (const ref of orderedReferences)
      ref.referrers.sort((a, b) => a.sessionId.localeCompare(b.sessionId));
    const facts = ids.map((id) => factQuery.get(id));
    const revision = createHash("sha256")
      .update(JSON.stringify({ ids, facts, forks, references: orderedReferences, pendingWork }))
      .digest("hex");
    const workspace = sessionWorkspace.get(state.root) ?? purgeWorkspace.get(state.root);
    return {
      ownerProjectPath: (workspace?.owner ?? undefined) as string | undefined,
      workspacePath: workspace?.path as string | undefined,
      workspaceIdentity: (workspace?.identity ?? undefined) as string | undefined,
      revision,
      sessionIds: ids,
      forks,
      references: orderedReferences,
      foreignRuntime: state.foreignRuntime,
      localRuntimeIds: state.localRuntimeIds,
      pendingWork,
      deleting: receipt.some((row) => row.state === "deleting"),
      completed: receipt.length > 0 && receipt.every((row) => row.state === "deleted"),
    };
  });
}

export function beginSessionDeletion(
  db: DatabaseSync,
  root: SessionId,
  ownerId: string,
  revision: string,
  operationId: string,
  retained: Array<{ sessionId: SessionId; artifactId: string }>,
  options: { scanArtifactReferences?: boolean } = {},
): void {
  db.exec("begin immediate");
  try {
    // 写锁内复检与预检走同一批量实现，扫描判定由调用方沿用执行前检查的结果，revision 才可比。
    // 已知边界：无产物根在写锁内不重扫引用；列文件到加锁之间新产物被引用的情况发现不了。
    // 归档会话受 busy/runtime presence 约束不会在此窗口产生产物，接受该边界（见归档管理 spec）。
    const snapshot = inspectSessionDeletion(db, root, ownerId, options);
    if (snapshot.foreignRuntime || snapshot.pendingWork)
      throw Object.assign(new Error("session-data.running"), { code: "running" });
    if (!snapshot.deleting && !snapshot.completed) {
      if (snapshot.revision !== revision || !snapshot.sessionIds.length)
        throw Object.assign(new Error("session-data.changed"), { code: "changed" });
      const insert = db.prepare(
        "insert into session_purge(session_id,root_id,operation_id,retained_artifacts,workspace_path,workspace_identity,owner_project_path,state) values(?,?,?,?,?,?,?,'deleting')",
      );
      for (const id of snapshot.sessionIds)
        insert.run(
          id,
          root,
          operationId,
          JSON.stringify(
            retained.filter((ref) => ref.sessionId === id).map((ref) => ref.artifactId),
          ),
          snapshot.workspacePath ?? "",
          snapshot.workspaceIdentity ?? null,
          snapshot.ownerProjectPath ?? null,
        );
    }
    db.exec("commit");
  } catch (error) {
    db.exec("rollback");
    throw error;
  }
}

export function completeSessionDeletion(db: DatabaseSync, root: SessionId): void {
  // 文件已清理后才删除正文。凭据独立于 session，重启和旧 create/upsert 不能复活同一 ID。
  const ids = db
    .prepare("select session_id from session_purge where root_id=?")
    .all(root) as Array<{ session_id: SessionId }>;
  purgeSessions(
    db,
    ids.map((row) => row.session_id),
  );
  db.prepare("update session_purge set state='deleted' where root_id=?").run(root);
}

/** 登记/注销本进程的运行时在场；进程崩溃后靠 process.kill(pid, 0) 判定存活。 */
export function registerSessionRuntimePresence(
  db: DatabaseSync,
  sessionID: SessionId,
  ownerId: string,
): void {
  db.prepare(
    "insert or replace into session_runtime_presence(session_id,owner_id,process_id) values(?,?,?)",
  ).run(sessionID, ownerId, process.pid);
}

export function unregisterSessionRuntimePresence(
  db: DatabaseSync,
  sessionID: SessionId,
  ownerId: string,
): void {
  db.prepare("delete from session_runtime_presence where session_id=? and owner_id=?").run(
    sessionID,
    ownerId,
  );
}
