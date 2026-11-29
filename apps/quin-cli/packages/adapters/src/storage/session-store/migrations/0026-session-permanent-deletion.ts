// 会话永久删除的删除凭据与复活屏障（docs/git/worktree.md 之外，见上游 0025_session_permanent_deletion）。
//
// 软删除只是"用户看不到"；永久删除要求：删掉之后同一个 session id 既不能被新建复用，
// 也不能被父会话的子会话写入复活。删除过程分两步（deleting → deleted），期间由触发器
// 拦住所有会写入该会话数据的行为，避免并发写入把已删除内容带回来。
//
// 迁移号说明：Quin 的 0025 已被 session-soft-delete 占用，这里顺延到 0026。
const PURGED_BODY_TABLES = [
  "message",
  "part",
  "session_input",
  "session_entry",
  "todo",
  "model_usage",
  "session_target",
  "turn_usage",
  "tool_usage",
  "input_history",
] as const;

const PURGED_OWNER_TABLES = ["dwf_run", "workflow_run"] as const;

/** 正文/产物里可能内嵌 `quin-artifact://<sessionId>/…` 的列：删除期间禁止再写入引用。 */
const ARTIFACT_REFERENCE_COLUMNS = [
  ["dwf_run", "args_json"],
  ["dwf_run", "result_json"],
  ["dwf_run", "failure_json"],
  ["workflow_run", "args_json"],
  ["workflow_run", "stats_json"],
  ["workflow_run", "failure_json"],
  ["dwf_node", "input_json"],
  ["dwf_node", "result_json"],
  ["dwf_node", "error_json"],
  ["dwf_event", "payload_json"],
  ["dwf_actor", "persona_json"],
  ["workflow_activity", "prompt"],
  ["workflow_activity", "opts_json"],
  ["workflow_activity", "result_json"],
  ["workflow_activity", "error_json"],
  ["workflow_event", "payload_json"],
  ["part", "data"],
  ["message", "data"],
  ["session_entry", "data"],
  ["session_input", "payload"],
  ["session", "revert"],
  ["input_history", "attachments"],
] as const;

function guardTriggers(): string {
  return [
    `create trigger session_purge_insert_guard before insert on session
     when exists(select 1 from session_purge where session_id=new.id)
     begin select raise(abort, 'session-data.deleting'); end;`,
    `create trigger session_purge_child_guard before insert on session
     when exists(select 1 from session_purge where session_id=new.parent_id)
     begin select raise(abort, 'session-data.deleting'); end;`,
    `create trigger session_purge_update_guard before update on session
     when exists(select 1 from session_purge where session_id=new.id or (new.parent_id is not old.parent_id and session_id=new.parent_id))
     begin select raise(abort, 'session-data.deleting'); end;`,
    ...(["insert", "update"] as const).map(
      (action) => `create trigger session_purge_link_${action} before ${action} on session_task_link
      when ${action === "update" ? "(new.parent_session_id is not old.parent_session_id or new.child_session_id is not old.child_session_id) and new.parent_session_id is not null and" : ""} exists(select 1 from session_purge where session_id=new.parent_session_id or session_id=new.child_session_id)
      begin select raise(abort, 'session-data.deleting'); end;`,
    ),
    `create trigger session_purge_runtime_guard before insert on session_runtime_presence
     when exists(select 1 from session_purge where session_id=new.session_id)
     begin select raise(abort, 'session-data.deleting'); end;`,
    ...PURGED_BODY_TABLES.flatMap((table) =>
      (["insert", "update"] as const).map(
        (action) => `create trigger session_purge_${table}_${action} before ${action} on ${table}
        when exists(select 1 from session_purge where session_id=new.session_id)
        begin select raise(abort, 'session-data.deleting'); end;`,
      ),
    ),
    ...PURGED_OWNER_TABLES.flatMap((table) =>
      (["insert", "update"] as const).map(
        (action) => `create trigger session_purge_owner_${table}_${action} before ${action} on ${table}
        when new.parent_session_id is not null and exists(select 1 from session_purge where session_id=new.parent_session_id)
        begin select raise(abort, 'session-data.deleting'); end;`,
      ),
    ),
    ...ARTIFACT_REFERENCE_COLUMNS.flatMap(([table, column]) =>
      (["insert", "update"] as const).map(
        (action) => `create trigger session_purge_reference_${table}_${column}_${action} before ${action}${action === "update" ? ` of ${column}` : ""} on ${table}
        when exists(select 1 from session_purge where state='deleting'
          and instr(new.${column}, 'quin-artifact://' || session_id || '/')>0)
        begin select raise(abort, 'session-data.deleting'); end;`,
      ),
    ),
  ].join("\n");
}

/** 冻结 SQL：参与 checksum，改它等于改历史。 */
export const SESSION_PERMANENT_DELETION_MIGRATION_SQL = `
  create table session_purge (
    session_id text primary key,
    root_id text not null,
    operation_id text not null,
    retained_artifacts text not null,
    workspace_path text not null,
    workspace_identity text,
    state text not null check(state in ('deleting', 'deleted'))
  );
  create index session_purge_root_idx on session_purge(root_id);
  create table session_runtime_presence (
    session_id text not null,
    owner_id text not null,
    process_id integer not null,
    primary key(session_id, owner_id)
  );
  ${guardTriggers()}
`;

/**
 * 结构已存在但迁移未记账时，只补缺失对象，保留删除凭据和现有触发器。
 * 原 SQL 已发布且参与 checksum，守卫仅用于执行，避免已升级数据库校验失败。
 */
export function applySessionPermanentDeletion(db: { exec(sql: string): unknown }): void {
  db.exec(SESSION_PERMANENT_DELETION_MIGRATION_SQL.replaceAll(
    /create (table|index|trigger) /g,
    "create $1 if not exists ",
  ));
}
